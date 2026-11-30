import type { ImageMetadata } from 'astro';

// Product images — existing asset paths preserved.
import outkastImage from '../assets/botellas/5e-oloroso.jpg';
import happyImage from '../assets/botellas/5e-cream.jpg';
import atlImage from '../assets/botellas/5e-palo-cortado.jpg';
import phillyImage from '../assets/botellas/5e-pedro-ximenez.jpg';
import yankeeImage from '../assets/botellas/5e-amontillado.jpg';
import collectionImage from '../assets/botellas/pack-px.jpg';
import bravesImage from '../assets/botellas/mv-solera-fundador.jpg';
import vintageImage from '../assets/botellas/mv-cosecha.jpg';
import bravesCutout from '../assets/botellas/recortes/mv-solera-fundador.png';
import vintageCutout from '../assets/botellas/recortes/mv-cosecha.png';

/**
 * NO BRIM HAT — Product Catalog
 *
 * Custom brimless hats individually handcrafted
 * in Atlanta by the Wizard of Hahz.
 *
 * Stripe handles payment processing.
 * Numeric IDs are retained as internal cart identifiers.
 * Stripe Price IDs identify purchasable product options.
 * All displayed prices are in US dollars.
 */

// ==========================================
// STORE CONFIGURATION
// ==========================================

export const STORE_URL = 'https://nobrimhat.com';

export const FREE_SHIPPING_THRESHOLD = 100;

// Compatibility exports for existing Astro components.
export const TIENDA = STORE_URL;
export const ENVIO_GRATIS_DESDE = FREE_SHIPPING_THRESHOLD;

// ==========================================
// PRODUCT TYPES
// ==========================================

export type ProductVariation = {
  id: number;
  stripePriceId: string;
  cantidad: string;
  etiqueta: string;
  formato: string;
  precio: number;
};

export type Product = {
  slug: string;
  id: number;
  stripeProductId: string;
  nombre: string;
  corto: string;

  gama: '5 Essences' | 'Marqués de la Vega';

  estilo:
    | 'Limited Edition'
    | 'Trending on TikTok'
    | 'Classic';

  imagen: ImageMetadata;
  gallery: string[];
  recorte?: ImageMetadata;

  monograma?:
    | 'nyc'
    | 'atl'
    | 'outkast'
    | 'happy'
    | 'philly';

  gancho: string;
  resumen: string;

  cata: {
    color: string;
    aroma: string;
    boca: string;
  };

  crianza: string;

  variaciones: ProductVariation[];
};

// Compatibility types for existing components.
export type Variacion = ProductVariation;
export type Vino = Product;

// ==========================================
// PRODUCT DEFAULTS
// ==========================================

const STANDARD_SHIPPING = 'Standard Shipping';

const HANDCRAFTED =
  'Individually customized by hand in Atlanta by the Wizard of Hahz. Each hat is transformed into a signature brimless design. Please allow 2–4 weeks for preparation and fulfillment.';

// ==========================================
// PRODUCT CATALOG
// ==========================================

