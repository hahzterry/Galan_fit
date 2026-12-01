// ============================================================
// NO BRIM HAT — SHOPPING CART
// ============================================================
//
// Browser-based shopping cart using localStorage.
//
// Only product SKUs and quantities are stored locally.
// Product names, images, prices, and inventory are retrieved
// from /api/catalogo.
//
// The server recalculates and validates all prices during
// checkout to prevent unauthorized price modifications.
//
// ============================================================

import {
  costeEnvio,
  ENVIO_GRATIS_DESDE_CENT,
  euros,
  MAX_UNIDADES,
} from '../lib/pedido.ts';


// ============================================================
// SHOPPING CART TYPES
// ============================================================

type Linea = {
  sku: number;
  unidades: number;
};

type Info = {
  sku: number;
  nombre: string;
  formato: string;
  precio_cent: number;
  stock: number | null;
  activo: boolean;
  href: string;
  imagen: string;
  recortada: boolean;
};


// ============================================================
// SHOPPING CART CONFIGURATION
// ============================================================

// Preserve the original storage key for existing customer carts.

const CLAVE = 'gp-cesta';

// Respect the customer's reduced motion preferences.

const reduce = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

let catalogo: Map<number, Info> | null = null;

let cargando: Promise<void> | null = null;


// ============================================================
// READ SHOPPING CART
// ============================================================

function leer(): Linea[] {
  try {
    const v = JSON.parse(
      localStorage.getItem(CLAVE) ?? '[]'
    );

    return Array.isArray(v)
      ? v.filter(
          (l) =>
            Number.isInteger(l?.sku) &&
            Number.isInteger(l?.unidades) &&
            l.unidades > 0
        )
      : [];

  } catch {
    return [];
  }
}


// ============================================================
// SAVE SHOPPING CART
// ============================================================

function guardar(lineas: Linea[]) {
  try {

    localStorage.setItem(
      CLAVE,
      JSON.stringify(lineas)
    );

  } catch {

    // Local storage may be unavailable in private browsing
    // or when the browser storage limit has been reached.

  }

  pintar();
}


// ============================================================
// LOAD PRODUCT CATALOG
// ============================================================

function cargarCatalogo(): Promise<void> {

  cargando ??= fetch('/api/catalogo')

    .then((r) => (r.ok ? r.json() : []))

    .then((lista: Info[]) => {

      catalogo = new Map(
        lista.map((i) => [i.sku, i])
      );

    })

    .catch(() => {

      cargando = null;

    });

  return cargando;
}


// ============================================================
// PRODUCT INVENTORY LIMIT
// ============================================================

function tope(sku: number): number {

  const s = catalogo?.get(sku)?.stock;

  return s == null
    ? MAX_UNIDADES
    : Math.min(MAX_UNIDADES, s);

}


// ============================================================
// ADD PRODUCT TO SHOPPING CART
// ============================================================

export function anadir(
  sku: number,
  unidades = 1
) {

  const lineas = leer();

  const l = lineas.find(
    (x) => x.sku === sku
  );

  if (l) {

    l.unidades += unidades;

  } else {

    lineas.push({
      sku,
      unidades,
    });

  }

  // Prevent quantities from exceeding available inventory.

  for (const x of lineas) {

    x.unidades = Math.min(
      x.unidades,
      tope(x.sku)
    );

  }

  guardar(
    lineas.filter((x) => x.unidades > 0)
  );

}


// ============================================================
// UPDATE OR REMOVE PRODUCT QUANTITY
// ============================================================

function cambiar(
  sku: number,
  delta: number | null
) {

  const lineas = leer()

    .map((l) =>

      l.sku === sku

        ? {
            ...l,

            unidades:
              delta === null

                ? 0

                : Math.min(
                    l.unidades + delta,
                    tope(sku)
                  ),
          }

        : l

    )

    .filter((l) => l.unidades > 0);

  guardar(lineas);

}


// ============================================================
// EMPTY SHOPPING CART
// ============================================================

function vaciar() {

  guardar([]);

}


// ============================================================
// DOM ELEMENT HELPER
// ============================================================

function todos<T extends Element>(
  sel: string
) {

  return [
    ...document.querySelectorAll<T>(sel),
  ];

}


