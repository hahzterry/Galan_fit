// npm test
// Pure application logic: does not connect to Supabase or Stripe.
//
// Database permissions are tested against Supabase using:
// npm run probar:supabase
//
// NO BRIM HAT — USD Order and Authentication Tests
// All monetary values are stored in US cents.
// Example: 8800 cents = $88.00 USD.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  calcularPedido,
  ErrorPedido,
  ENVIO_CENT
} from '../src/lib/pedido.ts';

import * as auth from '../src/lib/auth.ts';

// ==========================================
// NO BRIM HAT TEST PRODUCT CATALOG
// ==========================================

const catalogo = new Map([
  [
    321,
    {
      sku: 321,
      nombre: 'O.G Brimless Braves',
      formato: 'Custom Brimless Hat',
      precio_cent: 8800,
      stock: null,
      activo: true,
    },
  ],
  [
    325,
    {
      sku: 325,
      nombre: 'Vintage Atlanta',
      formato: 'Handmade Brimless Hat',
      precio_cent: 8800,
      stock: 3,
      activo: true,
    },
  ],
  [
    337,
    {
      sku: 337,
      nombre: 'Camo Be Happy',
      formato: 'Custom Brimless Hat',
      precio_cent: 8800,
      stock: 0,
      activo: false,
    },
  ],
  [
    345,
    {
      sku: 345,
      nombre: 'Yankee No Brim',
      formato: 'Custom Brimless Hat',
      precio_cent: 8800,
      stock: null,
      activo: true,
    },
  ],
  [
    340,
    {
      sku: 340,
      nombre: 'ATL Vine',
      formato: 'Custom Brimless Hat',
      precio_cent: 8800,
      stock: null,
      activo: true,
    },
  ],
  [
    335,
    {
      sku: 335,
      nombre: 'Outkast Georgia',
      formato: 'Custom Brimless Hat',
      precio_cent: 8800,
      stock: null,
      activo: true,
    },
  ],
  [
    343,
    {
      sku: 343,
      nombre: 'Eagles Jawn',
      formato: 'Custom Brimless Hat',
      precio_cent: 8800,
      stock: null,
      activo: true,
    },
  ],
  [
    328,
    {
      sku: 328,
      nombre: '4 Pack Collection',
      formato: 'Four-piece Brimless Hat Collection',
      precio_cent: 33300,
      stock: null,
      activo: true,
    },
  ],
]);

// ==========================================
// SERVER-SIDE PRICE VALIDATION
// ==========================================

test(
  'Uses server-side USD prices instead of browser prices and charges shipping below $100',
  () => {
    const c = calcularPedido(
      [
        {
          sku: 321,
          unidades: 1,
          precio_cent: 1,
        },
      ],
      catalogo
    );

    // $88.00 USD
    assert.equal(c.subtotal_cent, 8800);

    // Shipping applies below $100.00 USD.
    assert.equal(c.envio_cent, ENVIO_CENT);

    assert.equal(
      c.total_cent,
      8800 + ENVIO_CENT
    );
  }
);

// ==========================================
// FREE SHIPPING AND DUPLICATE CART ITEMS
// ==========================================

test(
  'Provides free shipping on orders of $100 or more and combines duplicate cart items',
  () => {
    const c = calcularPedido(
      [
        {
          sku: 321,
          unidades: 1,
        },
        {
          sku: 321,
          unidades: 1,
        },
      ],
      catalogo
    );

    assert.equal(c.lineas.length, 1);

    assert.equal(
      c.lineas[0]!.unidades,
      2
    );

    // Two hats at $88.00 = $176.00 USD.
    assert.equal(c.subtotal_cent, 17600);

    assert.equal(c.envio_cent, 0);

    assert.equal(c.total_cent, 17600);
  }
);

// ==========================================
// EXACT FREE SHIPPING THRESHOLD
// ==========================================

