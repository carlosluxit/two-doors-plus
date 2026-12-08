// Product catalog — types match price_entries.product_type in Supabase

export const WINDOW_TYPES = {
  single_hung: { name: 'Single Hung', lucideIcon: 'ArrowUpFromLine', category: 'window' },
  horizontal_roller_xo: { name: 'Horizontal Roller XO', lucideIcon: 'ArrowLeftRight', category: 'window' },
  horizontal_roller_xox: { name: 'Horizontal Roller XOX', lucideIcon: 'Columns3', category: 'window' },
  half_moon: { name: 'Half Moon', lucideIcon: 'Hexagon', category: 'window' },
  circle: { name: 'Circle', lucideIcon: 'Circle', category: 'window' },
  special_shape: { name: 'Special Shape', lucideIcon: 'Shapes', category: 'window' },
};

export const GLASS_TYPES = {
  clear: 'Clear',
  tint: 'Tint',
  lowe_366: 'Lowe-366',
  frosted: 'Frosted',
};

export const DOOR_TYPES = {
  single_door: { name: 'Single Door', lucideIcon: 'DoorOpen', category: 'door' },
  bermuda_door: { name: 'Bermuda Door', lucideIcon: 'PanelTop', category: 'door' },
  double_door: { name: 'Double Door', lucideIcon: 'PanelLeftClose', category: 'door' },
  picture_window: { name: 'Picture Window', lucideIcon: 'Frame', category: 'door' },
  side_light: { name: 'Side Light', lucideIcon: 'PanelRight', category: 'door' },
};

export const SLIDING_DOOR_TYPES = {
  sgd_2_panel: { name: '2-Panel SGD', lucideIcon: 'PanelLeftOpen', category: 'sliding_door' },
  sgd_3_panel: { name: '3-Panel XOX', lucideIcon: 'Columns3', category: 'sliding_door' },
  sgd_4_panel: { name: '4-Panel XOOX', lucideIcon: 'LayoutGrid', category: 'sliding_door' },
};

export const DOOR_VARIANTS = {
  traditional: 'Traditional',
  design: 'Design',
  wg_traditional: 'Wood Grain Traditional',
  wg_design: 'Wood Grain Design',
};

export const MARKUP_RATE = 0.30;

// Map a door variant key to the correct price column
export function getVariantPrice(entry, variant) {
  const map = {
    traditional: entry.price_traditional,
    design: entry.price_design,
    wg_traditional: entry.price_wg_traditional,
    wg_design: entry.price_wg_design,
  };
  return map[variant] ?? null;
}

const GEOMETRIC_TYPES = ['half_moon', 'special_shape', 'circle'];
export const QUICK_WINDOW_TYPES = ['single_hung', 'horizontal_roller_xo', 'horizontal_roller_xox'];
export const QUICK_DOOR_TYPES = ['single_door', 'double_door'];
export const SGD_TYPES = ['sgd_2_panel', 'sgd_3_panel', 'sgd_4_panel'];

const entryPrice = (e) => e.base_price ?? e.price_traditional ?? Infinity;
const isRange = (e) => e.width_min < e.width_max;

/**
 * Find the price entry for an opening.
 * `productTypes` may be one type or a list (the smallest product of any listed
 * type that fits is used, cheapest on a tie).
 * - Shapes: half moon / special shape price on width + height, circle on diameter.
 * - Exact-size products (windows, sliding doors): the opening is rounded up to
 *   the next standard size.
 * - Range products (doors): width must fall inside the range; height is rounded
 *   up to the next height tier (e.g. 81–96" doors use the 96" price).
 */
export function findPriceEntry(entries, productTypes, widthInches, heightInches) {
  const types = Array.isArray(productTypes) ? productTypes : [productTypes];
  const first = types[0];

  if (first === 'half_moon' || first === 'special_shape') {
    const dim = widthInches + heightInches;
    return entries.find((e) => e.product_type === 'geometric' && dim >= e.width_min && dim <= e.width_max) ?? null;
  }
  if (first === 'circle') {
    return entries.find((e) => e.product_type === 'geometric' && widthInches >= e.width_min && widthInches <= e.width_max) ?? null;
  }
  if (!(widthInches > 0 && heightInches > 0)) return null;

  const fits = entries.filter(
    (e) =>
      types.includes(e.product_type) &&
      widthInches <= e.width_max &&
      heightInches <= e.height_max &&
      (!isRange(e) || widthInches >= e.width_min)
  );
  const area = (e) => e.width_max * e.height_max;
  return fits.sort((a, b) => area(a) - area(b) || entryPrice(a) - entryPrice(b))[0] ?? null;
}

