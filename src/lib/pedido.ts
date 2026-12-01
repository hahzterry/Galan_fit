// ============================================================
// NO BRIM HAT — ORDER CALCULATION AND PRICING
// ============================================================
//
// Pure order calculation logic without database or Astro
// dependencies, allowing tests to run using `node --test`.
//
// The server ALWAYS recalculates order totals using prices
// stored in the database.
//
// The customer's shopping cart only provides product SKUs
// and requested quantities.
//
// All monetary values are stored in USD cents.
//
// ============================================================


// ============================================================
// SHIPPING AND ORDER SETTINGS
// ============================================================

// Free shipping on orders of $100 or more.

export const ENVIO_GRATIS_DESDE_CENT = 100_00;

// Standard shipping fee: $7.00 for orders below $100.

export const ENVIO_CENT = 7_00;

// Maximum quantity allowed per product SKU.

export const MAX_UNIDADES = 99;


// ============================================================
// ORDER REQUEST TYPES
// ============================================================

export type Solicitud = {
  sku: number;
  unidades: number;
};


// ============================================================
// PRODUCT AND INVENTORY TYPES
// ============================================================

export type ProductoVenta = {
  sku: number;
  nombre: string;
  formato: string;
  precio_cent: number;
  stock: number | null;
  activo: boolean;
};


// ============================================================
// CALCULATED ORDER LINE ITEMS
// ============================================================

export type LineaCalculada = {
  sku: number;
  nombre: string;
  formato: string;
  unidades: number;
  precio_cent: number;
  importe_cent: number;
};


// ============================================================
// ORDER TOTALS
// ============================================================

export type Calculo = {
  lineas: LineaCalculada[];
  subtotal_cent: number;
  envio_cent: number;
  total_cent: number;
};


// ============================================================
// ORDER ERROR HANDLING
// ============================================================

export class ErrorPedido extends Error {}


// ============================================================
// CALCULATE SHIPPING COST
// ============================================================
//
// Orders of $100 or more qualify for free shipping.
// Orders below $100 are charged $7.00.
//
// ============================================================

export function costeEnvio(
  subtotal_cent: number
): number {

  return subtotal_cent >= ENVIO_GRATIS_DESDE_CENT
    ? 0
    : ENVIO_CENT;

}


// ============================================================
// CALCULATE CUSTOMER ORDER
// ============================================================

export function calcularPedido(
  solicitud: unknown,
  productos: Map<number, ProductoVenta>
): Calculo {

  // Verify that the shopping cart contains products.

  if (!Array.isArray(solicitud) || solicitud.length === 0) {

    throw new ErrorPedido(
      'Your shopping cart is empty.'
    );

  }

  // Prevent excessively large shopping cart requests.

  if (solicitud.length > 50) {

    throw new ErrorPedido(
      'Your shopping cart contains too many line items.'
    );

  }

  // Combine duplicate line items with the same product SKU.

  const unidadesPorSku = new Map<number, number>();

  for (const item of solicitud) {

    const sku = Number(
      (item as Solicitud)?.sku
    );

    const unidades = Number(
      (item as Solicitud)?.unidades
    );

    // Validate the product SKU and requested quantity.

    if (
      !Number.isInteger(sku) ||
      !Number.isInteger(unidades) ||
      unidades < 1
    ) {

      throw new ErrorPedido(
        'One of the items in your shopping cart is invalid.'
      );

    }

    unidadesPorSku.set(
      sku,
      (unidadesPorSku.get(sku) ?? 0) + unidades
    );

  }

  // Prepare the validated order line items.

  const lineas: LineaCalculada[] = [];

  for (const [sku, unidades] of unidadesPorSku) {

    const p = productos.get(sku);

    // Verify that the product exists and is available.

    if (!p || !p.activo) {

      throw new ErrorPedido(
        'One of the products in your shopping cart is no longer available for purchase.'
      );

    }

    // Enforce the maximum quantity per product.

    if (unidades > MAX_UNIDADES) {

      throw new ErrorPedido(
        `You can purchase a maximum of ${MAX_UNIDADES} units of ${p.nombre}.`
      );

    }

    // Verify available inventory.
    // A null stock value means inventory is not tracked.

    if (p.stock !== null && unidades > p.stock) {

      throw new ErrorPedido(

        p.stock === 0

          ? `${p.nombre} (${p.formato}) is currently sold out.`

          : `Only ${p.stock} remaining of ${p.nombre} (${p.formato}).`

      );

    }

    // Calculate the line item total using the trusted
    // product price stored in the database.

    lineas.push({

      ...p,

      unidades,

      importe_cent: p.precio_cent * unidades,

    });

  }

  // Calculate the order subtotal.

  const subtotal_cent = lineas.reduce(

    (s, l) => s + l.importe_cent,

    0

  );

  // Calculate the applicable shipping fee.

  const envio_cent = costeEnvio(subtotal_cent);

  // Return the final order calculation.

  return {

    lineas,

    subtotal_cent,

    envio_cent,

    total_cent: subtotal_cent + envio_cent,

  };

}


// ============================================================
// USD CURRENCY FORMATTING
// ============================================================
//
// Converts integer cents into formatted US dollar amounts.
//
// Examples:
//
// 8800  = $88.00
// 33300 = $333.00
// 700   = $7.00
//
// The original function name "euros" is preserved for
// compatibility with existing application imports.
//
// ============================================================

export function euros(cent: number): string {

  return (cent / 100).toLocaleString('en-US', {

    style: 'currency',

    currency: 'USD',

    minimumFractionDigits: 2,

    maximumFractionDigits: 2,

  });

}


// English currency formatter alias for future development.

export const formatUSD = euros;