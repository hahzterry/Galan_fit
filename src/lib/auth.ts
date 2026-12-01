// ============================================================
// NO BRIM HAT — AUTHENTICATION AND ACCOUNT SECURITY
// ============================================================
//
// Account and session rules without external dependencies
// on Astro or Supabase, allowing testing with `node --test`.
//
// Supabase Auth requests are handled by the account pages
// under /cuenta and the authentication middleware.
//
// ============================================================

export type Usuario = {
  id: string;
  email: string;
  nombre: string;
  rol: 'cliente' | 'admin';
};

type UsuarioSupabase = {
  id: string;
  email?: string | null;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};


// ============================================================
// CUSTOMER IDENTITY AND ADMINISTRATOR PERMISSIONS
// ============================================================

/**
 * User roles must ONLY come from app_metadata.
 *
 * Administrator permissions can only be modified through
 * authorized server-side operations, the Supabase dashboard,
 * or the `npm run crear-admin` command.
 *
 * Customers can modify their own user_metadata, so it must
 * never be trusted when assigning administrator permissions.
 */

export function usuarioDe(u: UsuarioSupabase): Usuario {

  const email = u.email ?? '';

  const nombre =
    typeof u.user_metadata?.nombre === 'string'
      ? u.user_metadata.nombre.trim().slice(0, 100)
      : '';

  return {
    id: u.id,
    email,
    nombre: nombre || email.split('@')[0]!,
    rol:
      u.app_metadata?.rol === 'admin'
        ? 'admin'
        : 'cliente',
  };

}


// ============================================================
// SECURE ACCOUNT REDIRECTS
// ============================================================

const BASE = 'http://interno.invalid';

/**
 * Returns the requested destination only if it is a valid
 * internal website path. Otherwise, returns the default path.
 *
 * Uses the same URL parser as the browser to normalize
 * tabs, line breaks, and backslashes.
 *
 * This prevents malicious external redirects and protects
 * customers from being redirected to unauthorized websites.
 */

export function rutaSegura(
  volver: string | null | undefined,
  porDefecto = '/cuenta'
): string {

  if (!volver || !volver.startsWith('/')) {
    return porDefecto;
  }

  let u: URL;

  try {

    u = new URL(volver, BASE);

  } catch {

    return porDefecto;

  }

  const ruta =
    u.pathname +
    u.search +
    u.hash;

  return u.origin === BASE && !ruta.startsWith('//')
    ? ruta
    : porDefecto;

}


// ============================================================
// BRUTE-FORCE SIGN-IN PROTECTION
// ============================================================
//
// Failed sign-in attempts are stored in the memory of each
// server instance.
//
// Vercel uses multiple server instances that may be recycled,
// so this provides an initial layer of protection.
//
// Supabase Auth rate limits provide additional protection.
// CAPTCHA can also be enabled if automated attacks occur.
//
// ============================================================

const fallos = new Map<
  string,
  {
    n: number;
    desde: number;
  }
>();

// Lockout window: 15 minutes.

const VENTANA_MS = 15 * 60_000;

// Maximum failed sign-in attempts.

const MAX_FALLOS = 5;


// ============================================================
// CHECK WHETHER AN ACCOUNT IS TEMPORARILY LOCKED
// ============================================================

export function bloqueado(
  email: string,
  ahora = Date.now()
): boolean {

  const f = fallos.get(email);

  if (!f) {
    return false;
  }

  // Reset failed attempts after the lockout window expires.

  if (ahora - f.desde > VENTANA_MS) {

    fallos.delete(email);

    return false;

  }

  return f.n >= MAX_FALLOS;

}


// ============================================================
// RECORD A FAILED SIGN-IN ATTEMPT
// ============================================================

export function anotarFallo(
  email: string,
  ahora = Date.now()
) {

  const f = fallos.get(email);

  if (!f || ahora - f.desde > VENTANA_MS) {

    fallos.set(email, {
      n: 1,
      desde: ahora,
    });

  } else {

    f.n++;

  }

  // Prevent the in-memory record from growing indefinitely.

  if (fallos.size > 10_000) {

    fallos.delete(
      fallos.keys().next().value!
    );

  }

}


// ============================================================
// CLEAR FAILED SIGN-IN ATTEMPTS
// ============================================================

export function olvidarFallos(email: string) {

  fallos.delete(email);

}


// ============================================================
// CUSTOMER REGISTRATION VALIDATION
// ============================================================

export class ErrorAuth extends Error {}


// Basic email address validation.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