// Quick & Easy: smallest standard window (any style) that fits the opening, cheapest on a tie.
export function findQuickWindowEntry(entries, widthInches, heightInches) {
  return findPriceEntry(entries, QUICK_WINDOW_TYPES, widthInches, heightInches);
}

/**
 * Product cards for the Detailed Selection list (order = display order).
 * `types`   — price-table product types this card can resolve to (picked by size)
 * `shapes`  — customer picks the shape per unit
 * `doorKinds` + `styles` — customer picks single/double and the design per unit
 */
export const PRODUCT_CARDS = [
  { key: 'single_hung', category: 'window', img: 'single-hung', types: ['single_hung'] },
  { key: 'impact_slider', category: 'window', img: 'horizontal-slider', types: ['horizontal_roller_xo'] },
  { key: 'three_panel_slider', category: 'window', img: 'three-panel-slider', types: ['horizontal_roller_xox'], configs: ['1/3-1/3-1/3', '1/4-1/2-1/4'] },
  { key: 'casement', category: 'window', img: 'casement', types: ['casement'] },
  { key: 'fixed', category: 'window', img: 'fixed', types: ['fixed_window'] },
  { key: 'architectural', category: 'window', img: 'fixed-architectural', shapes: ['half_moon', 'circle', 'special_shape'] },
  { key: 'sliding_glass_door', category: 'sliding_door', img: 'sliding-door', types: SGD_TYPES },
  { key: 'single_french_door', category: 'door', img: 'single-door', types: ['single_door'], doorStyle: 'traditional' },
  { key: 'double_french_door', category: 'door', img: 'double-door', types: ['double_door'], doorStyle: 'traditional' },
  { key: 'door_designs', category: 'door', img: 'double-door', doorKinds: ['single_door', 'double_door'], styles: ['design', 'wg_traditional', 'wg_design'] },
];

export const PRODUCT_CARD_BY_KEY = Object.fromEntries(PRODUCT_CARDS.map((c) => [c.key, c]));

const CATEGORIES_BY_PROJECT = {
  windows: ['window'],
  doors: ['door'],
  sliding_doors: ['sliding_door'],
  both: ['window', 'door', 'sliding_door'],
};

export function categoriesForProject(projectType) {
  return CATEGORIES_BY_PROJECT[projectType] ?? CATEGORIES_BY_PROJECT.both;
}

export function cardsForProject(projectType) {
  const cats = categoriesForProject(projectType);
  return PRODUCT_CARDS.filter((c) => cats.includes(c.category));
}

export function productImage(img, frameColor) {
  return `/products/${frameColor === 'bronze' ? 'bronze' : 'white'}/${img}.jpg`;
}

let nextItemId = 1;
export const newItemId = () => `${Date.now()}-${nextItemId++}`;

export function newDetailedItem(card) {
  return {
    id: newItemId(),
    itemCategory: card.category,
    productKey: card.key,
    subType: card.types?.[0] ?? card.shapes?.[0] ?? card.doorKinds?.[0],
    width: 0,
    height: 0,
    quantity: 1,
    label: '',
    photo: null,
    doorStyle: card.doorStyle ?? card.styles?.[0] ?? null,
    glassType: card.category === 'window' ? 'clear' : null,
    config: card.configs?.[0] ?? null,
  };
}

// Which price-table product types an item may resolve to.
export function itemTypes(item, quick) {
  if (quick) {
    if (item.itemCategory === 'window') return QUICK_WINDOW_TYPES;
    if (item.itemCategory === 'door') return QUICK_DOOR_TYPES;
    return SGD_TYPES;
  }
  return PRODUCT_CARD_BY_KEY[item.productKey]?.types ?? [item.subType];
}

/**
 * What sizes a set of product types accepts, for validation messages.
 * → { kind: 'sum' | 'diameter', max }
 * → { kind: 'range', ranges: [[min, max], …], maxHeight }
 * → { kind: 'max', sizes: [[w, h], …] }   largest standard sizes
 */