export const products: Product[] = [

  // ==========================================
  // O.G BRIMLESS BRAVES
  // ==========================================

  {
    slug: 'og-brimless-braves',
    id: 188,

    stripeProductId: 'prod_VizPU6SEIXBo76',

    nombre: 'O.G Brimless Braves',
    corto: 'O.G Brimless Braves',

    gama: 'Marqués de la Vega',
    estilo: 'Classic',

    imagen: bravesImage,

    gallery: [
      '/products/braves-brimless-1.jpg',
      '/products/braves-brimless-2.jpg',
      '/products/braves-brimless-3.jpg',
    ],

    recorte: bravesCutout,

    gancho:
      'Big ATL energy. All drip. Zero brim.',

    resumen:
      'Classic Atlanta Braves baseball culture meets the brimless wave. Featuring premium canvas construction, vintage pinstripe detailing, bold embroidered Braves graphics, and a structured brimless crown. Custom handmade in Atlanta by the Wizard of Hahz. No brim. No cap.',

    cata: {
      color:
        'Navy and cream with classic pinstripe detailing and bold red embroidery.',

      aroma:
        'Durable canvas fabric, structured crown, embroidered Atlanta Braves front logo, additional side panel graphics, and breathable embroidered eyelets.',

      boca:
        'Adjustable closure for a personalized fit. Brimless silhouette with a premium streetwear finish.',
    },

    crianza:
      `${HANDCRAFTED} Original Pro Standard MLB Atlanta Braves Canvas Pinstripe Hat. Original style: LAB7316804-EMN.`,

    variaciones: [
      {
        id: 321,

        stripePriceId:
          'price_1UhXR7EC5zyE604bvavXYQss',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'Shipping',

        formato: 'Limited Edition',

        precio: 88,
      },
    ],
  },

  // ==========================================
  // VINTAGE ATLANTA
  // ==========================================

  {
    slug: 'pedro-ximenez-cosecha',
    id: 180,

    stripeProductId: 'prod_VizU81oKpsYh1F',

    nombre: 'Vintage Atlanta',
    corto: 'Freaknik ATL Era',

    gama: 'Marqués de la Vega',
    estilo: 'Limited Edition',

    imagen: vintageImage,

    gallery: [
      '/products/vintage-atl-braves-brimless.jpg',
      '/products/vintage-atl-braves-brimless.WEBP',
      '/products/vintage-atl-braves-brimless-1.WEBP',
    ],

    recorte: vintageCutout,

    gancho:
      'Vintage energy. Modern streetwear. Zero brim.',

    resumen:
      'A vintage Atlanta Braves inspired brimless hat for people who appreciate original logos and classic Atlanta culture. Individually customized into a distinctive silhouette that stands apart from traditional baseball caps.',

    cata: {
      color:
        'Vintage-inspired colorway as pictured.',

      aroma:
        'Custom brimless construction with the original hat graphics preserved.',

      boca:
        'A distinctive streetwear silhouette designed for everyday styling.',
    },

    crianza: HANDCRAFTED,

    variaciones: [
      {
        id: 325,

        stripePriceId:
          'price_1UhXVbEC5zyE604bW3gVn8J2',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'Handmade',

        formato: 'Limited Edition',

        precio: 88,
      },
    ],
  },

  // ==========================================
  // YANKEE NO BRIM
  // ==========================================

  {
    slug: 'amontillado-5-essences',
    id: 189,

    stripeProductId: 'prod_VizWdumKYpdAfd',

    nombre: 'Yankee No Brim',
    corto: 'Yankee No Brim',

    gama: '5 Essences',
    estilo: 'Limited Edition',

    imagen: yankeeImage,

    gallery: [
      '/products/yankee-no-brim-1.jpg',
      '/products/yankee-no-brim-2.jpg',
      '/products/yankee-no-brim-3.jpg',
    ],

    monograma: 'nyc',

    gancho:
      'WHOA! Yankee wit no brim. Big Apple energy. No brim. No cap.',

    resumen:
      'Inspired by the viral Yankee No Brim phenomenon, this custom hat combines New York baseball culture with modern streetwear. The original brim is removed by hand to create a bold, conversation-starting silhouette.',

    cata: {
      color:
        'New York Yankees colorway as pictured.',

      aroma:
        'Original Yankees graphics with a custom brimless finish.',

      boca:
        'A statement piece for streetwear enthusiasts and fans of the viral No Brim movement.',
    },

    crianza: HANDCRAFTED,

    variaciones: [
      {
        id: 345,

        stripePriceId:
          'price_1UhXXnEC5zyE604bAJq5DGvD',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'Handmade',

        formato: 'Yankee No Brim Hat',

        precio: 88,
      },
    ],
  },

  // ==========================================
  // ATL VINE
  // ==========================================

  {
    slug: 'palo-cortado-5-essences',
    id: 191,

    stripeProductId: 'prod_VizYMwnyeeHkQL',

    nombre: 'ATL Vine',
    corto: 'ATL Vine',

    gama: '5 Essences',
    estilo: 'Limited Edition',

    imagen: atlImage,

    gallery: [
      '/products/atl-vine.jpg',
      '/products/atl-vine-1.WEBP',
      '/products/atl-vine-2.WEBP',
    ],

    monograma: 'atl',

    gancho:
      'Straight out of Atlanta. All culture. No brim.',

    resumen:
      'Celebrate Atlanta streetwear culture with a custom brimless hat handcrafted in the city. A distinctive design that combines local pride with the signature No Brim Hat silhouette.',

    cata: {
      color:
        'Atlanta-inspired colorway as pictured.',

      aroma:
        'Original hat graphics preserved with a handcrafted brimless finish.',

      boca:
        'Bold Atlanta streetwear styling designed to stand out.',
    },

    crianza: HANDCRAFTED,

    variaciones: [
      {
        id: 340,

        stripePriceId:
          'price_1UhXZrEC5zyE604bShXc8NjQ',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'NBH',

        formato: 'Limited Edition',

        precio: 88,
      },
    ],
  },

  // ==========================================
  // OUTKAST GEORGIA
  // ==========================================

  {
    slug: 'oloroso-5-essences',
    id: 193,

    stripeProductId: 'prod_VizbhCGB2md1Z6',

    nombre: 'Outkast Georgia',
    corto: 'Outkast Georgia',

    gama: '5 Essences',
    estilo: 'Limited Edition',

    imagen: outkastImage,

    gallery: [
      '/products/outkast-georgia.jpg',
      '/products/outkast-georgia-1.jpg',
    ],

    monograma: 'outkast',

    gancho:
      'The South got something to say. No brim.',

    resumen:
      'A limited edition custom brimless hat inspired by Outkast, Georgia culture, Southern hip-hop and Atlanta streetwear. A statement piece celebrating individuality and the creative energy of the South.',

    cata: {
      color:
        'Georgia-inspired colorway as pictured.',

      aroma:
        'Original Nike Georgia hat transformed into a custom brimless silhouette.',

      boca:
        'Southern-inspired streetwear with a distinctive handcrafted finish.',
    },

    crianza: HANDCRAFTED,

    variaciones: [
      {
        id: 335,

        stripePriceId:
          'price_1UhXciEC5zyE604b12ffiFGE',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'NBH',

        formato: "Won't last long",

        precio: 88,
      },
    ],
  },

  // ==========================================
  // CAMO BE HAPPY
  // ==========================================

  {
    slug: 'cream-5-essences',
    id: 192,

    stripeProductId: 'prod_VizdlWKrigGJiW',

    nombre: 'Camo Be Happy',
    corto: 'Happy Camo',

    gama: '5 Essences',
    estilo: 'Trending on TikTok',

    imagen: happyImage,

    gallery: [
      '/products/happy-1.jpg',
      '/products/happy-2.jpg',
    ],

    monograma: 'happy',

    gancho:
      'Sold Out',

    resumen:
      'A camouflage brimless hat featuring a playful smiley face design. Combining positive energy with modern streetwear, this handcrafted hat is made for people who enjoy standing out and spreading good vibes.',

    cata: {
      color:
        'Camouflage pattern with a signature smiley face graphic.',

      aroma:
        'Original camouflage hat with a custom handcrafted brimless finish.',

      boca:
        'Playful streetwear styling with a bold, recognizable look.',
    },

    crianza: HANDCRAFTED,

    variaciones: [
      {
        id: 337,

        stripePriceId:
          'price_1UhXeDEC5zyE604blkRHy7zj',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'NBH',

        formato: 'Sold Out',

        precio: 88,
      },
    ],
  },

  // ==========================================
  // EAGLES JAWN
  // ==========================================

  {
    slug: 'pedro-ximenez-5-essences',
    id: 190,

    stripeProductId: 'prod_Vizei2XLrRHssa',

    nombre: 'Eagles Jawn',
    corto: 'Eagles Jawn',

    gama: '5 Essences',
    estilo: 'Limited Edition',

    imagen: phillyImage,

    gallery: [
      '/products/philly-eagles-brimless-1.jpg',
      '/products/philly-eagles-brimless-2.jpg',
      '/products/philly-eagles-brimless-3.jpg',
    ],

    monograma: 'philly',

    gancho:
      'Philly energy. Fly Eagles Fly. No brim.',

    resumen:
      'A custom camouflage Philadelphia Eagles brimless hat that combines football culture with modern streetwear. Individually transformed by hand into a distinctive No Brim Hat design for fans who want something different.',

    cata: {
      color:
        'Camouflage with Philadelphia Eagles graphics.',

      aroma:
        'Original Philadelphia Eagles hat with a handcrafted brimless finish.',

      boca:
        'Bold Philadelphia-inspired styling with a distinctive streetwear silhouette.',
    },

    crianza: HANDCRAFTED,

    variaciones: [
      {
        id: 343,

        stripePriceId:
          'price_1UhXfIEC5zyE604bb0D9avhx',

        cantidad: STANDARD_SHIPPING,

        etiqueta: 'Handmade',

        formato: 'Philadelphia Eagles Brimless Hat',

        precio: 88,
      },
    ],
  },
];