test(
  'Applies free shipping at exactly $100.00 USD',
  () => {
    const testCatalog = new Map(catalogo);

    testCatalog.set(999, {
      sku: 999,
      nombre: 'Shipping Threshold Test Product',
      formato: 'Test Product',
      precio_cent: 10000,
      stock: null,
      activo: true,
    });

    const c = calcularPedido(
      [
        {
          sku: 999,
          unidades: 1,
        },
      ],
      testCatalog
    );

    assert.equal(c.subtotal_cent, 10000);

    assert.equal(c.envio_cent, 0);

    assert.equal(c.total_cent, 10000);
  }
);

// ==========================================
// FOUR HAT COLLECTION
// ==========================================

test(
  'Calculates the 4 Pack Collection at $333.00 USD with free shipping',
  () => {
    const c = calcularPedido(
      [
        {
          sku: 328,
          unidades: 1,
        },
      ],
      catalogo
    );

    assert.equal(c.lineas.length, 1);

    assert.equal(c.subtotal_cent, 33300);

    assert.equal(c.envio_cent, 0);

    assert.equal(c.total_cent, 33300);
  }
);

// ==========================================
// MULTIPLE DIFFERENT PRODUCTS
// ==========================================

test(
  'Calculates multiple No Brim Hat products in USD',
  () => {
    const c = calcularPedido(
      [
        {
          sku: 321,
          unidades: 1,
        },
        {
          sku: 345,
          unidades: 1,
        },
        {
          sku: 343,
          unidades: 1,
        },
      ],
      catalogo
    );

    assert.equal(c.lineas.length, 3);

    // Three hats at $88.00 = $264.00 USD.
    assert.equal(c.subtotal_cent, 26400);

    assert.equal(c.envio_cent, 0);

    assert.equal(c.total_cent, 26400);
  }
);

// ==========================================
// CART VALIDATION AND INVENTORY SECURITY
// ==========================================

test(
  'Rejects empty carts, invalid quantities, unavailable products and insufficient inventory',
  () => {
    // Empty shopping cart.
    assert.throws(
      () => calcularPedido([], catalogo),
      ErrorPedido
    );

    // Invalid shopping cart data.
    assert.throws(
      () => calcularPedido('x', catalogo),
      ErrorPedido
    );

    assert.throws(
      () => calcularPedido(null, catalogo),
      ErrorPedido
    );

    // Zero quantity.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 321, unidades: 0 }],
          catalogo
        ),
      ErrorPedido
    );

    // Negative quantity.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 321, unidades: -2 }],
          catalogo
        ),
      ErrorPedido
    );

    // Decimal quantity.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 321, unidades: 1.5 }],
          catalogo
        ),
      ErrorPedido
    );

    // Invalid SKU.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: '1 OR 1=1', unidades: 1 }],
          catalogo
        ),
      ErrorPedido
    );

    // Sold-out or discontinued product.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 337, unidades: 1 }],
          catalogo
        ),
      ErrorPedido
    );

    // Product does not exist.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 99999, unidades: 1 }],
          catalogo
        ),
      ErrorPedido
    );

    // Only three Vintage Atlanta hats are available.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 325, unidades: 4 }],
          catalogo
        ),
      ErrorPedido
    );

    // Maximum quantity exceeded.
    assert.throws(
      () =>
        calcularPedido(
          [{ sku: 321, unidades: 100 }],
          catalogo
        ),
      ErrorPedido
    );

    // Maximum number of cart entries exceeded.
    assert.throws(
      () =>
        calcularPedido(
          Array.from(
            { length: 51 },
            () => ({
              sku: 321,
              unidades: 1,
            })
          ),
          catalogo
        ),
      ErrorPedido
    );
  }
);

// ==========================================
// DUPLICATE ITEMS AND STOCK VALIDATION
// ==========================================

test(
  'Prevents duplicate cart entries from bypassing inventory limits',
  () => {
    assert.throws(
      () =>
        calcularPedido(
          [
            {
              sku: 325,
              unidades: 2,
            },
            {
              sku: 325,
              unidades: 2,
            },
          ],
          catalogo
        ),
      ErrorPedido
    );
  }
);

// ==========================================
// SECURE WEBSITE REDIRECTS
// ==========================================

