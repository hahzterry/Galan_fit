import type { ImageMetadata } from 'astro';

import oloroso from '../assets/botellas/5e-oloroso.jpg';
import cream from '../assets/botellas/5e-cream.jpg';
import paloCortado from '../assets/botellas/5e-palo-cortado.jpg';
import pedroXimenez from '../assets/botellas/5e-pedro-ximenez.jpg';
import amontillado from '../assets/botellas/5e-amontillado.jpg';
import packImg from '../assets/botellas/pack-px.jpg';
import soleraFundador from '../assets/botellas/mv-solera-fundador.jpg';
import cosecha from '../assets/botellas/mv-cosecha.jpg';
import soleraFundadorRecorte from '../assets/botellas/recortes/mv-solera-fundador.png';
import cosechaRecorte from '../assets/botellas/recortes/mv-cosecha.png';

/**
 * Product data originally extracted from the WooCommerce
 * store at nobrimhat.com in August 2026.
 *
 * Variation IDs are used as store SKUs and correspond
 * to records in the products database table.
 *
 * Administrators can update pricing and inventory.
 * Prices defined here are initial default values.
 */

/** Legacy website used for existing legal documents. */
export const TIENDA = 'https://nobrimhat.com';

export const ENVIO_GRATIS_DESDE = 100;

export type Variacion = {
  /** WooCommerce variation ID */
  id: number;

  /** Exact quantity attribute expected by WooCommerce */
  cantidad: string;

  etiqueta: string;
  formato: string;
  precio: number;
};

export type Vino = {
  slug: string;

  /** WooCommerce product ID */
  id: number;

  nombre: string;

  /** Short name for product grids and navigation */
  corto: string;

  gama: '5 Essences' | 'Marqués de la Vega';

  estilo: 'Dry Wine' | 'Sweet Wine' | 'Natural Sweet Wine';

  imagen: ImageMetadata;

  /** Product image with transparent background */
  recorte?: ImageMetadata;

  /** Product monogram and associated color */
  monograma?: 'am' | 'pc' | 'ol' | 'cr' | 'px';

  /** Short promotional tagline */
  gancho: string;

  resumen: string;

  cata: {
    color: string;
    aroma: string;
    boca: string;
  };

  crianza: string;

  variaciones: Variacion[];
};

// Preserve original WooCommerce attribute values.
const CAJA_6 = 'Caja 6 Botellas';
const BOTELLA = 'Una botella';