// ==========================================
// FOUR HAT COLLECTION
// ==========================================

export const collection = {

  slug: 'pack-5-essences',

  id: 328,

  stripeProductId:
    'prod_VizgkvVVKOGsrV',

  stripePriceId:
    'price_1UhXgnEC5zyE604bSA8zCKOc',

  nombre: '4 Pack Collection',

  gama: '5 Essences' as const,

  imagen: collectionImage,

  gallery: [
    '/products/collection-1.jpg',
  ],

  precio: 333,

  gancho:
    'Four signature No Brim Hats in one exclusive gift box.',

  resumen:
    'Upgrade your streetwear collection with four signature No Brim Hats. Each hat is individually handcrafted in Atlanta by the Wizard of Hahz. The perfect gift for anyone who appreciates original streetwear and distinctive accessories.',

  incluye: [
    'Yankee No Brim',
    'ATL Vine',
    'Outkast Georgia',
    'Camo Be Happy',
  ],

};

// ==========================================
// PRODUCT COLLECTIONS
// ==========================================

export const signatureCollection = products.filter(
  (product) => product.gama === '5 Essences'
);

export const premiumCollection = products.filter(
  (product) => product.gama === 'Marqués de la Vega'
);

// ==========================================
// PRODUCT LOOKUP BY SLUG
// ==========================================