test(
  'Safe redirects only allow navigation within NoBrimHat.com',
  () => {
    assert.equal(
      auth.rutaSegura('/cesta'),
      '/cesta'
    );

    assert.equal(
      auth.rutaSegura(
        '/cuenta/pedidos/12?pagado=1#arriba'
      ),
      '/cuenta/pedidos/12?pagado=1#arriba'
    );

    assert.equal(
      auth.rutaSegura(null),
      '/cuenta'
    );

    assert.equal(
      auth.rutaSegura('', '/admin'),
      '/admin'
    );

    // These URLs could redirect customers to an
    // external website if accepted without validation.

    const attacks = [
      '//malicious.example',
      '///malicious.example',
      'https://malicious.example',
      'http:malicious.example',
      'javascript:alert(1)',
      '/\\malicious.example',
      '/\t/malicious.example',
      '/\n/malicious.example',
      '/\r/malicious.example',
      '/.//malicious.example',
      '/%2e//malicious.example',
      '\\\\malicious.example',
      ' /malicious',
    ];

    for (const attack of attacks) {
      const result = auth.rutaSegura(attack);

      assert.equal(
        new URL(
          result,
          'https://nobrimhat.com'
        ).origin,
        'https://nobrimhat.com',
        `${JSON.stringify(attack)} -> ${result}`
      );

      assert.ok(
        !result.startsWith('//'),
        `${JSON.stringify(attack)} -> ${result}`
      );
    }

    // Encoded characters remain an internal URL.

    assert.equal(
      new URL(
        auth.rutaSegura(
          '/%2F%2Fmalicious.example'
        ),
        'https://nobrimhat.com'
      ).host,
      'nobrimhat.com'
    );
  }
);

// ==========================================
// ADMIN ROLE SECURITY
// ==========================================

test(
  'Administrator permissions must come from app_metadata and never user_metadata',
  () => {
    const base = {
      id: 'u1',
      email: 'alex@example.com',
    };

    assert.equal(
      auth.usuarioDe({
        ...base,
        app_metadata: {
          rol: 'admin',
        },
      }).rol,
      'admin'
    );

    assert.equal(
      auth.usuarioDe({
        ...base,
        user_metadata: {
          rol: 'admin',
        },
      }).rol,
      'cliente'
    );

    assert.equal(
      auth.usuarioDe({
        ...base,
        app_metadata: {
          rol: 'ADMIN',
        },
      }).rol,
      'cliente'
    );

    assert.equal(
      auth.usuarioDe({
        ...base,
        app_metadata: {
          rol: ['admin'],
        },
      }).rol,
      'cliente'
    );

    assert.equal(
      auth.usuarioDe({
        ...base,
        user_metadata: {
          nombre: '  Alex  ',
        },
      }).nombre,
      'Alex'
    );

    assert.equal(
      auth.usuarioDe(base).nombre,
      'alex',
      'Uses the email username when no name is provided'
    );
  }
);

// ==========================================
// BRUTE-FORCE LOGIN PROTECTION
// ==========================================

test(
  'Blocks login attempts for 15 minutes after five failed attempts',
  () => {
    const email =
      `security-test-${Date.now()}@example.com`;

    const startTime = Date.now();

    for (let i = 0; i < 4; i++) {
      auth.anotarFallo(email, startTime);
    }

    assert.equal(
      auth.bloqueado(email, startTime),
      false
    );

    auth.anotarFallo(email, startTime);

    assert.equal(
      auth.bloqueado(email, startTime),
      true
    );

    assert.equal(
      auth.bloqueado(
        email,
        startTime + 16 * 60_000
      ),
      false,
      'Account unlocks after the protection window expires'
    );

    auth.anotarFallo(email, startTime);

    auth.olvidarFallos(email);

    assert.equal(
      auth.bloqueado(email, startTime),
      false
    );
  }
);

// ==========================================
// CUSTOMER REGISTRATION VALIDATION
// ==========================================