// ============================================================
// RENDER SHOPPING CART
// ============================================================

function pintar() {

  let lineas = leer();

  // Calculate the total number of products in the cart.

  const n = lineas.reduce(
    (s, l) => s + l.unidades,
    0
  );

  // Update shopping cart quantity badges.

  for (
    const el of todos('[data-cesta-contador]')
  ) {

    el.textContent = String(n);

  }

  // Update accessible shopping cart descriptions.

  for (
    const el of todos('[data-cesta-contador-texto]')
  ) {

    el.textContent =
      n === 0

        ? ', empty'

        : `, ${n} ${n === 1 ? 'product' : 'products'}`;

  }


  // Load the catalog if product information is unavailable.

  if (!catalogo) {

    if (lineas.length) {

      cargarCatalogo().then(pintar);

    }

    for (
      const el of todos<HTMLElement>(
        '[data-cesta-vacia]'
      )
    ) {

      el.hidden = lineas.length > 0;

    }

    return;

  }


  // Remove products that are no longer available for sale.

  const validas = lineas.filter(
    (l) => catalogo!.get(l.sku)?.activo
  );

  if (validas.length !== lineas.length) {

    lineas = validas;

    try {

      localStorage.setItem(
        CLAVE,
        JSON.stringify(lineas)
      );

    } catch {}

  }


  // Retrieve the shopping cart product template.

  const plantilla =
    document.querySelector<HTMLTemplateElement>(
      '[data-plantilla-linea]'
    );

  let subtotal = 0;


  // Render each product in every shopping cart container.

  for (
    const lista of todos<HTMLElement>(
      '[data-cesta-lineas]'
    )
  ) {

    lista.replaceChildren();

    for (const l of lineas) {

      const info = catalogo.get(l.sku)!;

      if (!plantilla) break;

      const li =
        plantilla.content.firstElementChild!
          .cloneNode(true) as HTMLElement;

      li.dataset.sku = String(l.sku);


      // Set product page links.

      for (
        const a of li.querySelectorAll<HTMLAnchorElement>(
          '[data-href]'
        )
      ) {

        a.href = info.href;

      }


      // Set product image.

      const img =
        li.querySelector<HTMLImageElement>(
          '[data-img]'
        )!;

      img.src = info.imagen;


      // Apply image styling for cutout product images.

      li.querySelector('.linea__foto')!
        .classList.toggle(
          'es-recorte',
          info.recortada
        );


      // Set product name.

      li.querySelector('[data-nombre]')!
        .textContent = info.nombre;


      // Set product variation or format.

      li.querySelector('[data-formato]')!
        .textContent = info.formato;


      // Calculate and display the product price in USD.

      li.querySelector('[data-importe]')!
        .textContent = euros(
          info.precio_cent * l.unidades
        );


      // Display the requested quantity.

      li.querySelector('[data-unidades]')!
        .textContent = String(l.unidades);


      // Decrease quantity accessibility label.

      li.querySelector('[data-menos]')!
        .setAttribute(
          'aria-label',
          `Decrease quantity of ${info.nombre}`
        );


      // Increase quantity accessibility label.

      const mas =
        li.querySelector<HTMLButtonElement>(
          '[data-mas]'
        )!;

      mas.setAttribute(
        'aria-label',
        `Increase quantity of ${info.nombre}`
      );


      // Disable the increase button at the inventory limit.

      mas.disabled =
        l.unidades >= tope(l.sku);


      // Remove product accessibility label.

      li.querySelector('[data-quitar]')!
        .setAttribute(
          'aria-label',
          `Remove ${info.nombre} from your cart`
        );


      // Add the completed product to the cart.

      lista.append(li);

    }

  }


  // ==========================================================
  // CALCULATE ORDER TOTALS
  // ==========================================================

  for (const l of lineas) {

    subtotal +=
      catalogo.get(l.sku)!.precio_cent *
      l.unidades;

  }


  // Calculate shipping using the configured shipping policy.

  const envio = lineas.length

    ? costeEnvio(subtotal)

    : 0;


  // Helper for updating text in all matching elements.

  const texto = (
    sel: string,
    t: string
  ) =>

    todos(sel).forEach(
      (el) => (el.textContent = t)
    );


  // Display order subtotal.

  texto(
    '[data-cesta-subtotal]',
    euros(subtotal)
  );


  // Display shipping cost.

  texto(
    '[data-cesta-envio-coste]',

    envio === 0

      ? 'FREE'

      : euros(envio)
  );


  // Display the final order total.

  texto(
    '[data-cesta-total]',
    euros(subtotal + envio)
  );


  // ==========================================================
  // FREE SHIPPING PROGRESS MESSAGE
  // ==========================================================

  texto(

    '[data-cesta-falta]',

    subtotal >= ENVIO_GRATIS_DESDE_CENT

      ? 'Congratulations! Your order qualifies for FREE U.S. shipping!'

      : `You're ${euros(
          ENVIO_GRATIS_DESDE_CENT - subtotal
        )} away from FREE U.S. shipping!`

  );


  // Update the free shipping progress bar.

  for (
    const b of todos<HTMLElement>(
      '[data-cesta-progreso]'
    )
  ) {

    b.style.setProperty(

      '--progreso',

      String(
        Math.min(
          1,
          subtotal / ENVIO_GRATIS_DESDE_CENT
        )
      )

    );

  }


  // Show the empty cart message when no products remain.

  for (
    const el of todos<HTMLElement>(
      '[data-cesta-vacia]'
    )
  ) {

    el.hidden = lineas.length > 0;

  }


  // Show order totals when products are in the cart.

  for (
    const el of todos<HTMLElement>(
      '[data-cesta-llena]'
    )
  ) {

    el.hidden = lineas.length === 0;

  }

}


