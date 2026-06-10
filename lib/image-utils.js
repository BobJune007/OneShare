/**
 * @typedef {Object} PageImage
 * @property {string} url
 * @property {number} width
 * @property {number} height
 * @property {string} type
 * @property {string} [source]
 */

/**
 * @typedef {Object} ImageFilter
 * @property {number} minWidth
 * @property {number} minHeight
 * @property {number} maxWidth
 * @property {number} maxHeight
 * @property {number} minPixels
 * @property {string} type
 * @property {boolean} hideSmall
 * @property {string} sort
 * @property {string} aspectRatio
 */

export const DEFAULT_IMAGE_FILTER = {
  minWidth: 0,
  minHeight: 0,
  maxWidth: 0,
  maxHeight: 0,
  minPixels: 0,
  type: "all",
  hideSmall: true,
  sort: "area-desc",
  aspectRatio: "all",
};

/** @type {Record<string, string>} */
export const ASPECT_RATIO_LABELS = {
  all: "全部比例",
  landscape: "横图",
  portrait: "竖图",
  square: "方形",
};

/**
 * @param {string} url
 * @returns {string}
 */
export function normalizeImageUrl(url) {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    return parsed.href;
  } catch {
    return url;
  }
}

/**
 * @param {PageImage[]} images
 * @returns {PageImage[]}
 */
export function dedupeImages(images) {
  const map = new Map();
  for (const img of images) {
    const key = normalizeImageUrl(img.url);
    const existing = map.get(key);
    if (!existing || img.width * img.height > existing.width * existing.height) {
      map.set(key, { ...img, url: key });
    }
  }
  return Array.from(map.values());
}

/**
 * @param {PageImage} img
 * @returns {"landscape"|"portrait"|"square"|"unknown"}
 */
export function getAspectCategory(img) {
  const w = img.width || 0;
  const h = img.height || 0;
  if (!w || !h) return "unknown";
  const ratio = w / h;
  if (ratio >= 1.15) return "landscape";
  if (ratio <= 0.87) return "portrait";
  return "square";
}

/**
 * @param {PageImage} img
 * @returns {string}
 */
export function formatAspectRatio(img) {
  const category = getAspectCategory(img);
  if (category === "unknown") return "比例未知";
  const w = img.width || 0;
  const h = img.height || 0;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const g = gcd(w, h) || 1;
  return `${ASPECT_RATIO_LABELS[category]} · ${w / g}:${h / g}`;
}

/**
 * @param {PageImage} img
 * @param {string} aspectRatio
 * @returns {boolean}
 */
export function matchesAspectRatio(img, aspectRatio) {
  if (!aspectRatio || aspectRatio === "all") return true;
  const category = getAspectCategory(img);
  if (category === "unknown") return false;
  return category === aspectRatio;
}

/**
 * @param {PageImage} img
 * @param {ImageFilter} filter
 * @returns {boolean}
 */
export function matchesFilter(img, filter) {
  const w = img.width || 0;
  const h = img.height || 0;
  const area = w * h;

  if (filter.hideSmall && w > 0 && h > 0 && (w < 80 || h < 80)) return false;
  if (filter.minWidth > 0 && w > 0 && w < filter.minWidth) return false;
  if (filter.minHeight > 0 && h > 0 && h < filter.minHeight) return false;
  if (filter.maxWidth > 0 && w > filter.maxWidth) return false;
  if (filter.maxHeight > 0 && h > filter.maxHeight) return false;
  if (filter.minPixels > 0 && area > 0 && area < filter.minPixels) return false;
  if (filter.type !== "all" && img.type !== filter.type) return false;
  if (!matchesAspectRatio(img, filter.aspectRatio)) return false;
  return true;
}

/**
 * @param {PageImage[]} images
 * @param {ImageFilter} filter
 * @returns {PageImage[]}
 */
export function filterImages(images, filter) {
  const filtered = dedupeImages(images).filter((img) => matchesFilter(img, filter));
  return sortImages(filtered, filter.sort);
}

/**
 * @param {PageImage[]} images
 * @param {string} sort
 * @returns {PageImage[]}
 */
export function sortImages(images, sort) {
  const list = [...images];
  switch (sort) {
    case "area-asc":
      return list.sort((a, b) => a.width * a.height - b.width * b.height);
    case "width-desc":
      return list.sort((a, b) => b.width - a.width);
    case "width-asc":
      return list.sort((a, b) => a.width - b.width);
    case "area-desc":
    default:
      return list.sort((a, b) => b.width * b.height - a.width * a.height);
  }
}

/**
 * @param {PageImage} img
 * @returns {string}
 */
export function formatImageSize(img) {
  if (!img.width && !img.height) return "尺寸未知";
  if (!img.width || !img.height) return `${img.width || "?"}×${img.height || "?"}`;
  const mp = ((img.width * img.height) / 1_000_000).toFixed(1);
  return `${img.width}×${img.height} · ${mp}MP`;
}

/**
 * @param {string} title
 * @returns {string}
 */
export function sanitizeFilename(title) {
  return (title || "oneshare-images")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, "-")
    .slice(0, 48) || "oneshare-images";
}

/**
 * @param {string} url
 * @param {number} index
 * @returns {string}
 */
export function buildImageFilename(url, index) {
  let ext = "jpg";
  try {
    const path = new URL(url).pathname.toLowerCase();
    const match = path.match(/\.([a-z0-9]+)$/);
    if (match) ext = match[1].replace("jpeg", "jpg");
  } catch {
    if (url.startsWith("data:image/png")) ext = "png";
    else if (url.startsWith("data:image/webp")) ext = "webp";
    else if (url.startsWith("data:image/gif")) ext = "gif";
  }
  return `${String(index).padStart(3, "0")}.${ext}`;
}