test(
  'Validates customer email, name and password length from 8 to 72 bytes',
  () => {
    assert.deepEqual(
      auth.validarRegistro({
        email: ' Alex@Example.COM ',
        nombre: ' Alex ',
        password: 'NoBrimHat2026!',
      }),
      {
        email: 'alex@example.com',
        nombre: 'Alex',
        password: 'NoBrimHat2026!',
      }
    );

    // Invalid email address.
    assert.throws(
      () =>
        auth.validarRegistro({
          email: 'invalid-email',
          nombre: 'Alex',
          password: 'NoBrimHat2026!',
        }),
      auth.ErrorAuth
    );

    // Customer name is too short.
    assert.throws(
      () =>
        auth.validarRegistro({
          email: 'alex@example.com',
          nombre: 'A',
          password: 'NoBrimHat2026!',
        }),
      auth.ErrorAuth
    );

    // Password is too short.
    assert.throws(
      () => auth.validarClave('short'),
      auth.ErrorAuth
    );

    // Password exceeds the UTF-8 byte limit.
    assert.throws(
      () => auth.validarClave('é'.repeat(40)),
      auth.ErrorAuth,
      '80 bytes in UTF-8'
    );

    // Maximum supported password length.
    assert.doesNotThrow(
      () => auth.validarClave('a'.repeat(72))
    );
  }
);

// ==========================================
// PASSWORD RECOVERY SECURITY
// ==========================================

test(
  'Allows password changes without the current password only with a recent recovery session',
  () => {
    const now = Date.now();

    const timestamp = Math.floor(now / 1000);

    assert.equal(
      auth.recuperacionReciente(
        [
          {
            method: 'recovery',
            timestamp: timestamp - 60,
          },
        ],
        now
      ),
      true
    );

    assert.equal(
      auth.recuperacionReciente(
        [
          {
            method: 'otp',
            timestamp: timestamp - 60,
          },
        ],
        now
      ),
      true
    );

    // Expired recovery session.
    assert.equal(
      auth.recuperacionReciente(
        [
          {
            method: 'recovery',
            timestamp: timestamp - 16 * 60,
          },
        ],
        now
      ),
      false
    );

    // Standard password authentication.
    assert.equal(
      auth.recuperacionReciente(
        [
          {
            method: 'password',
            timestamp,
          },
        ],
        now
      ),
      false
    );

    // Missing authentication information.
    assert.equal(
      auth.recuperacionReciente(
        undefined,
        now
      ),
      false
    );

    // Missing timestamp.
    assert.equal(
      auth.recuperacionReciente(
        ['otp'],
        now
      ),
      false,
      'A timestamp is required to verify session age'
    );
  }
);

// ==========================================
// SUPABASE ERROR MESSAGE SECURITY
// ==========================================

test(
  'Supabase authentication errors do not expose internal technical details',
  () => {
    const invalidCredentials = auth.mensajeAuth({
      code: 'invalid_credentials',
    });

    const rateLimit = auth.mensajeAuth({
      status: 429,
    });

    const unknownError = auth.mensajeAuth({
      code: 'unknown_internal_error',
      status: 500,
    });

    assert.equal(
      typeof invalidCredentials,
      'string'
    );

    assert.equal(
      typeof rateLimit,
      'string'
    );

    assert.equal(
      typeof unknownError,
      'string'
    );

    assert.ok(invalidCredentials.length > 0);

    assert.ok(rateLimit.length > 0);

    assert.ok(unknownError.length > 0);

    assert.ok(
      !unknownError.includes(
        'unknown_internal_error'
      ),
      'Internal error codes must not be exposed'
    );
  }
);

// ==========================================
// ORDER CONFIRMATION EMAILS — USD
// ==========================================