// ============================================================
// ADD-TO-CART ANIMATION
// ============================================================

function volar(
  origen: HTMLImageElement | null | undefined
) {

  const destino =
    document.querySelector('.boton-cesta');


  // Animate the shopping cart quantity badge.

  const saltar = () =>

    todos('.boton-cesta__n').forEach((c) => {

      c.classList.remove('salta');

      void (c as HTMLElement).offsetWidth;

      c.classList.add('salta');

    });


  // Skip the flying animation when reduced motion is enabled.

  if (!origen || !destino || reduce()) {

    return saltar();

  }


  // Correct element coordinates when desktop CSS zoom
  // is applied to the HTML document.

  const z = Number(
    getComputedStyle(
      document.documentElement
    ).zoom
  ) || 1;


  const caja = (el: Element) => {

    const r = el.getBoundingClientRect();

    return {

      left: r.left / z,

      top: r.top / z,

      width: r.width / z,

      height: r.height / z,

    };

  };


  // Retrieve the source and destination positions.

  const a = caja(origen);

  const b = caja(destino);


  if (!a.width) {

    return saltar();

  }


  // Clone the product image for the flying animation.

  const clon =
    origen.cloneNode() as HTMLImageElement;


  Object.assign(clon.style, {

    position: 'fixed',

    left: `${a.left}px`,

    top: `${a.top}px`,

    width: `${a.width}px`,

    height: `${a.height}px`,

    objectFit: 'contain',

    zIndex: '60',

    pointerEvents: 'none',

  });


  clon.removeAttribute('srcset');

  clon.alt = '';

  document.body.append(clon);


  // Calculate the distance to the shopping cart icon.

  const dx =
    b.left + b.width / 2 -
    (a.left + a.width / 2);

  const dy =
    b.top + b.height / 2 -
    (a.top + a.height / 2);


  // Animate the product image toward the shopping cart.

  clon

    .animate(

      [

        {
          transform:
            'translate(0, 0) scale(1) rotate(0deg)',

          opacity: 1,
        },

        {
          transform:
            `translate(${dx * 0.55}px, ${dy - 80}px) scale(0.55) rotate(-8deg)`,

          opacity: 1,

          offset: 0.55,
        },

        {
          transform:
            `translate(${dx}px, ${dy}px) scale(0.12) rotate(-16deg)`,

          opacity: 0.4,
        },

      ],

      {
        duration: 750,

        easing:
          'cubic-bezier(0.45, 0, 0.25, 1)',
      }

    )

    .finished.then(() => {

      clon.remove();

      saltar();

    });

}


