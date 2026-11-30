// NO BRIM HAT — End-to-End Store Tests
//
// Tests the online store in a real Chromium browser
// using the Supabase configuration from .env.
//
// Start the development server in another terminal:
// npm run dev
//
// Run the end-to-end tests:
// npm run probar
//
// Optional custom URL:
// npm run probar -- http://localhost:4321
//
// Use a dedicated test Supabase database.
// Use Stripe test mode only.
//
// All monetary values are stored in US cents.
// $88.00 USD = 8800 cents.
//
// Account confirmation and password recovery links
// are generated using the Supabase Admin API.
//
// Test accounts and modified product settings
// are cleaned up at the end.

import { chromium } from 'playwright';
import assert from 'node:assert/strict';

import {
  borrarUsuarios,
  cambiarRol,
  CLAVE,
  confirmarPago,
  correoPrueba,
  crearPedido,
  recordarProductos,
  servicio
} from './lib-pruebas.mjs';

// ==========================================
// TEST CONFIGURATION
// ==========================================

const base = (
  process.argv[2] ?? 'http://localhost:4321'
).replace(/\/+$/, '');

const email = correoPrueba('e2e');

const CLAVE_NUEVA = 'NoBrimHat-2026!';

const STANDARD_SKU = 321;
const VIP_SKU = 322;
const EAGLES_SKU = 343;

const STANDARD_PRICE = 8800;
const VIP_PRICE = 11100;
const ADMIN_TEST_PRICE = 9950;

const PRODUCT_NAME = 'O.G Brimless Braves';

const PRODUCT_FORMAT = 'Custom Brimless Hat';

const CUSTOMER_NAME = 'Test Customer';

const CUSTOMER_ADDRESS =
  '123 Peachtree Street, Atlanta, GA 30303, USA';

// ==========================================
// USD CURRENCY FORMATTING
// ==========================================

const formatUSD = (cents) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);

// ==========================================
// BROWSER CONFIGURATION
// ==========================================

const nav = await chromium.launch();

const contexto = await nav.newContext({
  viewport: {
    width: 1280,
    height: 900,
  },
  reducedMotion: 'reduce',
});

const pagina = await contexto.newPage();

const errores = [];

pagina.on('pageerror', (e) => {
  errores.push(e.message);
});

// ==========================================
// TEST HELPERS
// ==========================================

let paso = 0;

const ok = (message) => {
  console.log(`  ✔ ${++paso}. ${message}`);
};

const texto = async (locator) =>
  ((await locator.textContent()) ?? '')
    .replace(/\s+/g, ' ')
    .trim();

const contador = async () =>
  texto(
    pagina.locator(
      '.boton-cesta [data-cesta-contador]'
    )
  );

const ir = (route) =>
  pagina.goto(base + route, {
    waitUntil: 'networkidle',
  });

// ==========================================
// CUSTOMER LOGIN
// ==========================================

const entrar = async (
  password = CLAVE,
  returnPath = ''
) => {

  await ir('/cuenta/entrar' + returnPath);

  await pagina
    .getByLabel(/Email address|Email/i)
    .fill(email);

  await pagina
    .getByLabel(/^Password$/i)
    .fill(password);

  await pagina
    .getByRole('button', {
      name: /^(Sign in|Log in|Login)$/i,
    })
    .click();

  await pagina.waitForLoadState('networkidle');

};

// ==========================================
// CUSTOMER LOGOUT
// ==========================================

const salir = async () => {

  await ir('/cuenta');

  await pagina
    .getByRole('button', {
      name: /Sign out|Log out/i,
    })
    .click();

  await pagina.waitForURL(base + '/');

};

// ==========================================
// SUPABASE AUTHENTICATION LINKS
// ==========================================

// Generate a single-use authentication link
// without sending a confirmation email.

const enlace = async (type) => {

  const { data, error } =
    await servicio.auth.admin.generateLink(

      type === 'signup'
        ? {
            type: 'signup',
            email,
            password: CLAVE,
            options: {
              data: {
                nombre: CUSTOMER_NAME,
              },
            },
          }
        : {
            type: 'recovery',
            email,
          }

    );

  if (error) {

    throw new Error(
      `Unable to generate ${type} link: ${error.message}`
    );

  }

  return {
    usuario: data.user,
    token: data.properties.hashed_token,
  };

};

// ==========================================
// TEST STATE
// ==========================================

let usuario;

let restaurarProductos = async () => {};