export const vinos: Vino[] = [
  {
    slug: 'og-brimless-braves',
    id: 188,
    nombre: 'O.G Brimless Braves',
    corto: 'O.G Brimless Braves',
    gama: 'Marqués de la Vega',
    estilo: 'Natural Sweet Wine',
    imagen: soleraFundador,
    recorte: soleraFundadorRecorte,

    gancho: 'Big ATL energy. All drip. Zero brim.',

    resumen:
      'Classic Atlanta Braves baseball culture meets the brimless wave. Featuring premium canvas construction, vintage pinstripe detailing, bold embroidered Braves graphics, and a structured brimless crown. Custom handmade in ATL by the Wizard of Hahz. No brim. No cap.',

    cata: {
      color:
        'Navy and cream with classic pinstripe detailing and bold red embroidery.',

      aroma:
        'Durable canvas fabric, structured crown, embroidered Atlanta Braves front logo, additional side panel graphics, and breathable embroidered eyelets.',

      boca:
        'Adjustable closure for a personalized fit. Brimless silhouette with a premium streetwear finish.',
    },

    crianza:
      'Individually customized by hand in ATL by the Wizard of Hahz. Original Pro Standard MLB Atlanta Braves Canvas Pinstripe Hat, transformed into a custom brimless design. Original style: LAB7316804-EMN.',

    variaciones: [
      {
        id: 321,
        cantidad: BOTELLA,
        etiqueta: 'Shipping',
        formato: 'Custom Brimless Braves Hat · Handmade in ATL by the Wizard of Hahz',
        precio: 88,
      },
      {
        id: 322,
        cantidad: CAJA_6,
        etiqueta: 'Shipped by Wizard of Hahz',
        formato: 'Picture · Video · Only in ATL',
        precio: 111,
      },
    ],
  },

  {
    slug: 'pedro-ximenez-cosecha',
    id: 180,
    nombre: 'Pedro Ximénez Marqués de la Vega · Vintage',
    corto: 'Vintage',
    gama: 'Marqués de la Vega',
    estilo: 'Natural Sweet Wine',
    imagen: cosecha,
    recorte: cosechaRecorte,

    gancho: 'This year’s Pedro Ximénez. Unaged and straight from the drying beds.',

    resumen:
      'Selected 100% Pedro Ximénez grapes are sun-dried for 8 to 16 days and crushed once they reach their optimal condition. After extraction, the grape must is fortified to 15% alcohol, stabilized, and stored in stainless steel tanks, where it develops its distinctive characteristics.',

    cata: {
      color:
        'Clear and bright, with an amber color and a dense appearance.',

      aroma:
        'Distinctive aromatic notes of sun-dried Pedro Ximénez grapes.',

      boca:
        'Sweet, smooth, and velvety on the palate.',
    },

    crianza:
      'Ripe white Pedro Ximénez grapes are sun-dried until their sugar concentration reaches approximately 25–26 degrees Baumé. Stabilized in stainless steel tanks.',

    variaciones: [
      {
        id: 325,
        cantidad: BOTELLA,
        etiqueta: 'Single Bottle',
        formato: '75 cl Bottle',
        precio: 11,
      },
      {
        id: 327,
        cantidad: CAJA_6,
        etiqueta: 'Case of 6',
        formato: '6 Bottles · 75 cl Each',
        precio: 66,
      },
    ],
  },

  {
    slug: 'amontillado-5-essences',
    id: 189,
    nombre: 'Amontillado 5 Essences',
    corto: 'Amontillado',
    gama: '5 Essences',
    estilo: 'Dry Wine',
    imagen: amontillado,
    monograma: 'am',

    gancho:
      'Five years under a veil of flor yeast, followed by three more years exposed to air.',

    resumen:
      'Aged in American oak barrels using the traditional criaderas and soleras system. This wine begins as a Fino and undergoes at least five years of biological aging beneath a veil of flor yeast. Once the flor disappears, oxidative aging continues for at least another three years.',

    cata: {
      color:
        'Amber to antique gold.',

      aroma:
        'Complex aromas reminiscent of nuts, especially hazelnuts, with woody notes and a sharp fragrance.',

      boca:
        'Dry with a subtle hint of sweetness, elegant, saline, and persistent on the palate.',
    },

    crianza:
      'At least five years of biological aging beneath flor yeast, followed by a minimum of three years of oxidative aging.',

    variaciones: [
      {
        id: 345,
        cantidad: BOTELLA,
        etiqueta: 'Single Bottle',
        formato: '50 cl Bottle',
        precio: 11.5,
      },
      {
        id: 346,
        cantidad: CAJA_6,
        etiqueta: 'Case of 6',
        formato: '6 Bottles · 50 cl Each',
        precio: 69,
      },
    ],
  },

  {
    slug: 'palo-cortado-5-essences',
    id: 191,
    nombre: 'Palo Cortado 5 Essences',
    corto: 'Palo Cortado',
    gama: '5 Essences',
    estilo: 'Dry Wine',
    imagen: paloCortado,
    monograma: 'pc',

    gancho:
      'Born as a Fino, transformed into something exceptionally rare.',

    resumen:
      'Originally intended to mature as a Fino, the wine transitions directly into oxidative aging when the flor yeast fails to develop properly. The result is an exceptionally distinctive wine and one of the treasures of our fortified wine collection.',

    cata: {
      color:
        'Amber to mahogany.',

      aroma:
        'Distinctive aromas with notes reminiscent of Amontillado.',

      boca:
        'Characteristics similar to Oloroso on the palate.',
    },

    crianza:
      'Traditional criaderas and soleras aging in American oak barrels through oxidative maturation.',

    variaciones: [
      {
        id: 340,
        cantidad: BOTELLA,
        etiqueta: 'Single Bottle',
        formato: '50 cl Bottle',
        precio: 16.8,
      },
      {
        id: 341,
        cantidad: CAJA_6,
        etiqueta: 'Case of 6',
        formato: '6 Bottles · 50 cl Each',
        precio: 100.8,
      },
    ],
  },

  {
    slug: 'oloroso-5-essences',
    id: 193,
    nombre: 'Oloroso 5 Essences',
    corto: 'Braves Vine',
    gama: '5 Essences',
    estilo: 'Dry Wine',
    imagen: oloroso,
    monograma: 'ol',

    gancho:
      'Yesterday is dead.',

    resumen:
      'Made from an unaged white wine matured using the traditional criaderas and soleras system in American oak barrels. The solera is more than 12 years old.',

    cata: {
      color:
        'Clear and bright, with a rich mahogany color.',

      aroma:
        'Highly aromatic and intense, with complex notes of oak and nuts developed through extended aging.',

      boca:
        'Well-structured, warm without being overpowering, flavorful, and powerful.',
    },

    crianza:
      'Traditional criaderas and soleras aging in American oak barrels. Solera aged for over 12 years.',

    variaciones: [
      {
        id: 335,
        cantidad: BOTELLA,
        etiqueta: 'Single Bottle',
        formato: '50 cl Bottle',
        precio: 11.3,
      },
      {
        id: 336,
        cantidad: CAJA_6,
        etiqueta: 'Case of 6',
        formato: '6 Bottles · 50 cl Each',
        precio: 67.8,
      },
    ],
  },

  {
    slug: 'cream-5-essences',
    id: 192,
    nombre: 'Cream 5 Essences',
    corto: 'Cream',
    gama: '5 Essences',
    estilo: 'Sweet Wine',
    imagen: cream,
    monograma: 'cr',

    gancho:
      'A distinctive blend of our Oloroso and Pedro Ximénez.',

    resumen:
      'Cream is a sweet fortified wine created by blending oxidatively aged fortified wines, primarily Oloroso, with a significant proportion of natural sweet wine. The combination of our Oloroso and Pedro Ximénez creates its distinctive sensory characteristics.',

    cata: {
      color:
        'Mahogany with golden amber highlights. Clear and bright.',

      aroma:
        'Deep, sharp aromas characteristic of oxidative aging, with elegant, silky notes of nuts.',

      boca:
        'Sweet with a slightly bitter finish.',
    },

    crianza:
      'A blend of oxidatively aged Oloroso and natural sweet Pedro Ximénez wine.',

    variaciones: [
      {
        id: 337,
        cantidad: BOTELLA,
        etiqueta: 'Single Bottle',
        formato: '50 cl Bottle',
        precio: 11.3,
      },
      {
        id: 338,
        cantidad: CAJA_6,
        etiqueta: 'Case of 6',
        formato: '6 Bottles · 50 cl Each',
        precio: 67.8,
      },
    ],
  },

  {
    slug: 'pedro-ximenez-5-essences',
    id: 190,
    nombre: 'Pedro Ximénez 5 Essences',
    corto: 'Pedro Ximénez',
    gama: '5 Essences',
    estilo: 'Natural Sweet Wine',
    imagen: pedroXimenez,
    monograma: 'px',

    gancho:
      'Rested in vintage Oloroso barrels. Rich with unmistakable raisin flavors.',

    resumen:
      'Selected 100% Pedro Ximénez grapes are sun-dried for 8 to 16 days and crushed once they reach their optimal condition. This special selection is rested in old Oloroso barrels, providing distinctive aromas that enhance and complement the character of the Pedro Ximénez.',

    cata: {
      color:
        'Intense dark mahogany.',

      aroma:
        'Distinctive aromas of richly sun-dried grapes.',

      boca:
        'Sweet without being overpowering. Dense, balanced, and smooth, with pronounced raisin flavors.',
    },

    crianza:
      'Traditional criaderas and soleras aging in American oak barrels, with selected wine rested in old Oloroso barrels.',

    variaciones: [
      {
        id: 343,
        cantidad: BOTELLA,
        etiqueta: 'Single Bottle',
        formato: '50 cl Bottle',
        precio: 12.1,
      },
      {
        id: 344,
        cantidad: CAJA_6,
        etiqueta: 'Case of 6',
        formato: '6 Bottles · 50 cl Each',
        precio: 72.6,
      },
    ],
  },
];

/**
 * The bundle is a standalone product.
 * It has no variations and is purchased as a complete set.
 */

export const pack = {
  slug: 'pack-5-essences',
  id: 328,
  nombre: '5 Essences Collection',
  gama: '5 Essences' as const,
  imagen: packImg,
  precio: 63,

  gancho:
    'Five signature wines presented together in one horizontal gift box.',

  resumen:
    'An essential addition to your wine collection. The complete 5 Essences series is presented in a horizontal gift box that displays all five bottles when opened. Discover the variety of fortified wines from the Montilla-Moriles Protected Designation of Origin.',

  incluye: [
    'Oloroso',
    'Cream',
    'Palo Cortado',
    'Pedro Ximénez',
    'Amontillado',
  ],
};

/** Filter products by collection. */

export const cincoEssences = vinos.filter(
  (v) => v.gama === '5 Essences'
);

export const marquesDeLaVega = vinos.filter(
  (v) => v.gama === 'Marqués de la Vega'
);

/** Find a product by its URL slug. */

export function porSlug(slug: string): Vino | undefined {
  return vinos.find((v) => v.slug === slug);
}

/**
 * Format prices in US dollars.
 * The original function name is preserved
 * for compatibility with existing imports.
 */

export function euros(n: number): string {
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}