// ============================================================
// NORMALIZE EMAIL ADDRESS
// ============================================================

export function normalizarEmail(
  email: string
): string {

  return email.trim().toLowerCase();

}


// ============================================================
// VALIDATE CUSTOMER PASSWORD
// ============================================================

export function validarClave(password: string) {

  // Supabase uses bcrypt for password hashing.
  // bcrypt only processes the first 72 bytes of a password.

  if (password.length < 8) {

    throw new ErrorAuth(
      'Your password must contain at least 8 characters.'
    );

  }

  if (new TextEncoder().encode(password).length > 72) {

    throw new ErrorAuth(
      'Your password is too long. The maximum length is 72 bytes.'
    );

  }

}


// ============================================================
// VALIDATE CUSTOMER REGISTRATION FORM
// ============================================================

export function validarRegistro(datos: {
  email: string;
  nombre: string;
  password: string;
}) {

  const email = normalizarEmail(datos.email);

  const nombre = datos.nombre.trim();

  // Validate the customer's email address.

  if (!EMAIL.test(email) || email.length > 200) {

    throw new ErrorAuth(
      'Please enter a valid email address.'
    );

  }

  // Validate the customer's name.

  if (nombre.length < 2 || nombre.length > 100) {

    throw new ErrorAuth(
      'Please enter your name using between 2 and 100 characters.'
    );

  }

  // Validate the customer's password.

  validarClave(datos.password);

  return {
    email,
    nombre,
    password: datos.password,
  };

}


// ============================================================
// CHECK EMAIL ADDRESS VALIDITY
// ============================================================

export function emailValido(email: string): boolean {

  return EMAIL.test(email) && email.length <= 200;

}


// ============================================================
// SUPABASE AUTHENTICATION ERROR MESSAGES
// ============================================================
//
// Converts Supabase authentication error codes into clear,
// customer-friendly American English messages.
//
// ============================================================

export function mensajeAuth(e: {
  code?: string;
  status?: number;
}): string {

  switch (e.code) {

    // Incorrect email address or password.

    case 'invalid_credentials':

      return 'Incorrect email address or password. Please try again.';


    // Customer has not confirmed their email address.

    case 'email_not_confirmed':

      return 'Please verify your email address using the confirmation link we sent when you created your No Brim Hat account.';


    // Customer already has an account.

    case 'user_already_exists':
    case 'email_exists':

      return 'An account already exists with this email address. Please sign in or reset your password.';


    // Password does not meet security requirements.

    case 'weak_password':

      return 'Your password is not strong enough. Use at least 8 characters and a combination of letters and numbers.';


    // Customer attempted to reuse their existing password.

    case 'same_password':

      return 'Your new password must be different from your current password.';


    // Invalid email address.

    case 'email_address_invalid':

      return 'Please enter a valid email address.';


    // Expired or previously used verification link.

    case 'otp_expired':

      return 'This verification link has expired or has already been used. Please request a new link.';


    // Too many authentication or email requests.

    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':

      return 'Too many requests. Please wait a few minutes and try again.';

  }


  // Handle additional rate-limit responses.

  if (e.status === 429) {

    return 'Too many attempts. Please wait a few minutes and try again.';

  }


  // Default message for unexpected authentication errors.

  return 'We were unable to complete your request. Please try again in a few minutes.';

}


// ============================================================
// SECURE PASSWORD RECOVERY
// ============================================================
//
// Supabase provides authentication method references as
// objects containing a method and timestamp.
//
// RFC 8176 also permits authentication method references
// represented as strings without timestamps.
//
// ============================================================

type Amr = (
  string |
  {
    method?: string;
    timestamp?: number;
  }
)[] | undefined;


/**
 * Checks whether the current session originated from an
 * email verification or password recovery link within
 * the last 15 minutes.
 *
 * Only these recent sessions are allowed to set a new
 * password without requiring the existing password.
 *
 * This helps prevent someone who obtains a normal customer
 * session from changing the password and taking control
 * of the account.
 *
 * Supabase may identify both password recovery and email
 * confirmation links using the 'otp' authentication method.
 * Both demonstrate access to the customer's email account.
 */

export function recuperacionReciente(
  amr: Amr,
  ahora = Date.now()
): boolean {

  return (amr ?? []).some(

    (m) =>

      typeof m === 'object' &&

      (
        m.method === 'recovery' ||
        m.method === 'otp'
      ) &&

      typeof m.timestamp === 'number' &&

      ahora / 1000 - m.timestamp < 15 * 60,

  );

}