console.log('\n==========================================');
console.log('NO BRIM HAT — END-TO-END STORE TESTS');
console.log('==========================================');
console.log(`Website: ${base}`);
console.log('Currency: USD');
console.log(`Standard hat: ${formatUSD(STANDARD_PRICE)}`);
console.log(`VIP experience: ${formatUSD(VIP_PRICE)}`);
console.log('==========================================\n');

try {

  // ========================================
  // 1. HOMEPAGE PRODUCT CATALOG
  // ========================================

  // The initial catalog request registers
  // missing products in Supabase.

  await ir('/');

  restaurarProductos = await recordarProductos([
    STANDARD_SKU,
    VIP_SKU,
    EAGLES_SKU,
  ]);

  await pagina
    .locator('.bloque [data-anadir]')
    .first()
    .click();

  assert.equal(
    await contador(),
    '1'
  );

  await pagina
    .locator('[data-aviso-cesta]')
    .waitFor({
      state: 'visible',
    });

  ok(
    'Homepage: adding a brimless hat updates the shopping cart counter and displays a notification'
  );

  // ========================================
  // 2. PRODUCT PAGE AND VIP PRICING
  // ========================================

  await ir('/vinos/og-brimless-braves');

  // Select the VIP option using its existing SKU.
  // This avoids depending on the exact option label.

  await pagina
    .locator(
      `input[name="sku"][value="${VIP_SKU}"]`
    )
    .check();

  assert.equal(
    await texto(
      pagina.locator('[data-total]')
    ),
    formatUSD(VIP_PRICE)
  );

  await pagina
    .locator('.compra__boton')
    .click();

  assert.equal(
    await contador(),
    '2'
  );

  ok(
    'Product page: selecting the Atlanta VIP Experience displays $111.00 and adds it to the cart'
  );

  // ========================================
  // 3. SHOPPING CART PANEL
  // ========================================

  await pagina
    .locator('.boton-cesta')
    .click();

  const panel = pagina.locator(
    'dialog[data-cesta]'
  );

  await panel
    .locator('[data-linea]')
    .nth(1)
    .waitFor();

  assert.equal(
    await panel
      .locator('[data-linea]')
      .count(),
    2
  );

  assert.match(
    await texto(
      panel.locator(
        '[data-cesta-envio-coste]'
      )
    ),
    /^Free$/i
  );

  const beforeSubtotal = await texto(
    panel.locator('[data-cesta-subtotal]')
  );

  // Remove the first product.

  await panel
    .locator('[data-linea]')
    .first()
    .locator('[data-quitar]')
    .click();

  // Increase the remaining VIP product quantity.

  await panel
    .locator('[data-linea]')
    .first()
    .locator('[data-mas]')
    .click();

  assert.equal(
    await texto(
      panel.locator('[data-cesta-subtotal]')
    ),
    formatUSD(VIP_PRICE * 2),
    `Previous subtotal: ${beforeSubtotal}`
  );

  assert.match(
    await texto(
      panel.locator(
        '[data-cesta-envio-coste]'
      )
    ),
    /^Free$/i
  );

  ok(
    'Shopping cart: removing products, increasing quantities, calculating $222.00 and applying free shipping'
  );

  // ========================================
  // 4. CHECKOUT AUTHENTICATION
  // ========================================

  await panel
    .locator('[data-pagar]')
    .click();

  await pagina.waitForURL(
    /\/cuenta\/entrar\?volver=(%2F|\/)cesta/
  );

  ok(
    'Checkout: unauthenticated customers are redirected to sign in and returned to their cart'
  );

  // ========================================
  // 5. SERVER-SIDE REGISTRATION VALIDATION
  // ========================================

  // Hats do not require alcohol-related age
  // verification. Test invalid registration
  // information instead of the old wine-store
  // age restriction.

  const invalidRegistration = await fetch(
    base + '/cuenta/registro',
    {
      method: 'POST',
      headers: {
        'content-type':
          'application/x-www-form-urlencoded',
        origin: base,
      },
      body: new URLSearchParams({
        nombre: 'X',
        email: 'invalid-email',
        password: 'short',
        privacidad: 'si',
      }),
    }
  );

  assert.equal(
    invalidRegistration.status,
    400
  );

  ok(
    'Registration: the server rejects invalid customer information'
  );

  // ========================================
  // 6. CUSTOMER EMAIL CONFIRMATION
  // ========================================

  const alta = await enlace('signup');

  usuario = alta.usuario;

  await entrar();

  assert.match(
    await texto(
      pagina.locator(
        '.caja-cuenta [role=alert]'
      )
    ),
    /confirm.*email|verify.*email|email.*not confirmed/i
  );

  await ir(
    `/cuenta/confirmar?token_hash=${alta.token}&type=email`
  );

  assert.ok(
    pagina.url().includes('/cuenta/confirmar'),
    'Opening the confirmation link must not automatically confirm the account'
  );

  await pagina
    .getByRole('button', {
      name: /Confirm.*email|Verify.*email/i,
    })
    .click();

  await pagina.waitForURL(
    base + '/cuenta?bienvenida=1'
  );

  await pagina
    .getByText(/Email confirmed|Email verified/i)
    .first()
    .waitFor();

  ok(
    'Customer account: email verification is required and confirmation creates an authenticated session'
  );

  // ========================================
  // 7. SINGLE-USE CONFIRMATION LINKS
  // ========================================

  await ir(
    `/cuenta/confirmar?token_hash=${alta.token}&type=email`
  );

  await pagina
    .getByRole('button', {
      name: /Confirm.*email|Verify.*email/i,
    })
    .click();

  await pagina
    .getByText(
      /no longer valid|expired|already used|invalid link/i
    )
    .first()
    .waitFor();

  ok(
    'Security: email confirmation links cannot be reused'
  );

  // ========================================
  // 8. SESSION COOKIE SECURITY
  // ========================================

  const cookies = (
    await contexto.cookies()
  ).filter((cookie) =>
    cookie.name.startsWith('sb-')
  );

  assert.ok(
    cookies.length > 0 &&
    cookies.every(
      (cookie) =>
        cookie.httpOnly &&
        cookie.sameSite === 'Lax'
    ),
    JSON.stringify(
      cookies.map((cookie) => [
        cookie.name,
        cookie.httpOnly,
        cookie.sameSite,
      ])
    )
  );

  const privatePage = await pagina.goto(
    base + '/cuenta'
  );

  assert.match(
    privatePage.headers()['cache-control'] ?? '',
    /no-store/
  );

  ok(
    'Security: Supabase session cookies use HttpOnly and SameSite=Lax; private pages disable caching'
  );

  // ========================================
  // 9. STRIPE CHECKOUT
  // ========================================

  await ir('/cesta');

  await pagina
    .locator('.cesta-pagina [data-pagar]')
    .click();

  const checkoutError = pagina.locator(
    '.cesta-pagina [data-cesta-error]'
  );

  // The original test expected a checkout error
  // when Stripe was not configured.
  //
  // This version also supports a successful
  // redirect to Stripe Checkout.
  //
  // No payment is submitted.

  const checkoutResult = await Promise.race([

    pagina
      .waitForURL(
        (url) =>
          url.hostname === 'checkout.stripe.com',
        {
          timeout: 30000,
        }
      )
      .then(() => 'stripe')
      .catch(() => 'timeout'),

    checkoutError
      .waitFor({
        state: 'visible',
        timeout: 30000,
      })
      .then(() => 'error')
      .catch(() => 'timeout'),

  ]);

  if (checkoutResult === 'stripe') {

    assert.equal(
      new URL(pagina.url()).hostname,
      'checkout.stripe.com'
    );

    ok(
      'Stripe checkout: authenticated customer is redirected to Stripe'
    );

    await ir('/cesta');

  } else if (checkoutResult === 'error') {

    const message = await texto(
      checkoutError
    );

    assert.match(
      message,
      /Stripe|payment|checkout/i
    );

    ok(
      `Stripe checkout: server returned a payment error (${message.slice(0, 80)})`
    );

  } else {

    throw new Error(
      'Stripe checkout did not redirect or display a payment error'
    );

  }

  // ========================================
  // 10. SIMULATED PAID ORDER
  // ========================================

  // Simulate the database state created by
  // a successful Stripe payment webhook.
  //
  // This does not charge a real credit card.

  const { id, sesion } = await crearPedido(
    usuario,
    [
      {
        sku: STANDARD_SKU,
        nombre: PRODUCT_NAME,
        formato: PRODUCT_FORMAT,
        unidades: 2,
        precio_cent: STANDARD_PRICE,
      },
    ]
  );

  assert.equal(
    await confirmarPago(
      sesion,
      CUSTOMER_NAME,
      CUSTOMER_ADDRESS
    ),
    true
  );

  ok(
    'Order processing: simulated payment creates a paid order for two $88.00 hats'
  );

  // ========================================
  // 11. CUSTOMER ORDER HISTORY
  // ========================================

  await ir('/cuenta');

  const orderLabel = new RegExp(
    `Order\\s*#?\\s*${id}\\b`,
    'i'
  );

  await pagina
    .getByText(orderLabel)
    .first()
    .waitFor();

  assert.ok(
    await pagina
      .getByText(
        /Paid.*Preparing|Paid.*Processing/i
      )
      .first()
      .isVisible()
  );

  assert.ok(
    await pagina
      .locator('.comprado__nombre', {
        hasText: PRODUCT_NAME,
      })
      .isVisible()
  );

  ok(
    'My Account: customer can view paid orders and previously purchased brimless hats'
  );

  // ========================================
  // 12. ORDER DETAILS AND REORDERING
  // ========================================

  await pagina
    .getByText(orderLabel)
    .first()
    .click();

  await pagina.waitForURL(
    base + `/cuenta/pedidos/${id}`
  );

  assert.ok(
    await pagina
      .getByText(CUSTOMER_ADDRESS)
      .isVisible()
  );

  const unidadesEnCesta = () =>
    pagina.evaluate(() => {

      const cart = JSON.parse(
        localStorage.getItem('gp-cesta') ?? '[]'
      );

      return cart.reduce(
        (total, line) =>
          total + line.unidades,
        0
      );

    });

  const previousQuantity =
    await unidadesEnCesta();

  await pagina
    .getByRole('button', {
      name: /Order again|Reorder|Buy again/i,
    })
    .click();

  assert.equal(
    await unidadesEnCesta(),
    previousQuantity + 2
  );

  ok(
    'Order details: displays the US shipping address and allows customers to reorder products'
  );

  // ========================================
  // 13. INVALID ORDER ACCESS
  // ========================================

  assert.equal(
    (
      await pagina.goto(
        base + `/cuenta/pedidos/${id + 100000}`
      )
    ).status(),
    404
  );

  assert.equal(
    (
      await pagina.goto(
        base + '/cuenta/pedidos/abc'
      )
    ).status(),
    404
  );

  ok(
    'Security: nonexistent and invalid order IDs return HTTP 404'
  );

  // ========================================
  // 14. ADMIN ACCESS RESTRICTIONS
  // ========================================

  assert.equal(
    (
      await pagina.goto(base + '/admin')
    ).status(),
    403
  );

  assert.equal(
    (
      await pagina.goto(
        base + '/admin/productos'
      )
    ).status(),
    403
  );

  ok(
    'Security: regular customers cannot access the administration dashboard'
  );

  // ========================================
  // 15. ADMINISTRATOR PERMISSIONS
  // ========================================

  await cambiarRol(
    usuario.id,
    true
  );

  await ir('/admin');

  assert.ok(
    await pagina
      .getByRole('cell', {
        name: new RegExp(
          `(?:Order\\s*)?#\\s*${id}\\b|^${id}$`,
          'i'
        ),
      })
      .first()
      .isVisible()
  );

  await ir(
    `/admin/pedidos/${id}`
  );

  await pagina
    .getByRole('button', {
      name: /Mark as shipped/i,
    })
    .click();

  await pagina
    .getByText(
      /Status.*shipped|Order.*shipped|Marked as shipped/i
    )
    .first()
    .waitFor();

  await ir(
    `/cuenta/pedidos/${id}`
  );

  assert.ok(
    await pagina
      .locator(
        '.detalle__cabeza .estado--enviado'
      )
      .isVisible()
  );

  ok(
    'Administration: administrator permissions take effect and shipped order status is visible to the customer'
  );

  // ========================================
  // 16. ADMIN USD PRODUCT PRICE MANAGEMENT
  // ========================================

  await ir('/admin/productos');

  const adminPriceInput = pagina.locator(
    `#p-${EAGLES_SKU}-precio`
  );

  await adminPriceInput.fill(
    (ADMIN_TEST_PRICE / 100).toFixed(2)
  );

  await pagina
    .locator(`#p-${EAGLES_SKU} button`)
    .click();

  await pagina.waitForURL(
    new RegExp(`guardado=${EAGLES_SKU}`)
  );

  assert.equal(
    await pagina
      .locator(`#p-${EAGLES_SKU}-precio`)
      .inputValue(),
    '99.50'
  );

  // Preserve the original product route.

  await ir(
    '/vinos/pedro-ximenez-5-essences'
  );

  assert.ok(
    await pagina
      .locator('.formato__precio', {
        hasText: '$99.50',
      })
      .first()
      .isVisible()
  );

  // Restore the original product pricing.

  await restaurarProductos();

  ok(
    'Administration: updating Eagles Jawn to $99.50 USD is reflected on its product page and the original price is restored'
  );

  // ========================================
  // 17. ADMIN CUSTOMER MANAGEMENT
  // ========================================

  await ir('/admin/clientes');

  assert.ok(
    await pagina
      .getByText(email)
      .first()
      .isVisible()
  );

  ok(
    'Administration: registered customers appear in the customer management dashboard'
  );

  // ========================================
  // 18. REVOKE ADMINISTRATOR PERMISSIONS
  // ========================================

  await cambiarRol(
    usuario.id,
    false
  );

  assert.equal(
    (
      await pagina.goto(base + '/admin')
    ).status(),
    403
  );

  ok(
    'Security: revoking administrator permissions immediately prevents admin access'
  );

  // ========================================
  // 19. STRIPE WEBHOOK SECURITY
  // ========================================

  const json = {
    'content-type': 'application/json',
  };

  const webhook = await fetch(
    base + '/api/stripe/webhook',
    {
      method: 'POST',
      headers: json,
      body: '{}',
    }
  );

  assert.ok(
    [400, 503].includes(webhook.status),
    `Unexpected webhook response: ${webhook.status}`
  );

  ok(
    `Security: Stripe webhook rejects unsigned requests (${webhook.status})`
  );

  // ========================================
  // 20. CROSS-ORIGIN REQUEST SECURITY
  // ========================================

  const unauthorizedCheckout = await fetch(
    base + '/api/checkout',
    {
      method: 'POST',
      headers: {
        ...json,
        origin: 'https://malicious.example',
      },
      body: '{}',
    }
  );

  assert.equal(
    unauthorizedCheckout.status,
    403
  );

  const unauthorizedLogin = await fetch(
    base + '/cuenta/entrar',
    {
      method: 'POST',
      headers: {
        'content-type':
          'application/x-www-form-urlencoded',
        origin: 'https://malicious.example',
      },
      body: 'email=a&password=b',
    }
  );

  assert.equal(
    unauthorizedLogin.status,
    403
  );

  ok(
    'Security: checkout and authentication forms reject unauthorized external origins'
  );

  // ========================================
  // 21. PROTECTED ROUTES
  // ========================================

  await salir();

  const protectedRoutes = [
    '/%61dmin',
    '/admin/',
    '/cuenta/pedidos/1',
    '/%63uenta',
  ];

  for (const route of protectedRoutes) {

    const response = await fetch(
      base + route,
      {
        redirect: 'manual',
      }
    );

    assert.ok(
      [302, 303].includes(response.status) &&
      (
        response.headers.get('location') ?? ''
      ).includes('/cuenta/entrar'),
      `${route}: ${response.status}`
    );

  }

  ok(
    'Security: private customer and administrator routes require authentication, including encoded URLs'
  );

  // ========================================
  // 22. OPEN REDIRECT PROTECTION
  // ========================================

  await entrar(
    CLAVE,
    '?volver=%2F%09%2Fmalicious.example'
  );

  assert.equal(
    new URL(pagina.url()).origin,
    new URL(base).origin,
    pagina.url()
  );

  ok(
    'Security: malicious redirect parameters cannot send customers to an external website'
  );

  // ========================================
  // 23. PASSWORD CHANGE SECURITY
  // ========================================

  await ir('/cuenta/clave');

  assert.ok(
    pagina.url().includes(
      '/cuenta/recuperar?aviso=caducado'
    ),
    pagina.url()
  );

  ok(
    'Security: changing a password without the current password requires a valid recovery link'
  );

  await salir();

  // ========================================
  // 24. PASSWORD RECOVERY PRIVACY
  // ========================================

  const recoveryResponse = await fetch(
    base + '/cuenta/recuperar',
    {
      method: 'POST',
      headers: {
        'content-type':
          'application/x-www-form-urlencoded',
        origin: base,
      },
      body: new URLSearchParams({
        email: correoPrueba('nonexistent'),
      }),
    }
  );

  assert.match(
    await recoveryResponse.text(),
    /If an account|If there is an account|If an email|If your email/i
  );

  ok(
    'Security: password recovery does not reveal whether an email address is registered'
  );

  // ========================================
  // 25. PASSWORD RESET
  // ========================================

  const { token } = await enlace(
    'recovery'
  );

  await ir(
    `/cuenta/confirmar?token_hash=${token}&type=recovery`
  );

  await pagina
    .getByRole('button', {
      name: /Choose.*password|Set.*password|Reset.*password/i,
    })
    .click();

  await pagina.waitForURL(
    base + '/cuenta/clave'
  );

  await pagina
    .getByLabel(/^New password$/i)
    .fill(CLAVE_NUEVA);

  await pagina
    .getByLabel(
      /Confirm password|Repeat password|Confirm new password/i
    )
    .fill(CLAVE_NUEVA);

  await pagina
    .getByRole('button', {
      name: /Save.*password|Update.*password|Change.*password/i,
    })
    .click();

  await pagina.waitForURL(
    base + '/cuenta?aviso=clave'
  );

  await salir();

  // Verify the old password no longer works.

  await entrar(CLAVE);

  assert.match(
    await texto(
      pagina.locator(
        '.caja-cuenta [role=alert]'
      )
    ),
    /incorrect|invalid|wrong/i
  );

  // Verify the new password works.

  await entrar(CLAVE_NUEVA);

  assert.equal(
    new URL(pagina.url()).pathname,
    '/cuenta'
  );

  ok(
    'Password recovery: customers can reset their password and the previous password is rejected'
  );

  // ========================================
  // 26. CUSTOMER LOGOUT
  // ========================================

  await salir();

  await ir('/cuenta');

  assert.ok(
    pagina.url().includes(
      '/cuenta/entrar'
    )
  );

  ok(
    'Authentication: signing out prevents access to private customer pages'
  );

  // ========================================
  // 27. JAVASCRIPT ERROR VALIDATION
  // ========================================

  assert.deepEqual(
    errores,
    [],
    'Unexpected JavaScript errors were detected'
  );

  ok(
    'Browser: no unexpected JavaScript errors detected'
  );

  // ========================================
  // TEST RESULTS
  // ========================================

  console.log(
    '\n=========================================='
  );

  console.log(
    'NO BRIM HAT — ALL TESTS PASSED'
  );

  console.log(
    '=========================================='
  );

  console.log(
    `Successful checks: ${paso}`
  );

  console.log(
    'Store currency: USD'
  );

  console.log(
    'Payment provider: Stripe'
  );

  console.log(
    'Database provider: Supabase'
  );

  console.log(
    'Store location: Atlanta, Georgia, USA'
  );

  console.log(
    '==========================================\n'
  );

} catch (error) {

  console.error(
    '\n=========================================='
  );

  console.error(
    'NO BRIM HAT — TEST FAILED'
  );

  console.error(
    '=========================================='
  );

  console.error(
    `Completed checks: ${paso}`
  );

  console.error(
    error instanceof Error
      ? error.message
      : String(error)
  );

  console.error(
    '==========================================\n'
  );

  // Preserve a screenshot for debugging.

  await pagina
    .screenshot({
      path: 'nobrimhat-e2e-failure.png',
      fullPage: true,
    })
    .catch(() => {});

  process.exitCode = 1;

} finally {

  // ========================================
  // RESTORE ORIGINAL PRODUCT SETTINGS
  // ========================================

  console.log(
    'Restoring original product settings...'
  );

  try {

    await restaurarProductos();

    console.log(
      '✔ Original product settings restored'
    );

  } catch (error) {

    console.error(
      'Unable to restore product settings:',
      error
    );

    process.exitCode = 1;

  }

  // ========================================
  // REMOVE TEST CUSTOMER
  // ========================================

  try {

    if (!usuario) {

      const { data, error } =
        await servicio.auth.admin.listUsers();

      if (error) throw error;

      usuario = data.users.find(
        (user) => user.email === email
      );

    }

    if (usuario) {

      await borrarUsuarios([usuario]);

      console.log(
        '✔ Test customer cleanup completed'
      );

    }

  } catch (error) {

    console.error(
      'Unable to remove test customer:',
      error
    );

    process.exitCode = 1;

  }

  // ========================================
  // CLOSE BROWSER
  // ========================================

  await nav.close();

  console.log(
    '✔ Browser closed'
  );

}