export function getProductBySlug(
  slug: string
): Product | undefined {

  return products.find(
    (product) => product.slug === slug
  );

}

// ==========================================
// PRODUCT LOOKUP BY ID
// ==========================================

export function getProductById(
  id: number
): Product | undefined {

  return products.find(
    (product) => product.id === id
  );

}

// ==========================================
// STRIPE PRICE LOOKUP
// ==========================================

export function getStripePriceId(
  itemId: number
): string | undefined {

  // Check whether the customer selected
  // the four-hat collection.

  if (itemId === collection.id) {
    return collection.stripePriceId;
  }

  // Find the Stripe Price ID associated
  // with the selected internal product SKU.

  for (const product of products) {

    const variation = product.variaciones.find(
      (item) => item.id === itemId
    );

    if (variation) {
      return variation.stripePriceId;
    }

  }

  return undefined;

}

// ==========================================
// USD PRICE FORMATTING
// ==========================================

export function formatUSD(
  amount: number
): string {

  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

}

// ==========================================
// LEGACY COMPATIBILITY EXPORTS
//
// IMPORTANT:
// DO NOT DELETE THESE EXPORTS.
//
// Existing Astro pages, components,
// shopping cart, catalog, and checkout
// functionality depend on these names.
// ==========================================

// Original product catalog export.
export const vinos = products;

// Original collection export.
// Required by personalizados.astro and other pages.
export const pack = collection;

// Original signature collection export.
export const cincoEssences = signatureCollection;

// Original premium collection export.
export const marquesDeLaVega = premiumCollection;

// Original product lookup function.
export const porSlug = getProductBySlug;

// Original currency formatter.
// Now displays US dollars instead of euros.
export const euros = formatUSD;