export function describeAccepted(entries, types) {
  if (GEOMETRIC_TYPES.includes(types[0])) {
    const geo = entries.filter((e) => e.product_type === 'geometric');
    if (!geo.length) return null;
    return { kind: types[0] === 'circle' ? 'diameter' : 'sum', max: Math.max(...geo.map((e) => e.width_max)) };
  }
  const list = entries.filter((e) => types.includes(e.product_type));
  if (!list.length) return null;

  if (list.some(isRange)) {
    const ranges = types
      .map((t) => list.filter((e) => e.product_type === t))
      .filter((l) => l.length)
      .map((l) => [Math.min(...l.map((e) => e.width_min)), Math.max(...l.map((e) => e.width_max))]);
    return { kind: 'range', ranges, maxHeight: Math.max(...list.map((e) => e.height_max)) };
  }

  const seen = new Set();
  const sizes = list
    .filter((e) => !list.some((o) => o !== e && o.width_max >= e.width_max && o.height_max >= e.height_max && (o.width_max > e.width_max || o.height_max > e.height_max)))
    .map((e) => [e.width_max, e.height_max])
    .filter(([w, h]) => !seen.has(`${w}x${h}`) && seen.add(`${w}x${h}`))
    .sort((a, b) => a[0] - b[0]);
  return { kind: 'max', sizes };
}

/**
 * Resolve an item against the price table.
 * status: 'incomplete' (no size yet) | 'unsupported' (size outside what we sell)
 *       | 'unpriced' (no price on file — our team quotes it) | 'ok'
 */
export function resolveItem(entries, item, quick) {
  const types = itemTypes(item, quick);
  const geometric = GEOMETRIC_TYPES.includes(types[0]);
  const complete = item.width > 0 && (types[0] === 'circle' || item.height > 0);
  if (!complete) return { status: 'incomplete', productType: types[0] };

  const hasTable = entries.some((e) => (geometric ? e.product_type === 'geometric' : types.includes(e.product_type)));
  if (!hasTable) return { status: 'unpriced', productType: types[0] };

  const entry = findPriceEntry(entries, types, item.width, item.height);
  if (!entry) return { status: 'unsupported', productType: types[0], accepted: describeAccepted(entries, types) };

  const productType = geometric ? types[0] : entry.product_type;
  const calc = calcLineItem(entry, item.doorStyle || 'traditional', item.quantity || 1);
  if (!calc) return { status: 'unpriced', productType };
  return { status: 'ok', entry, calc, productType };
}

/**
 * Calculate a single line item price.
 * Returns null if no matching entry found or price not set.
 */
export function calcLineItem(entry, variant, quantity) {
  if (!entry) return null;

  const basePrice = entry.base_price != null
    ? entry.base_price
    : getVariantPrice(entry, variant);

  if (basePrice == null) return null;

  const installFee = entry.install_fee ?? 0;
  const unitSubtotal = basePrice + installFee;
  const unitMarkup = basePrice * MARKUP_RATE;
  const unitTotal = basePrice + unitMarkup + installFee;
  const lineTotal = unitTotal * quantity;

  // Customer-facing prices (markup on product only, install at cost)
  const displayPrice = Math.round(basePrice * (1 + MARKUP_RATE) * 100) / 100;
  const displayInstall = installFee;

  return {
    basePrice,
    installFee,
    unitSubtotal,
    unitMarkup: Math.round(unitMarkup * 100) / 100,
    unitTotal: Math.round(unitTotal * 100) / 100,
    lineTotal: Math.round(lineTotal * 100) / 100,
    displayPrice,
    displayInstall,
  };
}

// Product photo (public/products/<frame color>/<img>.jpg) for a resolved product type
const TYPE_IMAGES = {
  single_hung: 'single-hung',
  horizontal_roller_xo: 'horizontal-slider',
  horizontal_roller_xox: 'three-panel-slider',
  casement: 'casement',
  fixed_window: 'fixed',
  half_moon: 'fixed-architectural',
  circle: 'fixed-architectural',
  special_shape: 'fixed-architectural',
  single_door: 'single-door',
  double_door: 'double-door',
  sgd_2_panel: 'sliding-door',
  sgd_3_panel: 'sliding-door',
  sgd_4_panel: 'sliding-door',
};

export function typeImage(productType, frameColor) {
  const img = TYPE_IMAGES[productType];
  return img ? productImage(img, frameColor) : null;
}

export function formatMoney(amount) {
  return `$${(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
