import type { APIRoute } from 'astro';

import { articulos } from '../../lib/catalogo.ts';

import {
  calcularPedido,
  ErrorPedido,
} from '../../lib/pedido.ts';

import {
  asignarSesionStripe,
  borrarPendiente,
  crearPedido,
} from '../../lib/pedidos.ts';

import { stripe } from '../../lib/stripe.ts';

import { supabaseConfigurado } from '../../lib/supabase.ts';

export const prerender = false;

// No Brim Hat production storefront.

const STORE_URL = 'https://nobrimhat.com';

// Return a JSON API response.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

// ============================================================
// NO BRIM HAT — SECURE STRIPE CHECKOUT
// ============================================================

export const POST: APIRoute = async ({
  request,
  locals,
  url,
}) => {

  // ==========================================================
  // VALIDATE REQUEST ORIGIN
  // ==========================================================

  // Protect checkout against unauthorized cross-origin requests.
  // Support the production domain, www domain, and current
  // deployment origin.

  const allowedOrigins = new Set([
    STORE_URL,
    'https://www.nobrimhat.com',
    url.origin,
  ]);

  const origin = request.headers.get('origin');

  if (!origin || !allowedOrigins.has(origin)) {

    console.error('[Checkout] Unauthorized request origin:', {
      origin,
      expectedOrigin: url.origin,
    });

    return json(
      {
        error: 'This checkout request is not authorized. Please refresh the page and try again.',
      },
      403,
    );

  }

  // Use the validated browser origin for checkout return URLs.

  const checkoutOrigin = origin;

  // ==========================================================
  // VERIFY SUPABASE CONFIGURATION
  // ==========================================================

  if (!supabaseConfigurado) {

    console.error(
      '[Checkout] Supabase is not configured.'
    );

    return json(
      {
        error: 'Our store is temporarily unavailable. Please try again later.',
      },
      503,
    );

  }

  // ==========================================================
  // VERIFY CUSTOMER AUTHENTICATION
  // ==========================================================

  // The customer is authenticated through Supabase middleware.

  const usuario = locals.usuario;

  if (!usuario) {

    return json(
      {
        error: 'Please sign in to your account to complete your purchase.',
        entrar: '/cuenta/entrar?volver=/cesta',
      },
      401,
    );

  }

  if (!usuario.email) {

    return json(
      {
        error: 'Your account must have a valid email address before completing checkout.',
      },
      400,
    );

  }

  // ==========================================================
  // VERIFY STRIPE CONFIGURATION
  // ==========================================================

  if (!stripe) {

    console.error(
      '[Checkout] STRIPE_SECRET_KEY is missing or Stripe is not configured.'
    );

    return json(
      {
        error: 'Secure card payments are temporarily unavailable. Please try again later.',
      },
      503,
    );

  }

  // ==========================================================
  // VALIDATE SHOPPING CART REQUEST
  // ==========================================================

  let body: { lineas?: unknown };

  try {

    body = await request.json();

  } catch {

    return json(
      {
        error: 'Invalid checkout request. Please refresh your shopping cart and try again.',
      },
      400,
    );

  }

  if (
    !body ||
    !Array.isArray(body.lineas) ||
    body.lineas.length === 0
  ) {

    return json(
      {
        error: 'Your shopping cart is empty.',
      },
      400,
    );

  }

  // ==========================================================
  // DATABASE ERROR HANDLER
  // ==========================================================

  const databaseUnavailable = (error: unknown) => {

    console.error(
      '[Checkout] Database operation failed:',
      error instanceof Error
        ? error.message
        : error,
    );

    return json(
      {
        error: 'We were unable to prepare your order. Please try again in a few minutes.',
      },
      503,
    );

  };

  // ==========================================================
  // CALCULATE AND CREATE CUSTOMER ORDER
  // ==========================================================

  let calculo: ReturnType<typeof calcularPedido>;

  let pedidoId: Awaited<ReturnType<typeof crearPedido>>;

  try {

    // Retrieve current product prices and inventory directly
    // from Supabase without using cached product information.
    //
    // The browser only provides product SKUs and quantities.
    // All prices and shipping costs are calculated server-side.

    const products = await articulos(true);

    calculo = calcularPedido(
      body.lineas,
      products,
    );

    // Prevent invalid or zero-value checkout sessions.

    if (
      !Number.isSafeInteger(calculo.total_cent) ||
      calculo.total_cent <= 0
    ) {

      throw new ErrorPedido(
        'Your order total is invalid. Please review your shopping cart.'
      );

    }

    // Create a pending order in Supabase.

    pedidoId = await crearPedido(
      usuario,
      calculo,
    );

    console.info(
      '[Checkout] Pending order created:',
      {
        orderId: pedidoId,
        subtotal: calculo.subtotal_cent,
        shipping: calculo.envio_cent,
        total: calculo.total_cent,
        currency: 'USD',
      },
    );

  } catch (error) {

    if (error instanceof ErrorPedido) {

      return json(
        {
          error: error.message,
        },
        400,
      );

    }

    return databaseUnavailable(error);

  }

  // ==========================================================
  // CREATE STRIPE CHECKOUT SESSION
  // ==========================================================

  let sesion;

  try {

    sesion = await stripe.checkout.sessions.create({

      // One-time customer payment.

      mode: 'payment',

      // American English checkout interface.

      locale: 'en',

      // Customer email address.

      customer_email: usuario.email,

      // Connect the Stripe payment to the Supabase order.

      client_reference_id: String(pedidoId),

      metadata: {

        // Preserve the existing metadata key for compatibility.

        pedido_id: String(pedidoId),

        order_id: String(pedidoId),

        store: 'No Brim Hat',

      },

      // ======================================================
      // PRODUCT LINE ITEMS
      // ======================================================

      line_items: calculo.lineas.map((item) => ({

        quantity: item.unidades,

        price_data: {

          // All No Brim Hat payments are processed in USD.

          currency: 'usd',

          unit_amount: item.precio_cent,

          product_data: {

            name: `${item.nombre} · ${item.formato}`,

          },

        },

      })),

      // ======================================================
      // UNITED STATES SHIPPING
      // ======================================================

      shipping_address_collection: {

        allowed_countries: ['US'],

      },

      shipping_options: [

        {

          shipping_rate_data: {

            type: 'fixed_amount',

            display_name:

              calculo.envio_cent === 0

                ? 'Free U.S. Shipping'

                : 'Standard U.S. Shipping',

            fixed_amount: {

              amount: calculo.envio_cent,

              currency: 'usd',

            },

          },

        },

      ],

      // ======================================================
      // SUCCESSFUL PAYMENT REDIRECT
      // ======================================================

      success_url:
        `${checkoutOrigin}/cuenta/pedidos/${pedidoId}` +
        '?pagado=1&session_id={CHECKOUT_SESSION_ID}',

      // ======================================================
      // CANCELED PAYMENT REDIRECT
      // ======================================================

      cancel_url:
        `${checkoutOrigin}/cesta?cancelado=1`,

    });

    // Ensure Stripe returned a valid checkout URL.

    if (!sesion.url) {

      await stripe.checkout.sessions
        .expire(sesion.id)
        .catch((error) => {

          console.error(
            '[Checkout] Failed to expire invalid Stripe session:',
            error,
          );

        });

      throw new Error(
        'Stripe did not return a checkout URL.'
      );

    }

    console.info(
      '[Checkout] Stripe session created:',
      {
        orderId: pedidoId,
        sessionId: sesion.id,
      },
    );

  } catch (error) {

    // Remove the pending order if Stripe checkout creation fails.

    await borrarPendiente(pedidoId).catch(
      (cleanupError) => {

        console.error(
          '[Checkout] Failed to remove pending order:',
          cleanupError,
        );

      },
    );

    // Record the actual Stripe error in the Vercel runtime logs.

    console.error(
      '[Checkout] Stripe session creation failed:',
      error,
    );

    return json(
      {
        error: 'We were unable to connect to our secure payment system. Please try again in a few minutes.',
      },
      502,
    );

  }

  // ==========================================================
  // CONNECT STRIPE SESSION TO SUPABASE ORDER
  // ==========================================================

  try {

    await asignarSesionStripe(
      pedidoId,
      sesion.id,
    );

  } catch (error) {

    // Prevent customers from paying for an order that could
    // not be linked to its Stripe checkout session.

    console.error(
      '[Checkout] Failed to associate Stripe session with order:',
      error,
    );

    await stripe.checkout.sessions
      .expire(sesion.id)
      .catch((expirationError) => {

        console.error(
          '[Checkout] Failed to expire Stripe session:',
          expirationError,
        );

      });

    return databaseUnavailable(error);

  }

  // ==========================================================
  // RETURN SECURE STRIPE CHECKOUT URL
  // ==========================================================

  return json({

    url: sesion.url,

  });

};