test(
  'Order confirmation emails use USD, escape customer input and include secure order links',
  async () => {
    const {
      correoBodega,
      correoCliente
    } = await import('../src/lib/correo.ts');

    const order = {
      id: 42,

      usuario_id: null,

      email: 'alex@example.com',

      estado: 'pagado' as const,

      // One custom hat: $88.00 USD.
      subtotal_cent: 8800,

      // Example shipping charge: $7.00 USD.
      envio_cent: 700,

      // Total: $95.00 USD.
      total_cent: 9500,

      stripe_sesion: 'cs_test_example',

      envio_nombre:
        'Alex <script>alert(1)</script>',

      envio_direccion:
        '123 "Peachtree" Street, Atlanta, GA 30303, USA',

      creado: '',

      pagado: '',

      actualizado: '',

      lineas: [
        {
          sku: 321,

          nombre:
            'O.G <b>Brimless Braves</b>',

          formato:
            'Custom Brimless Hat',

          unidades: 1,

          precio_cent: 8800,
        },
      ],
    };

    const businessEmail = correoBodega(
      order,
      'https://nobrimhat.com'
    );

    const customerEmail = correoCliente(
      order,
      'https://nobrimhat.com'
    );

    // Validate both email templates.

    for (const html of [
      businessEmail.html,
      customerEmail.html,
    ]) {
      // Prevent unescaped HTML injection.

      assert.ok(
        !html.includes('<script>') &&
        !html.includes('<b>Brimless Braves'),
        'Customer HTML must be escaped'
      );

      assert.ok(
        html.includes('&#60;script&#62;') &&
        html.includes('&#34;Peachtree&#34;'),
        'Special characters must be escaped'
      );

      // Verify American USD currency formatting.

      assert.match(
        html,
        /\$95\.00/,
        'Order total must be displayed in USD'
      );

      // Reject legacy European currency formatting.

      assert.ok(
        !html.includes('€'),
        'Euro currency symbols are not permitted'
      );
    }

    // Business order notification subject.

    assert.match(
      businessEmail.subject,
      /^New order #42 · \$95\.00$/
    );

    // Business email contains the admin order link.

    assert.ok(
      businessEmail.html.includes(
        'https://nobrimhat.com/admin/pedidos/42'
      )
    );

    assert.ok(
      businessEmail.text.includes(
        'alex@example.com'
      )
    );

    // Customer email contains the customer order link.

    assert.ok(
      customerEmail.html.includes(
        'https://nobrimhat.com/cuenta/pedidos/42'
      )
    );

    // Customer emails must not expose admin links.

    assert.ok(
      !customerEmail.html.includes('/admin/')
    );

    // Customer confirmation email subject.

    assert.equal(
      customerEmail.subject,
      'Your order #42 is confirmed'
    );
  }
);

// ==========================================
// ORDER EMAILS — FREE SHIPPING
// ==========================================

test(
  'Free shipping orders display the correct USD total',
  async () => {
    const {
      correoBodega,
      correoCliente
    } = await import('../src/lib/correo.ts');

    const order = {
      id: 43,

      usuario_id: null,

      email: 'customer@example.com',

      estado: 'pagado' as const,

      subtotal_cent: 17600,

      envio_cent: 0,

      total_cent: 17600,

      stripe_sesion: 'cs_test_free_shipping',

      envio_nombre: 'No Brim Hat Customer',

      envio_direccion:
        '123 Main Street, Atlanta, GA 30303, USA',

      creado: '',

      pagado: '',

      actualizado: '',

      lineas: [
        {
          sku: 321,

          nombre: 'O.G Brimless Braves',

          formato: 'Custom Brimless Hat',

          unidades: 2,

          precio_cent: 8800,
        },
      ],
    };

    const businessEmail = correoBodega(
      order,
      'https://nobrimhat.com'
    );

    const customerEmail = correoCliente(
      order,
      'https://nobrimhat.com'
    );

    for (const html of [
      businessEmail.html,
      customerEmail.html,
    ]) {
      assert.match(html, /\$176\.00/);

      assert.ok(!html.includes('€'));
    }
  }
);

// ==========================================
// USD CURRENCY FORMAT VALIDATION
// ==========================================

test(
  'Formats US cents as American dollars',
  async () => {
    const { euros } = await import(
      '../src/lib/pedido.ts'
    );

    assert.equal(
      euros(8800),
      '$88.00'
    );

    assert.equal(
      euros(33300),
      '$333.00'
    );

    assert.equal(
      euros(700),
      '$7.00'
    );

    assert.equal(
      euros(9500),
      '$95.00'
    );

    assert.equal(
      euros(10000),
      '$100.00'
    );

    assert.equal(
      euros(17600),
      '$176.00'
    );

    assert.equal(
      euros(100000),
      '$1,000.00'
    );

    assert.equal(
      euros(0),
      '$0.00'
    );
  }
);