// ============================================================
// ADDED-TO-CART NOTIFICATION
// ============================================================

let temporizador: number | undefined;


function avisar(nombre: string) {

  const aviso =
    document.querySelector<HTMLElement>(
      '[data-aviso-cesta]'
    );

  if (!aviso) return;


  // Display the name of the product added to the cart.

  aviso.querySelector('[data-aviso-nombre]')!
    .textContent = nombre;

  aviso.hidden = false;


  // Reset the notification timer.

  clearTimeout(temporizador);


  // Automatically hide the notification after 4.5 seconds.

  temporizador = window.setTimeout(

    () => (aviso.hidden = true),

    4500

  );

}


// ============================================================
// OPEN SHOPPING CART DRAWER
// ============================================================

function abrirPanel() {

  // Close the mobile navigation menu if it is open.

  document.querySelector<HTMLDialogElement>(
    '[data-menu-movil]'
  )?.close();


  // Hide the added-to-cart notification.

  document.querySelector<HTMLElement>(
    '[data-aviso-cesta]'
  )?.setAttribute('hidden', '');


  // Open the shopping cart drawer.

  const d =
    document.querySelector<HTMLDialogElement>(
      '[data-cesta]'
    );

  if (d && !d.open) {

    d.showModal();

  }


  // Load current product information when needed.

  if (!catalogo) {

    cargarCatalogo().then(pintar);

  }

}


// ============================================================
// SECURE STRIPE CHECKOUT
// ============================================================

async function pagar(
  boton: HTMLButtonElement
) {

  const errores =
    todos<HTMLElement>(
      '[data-cesta-error]'
    );


  // Hide previous checkout error messages.

  errores.forEach(
    (e) => (e.hidden = true)
  );


  // Disable checkout buttons to prevent duplicate requests.

  todos<HTMLButtonElement>(
    '[data-pagar]'
  ).forEach(
    (b) => (b.disabled = true)
  );


  // Preserve the original checkout button contents.

  const textoOriginal = boton.innerHTML;


  // Display the English checkout loading message.

  boton.textContent = 'Preparing secure checkout…';


  try {

    // Submit product SKUs and quantities to the server.
    // The server validates inventory and calculates prices.

    const r = await fetch('/api/checkout', {

      method: 'POST',

      headers: {

        'content-type': 'application/json',

      },

      body: JSON.stringify({

        lineas: leer(),

      }),

    });


    // Read the checkout response.

    const d = await r.json().catch(
      () => ({})
    );


    // Redirect unauthenticated customers to the sign-in page.

    if (r.status === 401 && d.entrar) {

      location.href = d.entrar;

      return;

    }


    // Handle unsuccessful checkout requests.

    if (!r.ok || !d.url) {

      throw new Error(

        d.error ??

        'Unable to start secure checkout. Please try again.'

      );

    }


    // Redirect the customer to Stripe Checkout.

    location.href = d.url;


  } catch (e) {

    // Display checkout error messages.

    errores.forEach((el) => {

      el.textContent = (e as Error).message;

      el.hidden = false;

    });


    // Re-enable checkout buttons.

    todos<HTMLButtonElement>(
      '[data-pagar]'
    ).forEach(

      (b) => (b.disabled = false)

    );


    // Restore the original checkout button contents.

    boton.innerHTML = textoOriginal;

  }

}


// ============================================================
// SHOPPING CART CLICK EVENTS
// ============================================================
//
// Event listeners are registered once and continue working
// during Astro client-side page navigation.
//
// ============================================================

