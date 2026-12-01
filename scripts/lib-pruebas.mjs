// ============================================================
// NO BRIM HAT — SUPABASE TEST UTILITIES
// ============================================================
//
// Utilities for running tests against the Supabase project.
//
// Reads the following environment variables from .env:
//
// SUPABASE_URL
// SUPABASE_KEY
// SUPABASE_SECRET
//
// Run test scripts using:
//
// node --env-file=.env
//
// All test accounts use the "prueba+" email prefix.
// This prefix is preserved for compatibility and safe cleanup.
//
// Test accounts and their orders are deleted after testing.
//
// ============================================================

import { createClient } from '@supabase/supabase-js';

const {
  SUPABASE_URL,
  SUPABASE_KEY,
  SUPABASE_SECRET,
} = process.env;

// Validate required environment variables.

if (!SUPABASE_URL || !SUPABASE_KEY || !SUPABASE_SECRET) {
  console.error(
    'Missing SUPABASE_URL, SUPABASE_KEY, or SUPABASE_SECRET in .env'
  );

  process.exit(1);
}

// ============================================================
// SUPABASE CLIENT CONFIGURATION
// ============================================================

const sinSesion = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
};

// Administrative client with server-level permissions.

export const servicio = createClient(
  SUPABASE_URL,
  SUPABASE_SECRET,
  sinSesion
);

// Anonymous client using the public API key.

export const anonimo = () =>
  createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    sinSesion
  );

// ============================================================
// TEST ACCOUNT CREDENTIALS
// ============================================================

// Test password only. Never use this for production accounts.

export const CLAVE = 'Uva-pasa-1950!';

// Generate a unique email address for each test account.

export const correoPrueba = (etiqueta) =>
  `prueba+${etiqueta}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}@ejemplo.es`;

// ============================================================
// CREATE TEST CUSTOMER
// ============================================================

// Creates a test customer with a confirmed email address
// by default. No confirmation email is sent by this admin call.

export async function crearUsuario(
  email,
  {
    nombre = 'Test Customer',
    admin = false,
    confirmado = true,
  } = {}
) {

  const { data, error } =
    await servicio.auth.admin.createUser({

      email,

      password: CLAVE,

      email_confirm: confirmado,

      user_metadata: {
        nombre,
      },

      app_metadata: admin
        ? { rol: 'admin' }
        : {},

    });

  if (error) {
    throw new Error(
      `Failed to create user: ${error.message}`
    );
  }

  return data.user;
}

// ============================================================
// UPDATE CUSTOMER ADMINISTRATOR ROLE
// ============================================================

// Supabase merges application metadata.
// Setting a metadata key to null removes that key
// while preserving other metadata.

export async function cambiarRol(id, admin) {

  const { error } =
    await servicio.auth.admin.updateUserById(id, {

      app_metadata: {
        rol: admin ? 'admin' : null,
      },

    });

  if (error) {
    throw new Error(
      `Failed to update user role: ${error.message}`
    );
  }
}

// ============================================================
// CREATE AUTHENTICATED CUSTOMER SESSION
// ============================================================

// Signs in as the test customer using the public API key.
// This allows testing customer permissions and RLS policies.

export async function sesionDe(
  email,
  clave = CLAVE
) {

  const sb = anonimo();

  const { error } =
    await sb.auth.signInWithPassword({

      email,

      password: clave,

    });

  if (error) {
    throw new Error(
      `Failed to sign in as ${email}: ${error.message}`
    );
  }

  return sb;
}

// ============================================================
// CREATE TEST ORDER
// ============================================================

// Creates a pending order with a simulated Stripe Checkout
// Session ID, matching the behavior of /api/checkout.
//
// All prices are stored in USD cents.
//
// Default shipping: 700 cents = $7.00.
//
// This function does not create an actual Stripe payment.

export async function crearPedido(
  usuario,
  lineas,
  envio = 700
) {

  // Calculate the order subtotal.

  const subtotal = lineas.reduce(
    (s, l) => s + l.precio_cent * l.unidades,
    0
  );

  // Create the order and its line items.

  const { data: id, error } =
    await servicio.rpc('crear_pedido', {

      p_usuario: usuario.id,

      p_email: usuario.email,

      p_subtotal: subtotal,

      p_envio: envio,

      p_lineas: lineas,

    });

  if (error) {
    throw new Error(
      `Failed to create order: ${error.message}`
    );
  }

  // Generate a simulated Stripe Checkout Session ID.

  const sesion = `cs_test_prueba_${id}_${Date.now()}`;

  // Associate the simulated Stripe session with the order.

  const r = await servicio
    .from('pedidos')
    .update({
      stripe_sesion: sesion,
    })
    .eq('id', id);

  if (r.error) {
    throw new Error(
      `Failed to assign Stripe session: ${r.error.message}`
    );
  }

  return {
    id: Number(id),
    sesion,
  };
}

// ============================================================
// CONFIRM SIMULATED ORDER PAYMENT
// ============================================================

// Tests the database payment confirmation function.
//
// This simulates the server-side database operation
// performed after a successful Stripe payment.
//
// It does not process or verify an actual Stripe transaction.

export async function confirmarPago(
  sesion,
  nombre = null,
  direccion = null
) {

  const { data, error } =
    await servicio.rpc('confirmar_pago', {

      p_sesion: sesion,

      p_nombre: nombre,

      p_direccion: direccion,

    });

  if (error) {
    throw new Error(
      `Failed to confirm payment: ${error.message}`
    );
  }

  return data;
}

// ============================================================
// DELETE TEST CUSTOMERS AND ORDERS
// ============================================================

// Deletes test customers and their associated orders.
//
// Orders must be deleted before customer accounts.
// Otherwise, orders would remain without an associated customer.
//
// SAFETY:
// Only accounts with the "prueba+" email prefix
// are eligible for deletion.

export async function borrarUsuarios(usuarios) {

  for (const u of usuarios.filter(Boolean)) {

    // Prevent accidental deletion of real customers.

    if (!u.email?.startsWith('prueba+')) {

      throw new Error(
        `Refusing to delete ${u.email}: this is not a test account`
      );

    }

    // Delete orders associated with the test customer.

    await servicio
      .from('pedidos')
      .delete()
      .or(
        `usuario_id.eq.${u.id},email.eq.${u.email}`
      );

    // Delete the test authentication account.

    const { error } =
      await servicio.auth.admin.deleteUser(u.id);

    if (error) {

      console.error(
        `Failed to delete ${u.email}: ${error.message}`
      );

    }
  }
}

// ============================================================
// BACK UP AND RESTORE PRODUCT INVENTORY
// ============================================================

// Saves the current product prices, inventory quantities,
// and availability status before running tests.
//
// Returns a function that restores the original values
// after testing is complete.

export async function recordarProductos(skus) {

  const { data, error } = await servicio
    .from('productos')
    .select('sku, precio_cent, stock, activo')
    .in('sku', skus);

  if (error) {

    throw new Error(
      `Failed to retrieve products: ${error.message}`
    );

  }

  // Restore original product settings.

  return async () => {

    for (const p of data) {

      await servicio
        .from('productos')
        .update({

          precio_cent: p.precio_cent,

          stock: p.stock,

          activo: p.activo,

        })
        .eq('sku', p.sku);

    }
  };
}