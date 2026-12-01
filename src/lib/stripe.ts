import Stripe from 'stripe';

import {
  CORREO_PEDIDOS,
  CORREO_REMITENTE,
  RESEND_API_KEY,
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
} from 'astro:env/server';

import {
  correoBodega,
  correoCliente,
  type Correo,
} from './correo.ts';

import {
  confirmarPago,
  pedidoAdmin,
} from './pedidos.ts';


// ============================================================
// NO BRIM HAT — STRIPE PAYMENT INTEGRATION
// ============================================================
//
// Handles:
//   Stripe payment processing
//   Checkout session verification
//   Customer shipping information
//   Order payment confirmation
//   Customer confirmation emails
//   Store administrator notifications
//
// Handcrafted by the Wizard of Hahz
// Atlanta, Georgia, USA
// https://nobrimhat.com
//
// ============================================================


// ============================================================
// STRIPE CONFIGURATION
// ============================================================

// If the Stripe secret key is missing, the storefront
// remains available, but checkout cannot process payments.

export const stripe = STRIPE_SECRET_KEY
  ? new Stripe(STRIPE_SECRET_KEY)
  : null;

// Stripe webhook signing secret.

export const secretoWebhook =
  STRIPE_WEBHOOK_SECRET ?? null;


// ============================================================
// CUSTOMER SHIPPING INFORMATION
// ============================================================

// Retrieves the customer's shipping name and address
// submitted during Stripe Checkout.
//
// Addresses are formatted using the standard US format.

export function datosEnvio(
  s: Stripe.Checkout.Session
) {

  const envio =
    s.collected_information?.shipping_details;

  const d = envio?.address;

  const direccion = d
    ? [
        d.line1,

        d.line2,

        [
          d.city,
          [d.state, d.postal_code]
            .filter(Boolean)
            .join(' '),
        ]
          .filter(Boolean)
          .join(', '),

        d.country,
      ]
        .filter(Boolean)
        .join(', ')
    : null;

  return {

    nombre:
      envio?.name ??
      s.customer_details?.name ??
      null,

    direccion,

  };
}


// ============================================================
// REGISTER SUCCESSFUL STRIPE PAYMENT
// ============================================================
//
// If the Stripe Checkout session has been paid:
//
//   1. Mark the customer order as paid.
//   2. Update product inventory through Supabase.
//   3. Notify the No Brim Hat store administrator.
//   4. Send the customer an order confirmation email.
//
// Payment confirmation is idempotent.
//
// Repeated Stripe webhook deliveries will not process
// the same payment or deduct inventory multiple times.
//
// Confirmation emails are sent only when confirmarPago()
// returns true for the first successful confirmation.
//
// ============================================================

export async function registrarSiPagada(
  s: Stripe.Checkout.Session
): Promise<boolean> {

  // Do not confirm unpaid or incomplete payments.

  if (s.payment_status !== 'paid') {
    return false;
  }

  // Confirm payment and update the order in Supabase.

  const nuevo = await confirmarPago(
    s.id,
    datosEnvio(s)
  );

  // Send notifications only for newly confirmed payments.

  if (nuevo) {

    await avisarPorCorreo(
      Number(s.client_reference_id),
      s.success_url
    );

  }

  return nuevo;
}


// ============================================================
// RESEND EMAIL INTEGRATION
// ============================================================
//
// Sends transactional emails through the Resend API.
//
// Without a verified sending domain, Resend's default
// onboarding address can only send test emails to the
// email address associated with the Resend account.
//
// Production emails should use a verified No Brim Hat
// sending domain.
//
// Recommended sender:
//
// No Brim Hat <orders@nobrimhat.com>
//
// ============================================================

async function enviar(
  para: string[],
  c: Correo,
  responderA: string | undefined,
  clave: string
) {

  const r = await fetch(
    'https://api.resend.com/emails',
    {

      method: 'POST',

      headers: {

        authorization: `Bearer ${RESEND_API_KEY}`,

        'content-type': 'application/json',

        'idempotency-key': clave,

      },

      body: JSON.stringify({

        from:
          CORREO_REMITENTE ??
          'No Brim Hat <onboarding@resend.dev>',

        to: para,

        reply_to: responderA,

        ...c,

      }),

      signal: AbortSignal.timeout(8000),

    }
  );

  // Report unsuccessful email delivery.

  if (!r.ok) {

    throw new Error(
      `Resend email delivery failed (${r.status}): ${
        (await r.text()).slice(0, 200)
      }`
    );

  }
}


// ============================================================
// ORDER CONFIRMATION EMAIL NOTIFICATIONS
// ============================================================
//
// Sends two transactional emails:
//
// STORE ADMINISTRATOR:
//   Notification that a customer has placed and paid
//   for a new No Brim Hat order.
//
// CUSTOMER:
//   Payment confirmation and order details.
//
// Email delivery failures must never reverse a successful
// payment or prevent the order from remaining available
// in the store administration dashboard.
//
// Orders remain accessible at:
//
// https://nobrimhat.com/admin/pedidos
//
// ============================================================

async function avisarPorCorreo(
  pedidoId: number,
  successUrl: string | null
) {

  // Skip email notifications if Resend is not configured.

  if (!RESEND_API_KEY) {
    return;
  }

  try {

    // Retrieve the complete customer order.

    const p = await pedidoAdmin(pedidoId);

    if (!p) {
      return;
    }

    // Determine the storefront URL for email links.

    const origen = successUrl
      ? new URL(successUrl).origin
      : '';

    // Retrieve store administrator email addresses.

    const bodega =
      CORREO_PEDIDOS
        ?.split(',')
        .map((c) => c.trim())
        .filter(Boolean) ?? [];

    // Send administrator and customer notifications.

    const envios = await Promise.allSettled([

      // Notify the No Brim Hat store administrator.

      bodega.length

        ? enviar(

            bodega,

            correoBodega(p, origen),

            p.email,

            `pedido-${p.id}-bodega`

          )

        : null,

      // Send the customer an order confirmation email.

      enviar(

        [p.email],

        correoCliente(p, origen),

        bodega[0],

        `pedido-${p.id}-cliente`

      ),

    ]);

    // Log email delivery failures without affecting payment.

    for (const e of envios) {

      if (e.status === 'rejected') {

        console.error(

          `Order #${p.id} email delivery failed:`,

          (e.reason as Error).message

        );

      }

    }

  } catch (e) {

    // Payment remains confirmed even if email delivery fails.

    console.error(

      `Order #${pedidoId} notification error:`,

      (e as Error).message

    );

  }
}