document.addEventListener('click', (e) => {

  const t = e.target as HTMLElement;


  // Clicking the shopping cart backdrop closes the drawer.

  if (
    t instanceof HTMLDialogElement &&
    t.matches('[data-cesta]')
  ) {

    return t.close();

  }


  // Open the shopping cart.

  if (t.closest('[data-abrir-cesta]')) {

    return abrirPanel();

  }


  // Close the shopping cart.

  if (t.closest('[data-cerrar-cesta]')) {

    return document.querySelector<HTMLDialogElement>(
      '[data-cesta]'
    )?.close();

  }


  // ==========================================================
  // ADD PRODUCTS TO CART
  // ==========================================================

  const anadirBtn =
    t.closest<HTMLElement>(
      '[data-anadir]'
    );


  if (
    anadirBtn &&
    !anadirBtn.closest('form')
  ) {

    e.preventDefault();


    // Check whether the button adds multiple products.

    const varios =
      anadirBtn.dataset.anadirVarios;


    if (varios) {

      for (
        const l of JSON.parse(varios) as Linea[]
      ) {

        anadir(
          l.sku,
          l.unidades
        );

      }

    } else {

      // Add an individual product.

      anadir(

        Number(anadirBtn.dataset.sku),

        Number(
          anadirBtn.dataset.unidades ?? 1
        )

      );

    }


    // Play the product add-to-cart animation.

    volar(

      anadirBtn
        .closest('[data-producto]')
        ?.querySelector<HTMLImageElement>('img')

    );


    // Display the added-to-cart notification.

    avisar(
      anadirBtn.dataset.nombre ?? 'Product'
    );

    return;

  }


  // ==========================================================
  // PRODUCT QUANTITY CONTROLS
  // ==========================================================

  const linea =
    t.closest<HTMLElement>(
      '[data-linea]'
    );


  if (linea) {

    const sku = Number(
      linea.dataset.sku
    );


    // Increase product quantity.

    if (t.closest('[data-mas]')) {

      cambiar(sku, 1);

    }


    // Decrease product quantity.

    else if (t.closest('[data-menos]')) {

      cambiar(sku, -1);

    }


    // Remove the product completely.

    else if (t.closest('[data-quitar]')) {

      cambiar(sku, null);

    }

    return;

  }


  // ==========================================================
  // CHECKOUT BUTTON
  // ==========================================================

  const pagarBtn =
    t.closest<HTMLButtonElement>(
      '[data-pagar]'
    );


  if (pagarBtn) {

    pagar(pagarBtn);

  }

});


// ============================================================
// PRODUCT PAGE PURCHASE FORM
// ============================================================
//
// Handles product variation selection and quantity selection
// from individual No Brim Hat product pages.
//
// ============================================================

document.addEventListener('submit', (e) => {

  const form =
    e.target as HTMLFormElement;


  // Only process product purchase forms.

  if (!form.matches('[data-form-compra]')) {

    return;

  }


  e.preventDefault();


  // Retrieve the selected product variation and quantity.

  const datos = new FormData(form);

  const sku = Number(
    datos.get('sku')
  );


  const unidades = Math.max(

    1,

    Math.min(

      MAX_UNIDADES,

      Number(
        datos.get('unidades')
      ) || 1

    )

  );


  // Add the selected product to the shopping cart.

  anadir(
    sku,
    unidades
  );


  // Play the product add-to-cart animation.

  volar(

    form
      .closest('[data-producto]')
      ?.querySelector<HTMLImageElement>('img')

  );


  // Display the added-to-cart notification.

  avisar(
    form.dataset.nombre ?? 'Product'
  );

});


// ============================================================
// SYNCHRONIZE SHOPPING CART BETWEEN BROWSER TABS
// ============================================================
//
// Refresh the shopping cart when another browser tab
// modifies the stored cart contents.
//
// ============================================================

window.addEventListener(

  'storage',

  (e) => e.key === CLAVE && pintar()

);


// ============================================================
// ASTRO PAGE LOAD AND STRIPE CHECKOUT RETURN
// ============================================================

document.addEventListener('astro:page-load', () => {

  const params =
    new URLSearchParams(location.search);


  // When the customer returns from a successful Stripe
  // checkout, clear the shopping cart.
  //
  // The purchased products now belong to an order.

  if (

    params.get('pagado') === '1' &&

    location.pathname.startsWith('/cuenta/pedidos/')

  ) {

    vaciar();


    // Remove the payment parameter so revisiting the order
    // page does not clear a future shopping cart.

    history.replaceState(

      history.state,

      '',

      location.pathname

    );

  }


  // Load product information when required.

  if (catalogo || leer().length) {

    cargarCatalogo().then(pintar);

  }


  // Render the shopping cart after page navigation.

  pintar();

});