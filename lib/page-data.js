/**
 * @typedef {Object} PageData
 * @property {string} url
 * @property {string} title
 * @property {string} description
 * @property {string} siteName
 * @property {string} excerpt
 */

/** @type {Set<string>} */
const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "utm_source_platform",
  "utm_creative_format",
  "utm_marketing_tactic",
  "fbclid",
  "gclid",
  "gclsrc",
  "dclid",
  "msclkid",
  "twclid",
  "yclid",
  "gbraid",
  "wbraid",
  "li_fat_id",
  "igshid",
  "si",
  "mc_cid",
  "mc_eid",
  "_ga",
  "_gl",
  "mkt_tok",
  "fb_action_ids",
  "fb_action_types",
  "fb_source",
  "spm",
  "scm",
  "pvid",
  "algo_expid",
  "algo_pvid",
  "vero_id",
  "vero_conv",
  "pk_campaign",
  "pk_kwd",
  "pk_source",
  "sc_campaign",
  "sc_channel",
  "sc_country",
  "sc_geo",
  "sc_outcome",
  "sc_uid",
  "ref_src",
  "ref_url",
  "referrer",
  "referer",
  "share_id",
  "share_source",
  "share_medium",
  "shared_from",
  "from_source",
  "from_medium",
  "campaign_id",
  "ad_id",
  "click_id",
  "ns_source",
  "ns_mchannel",
  "ns_campaign",
  "ns_linkname",
  "ns_fee",
  "amp",
  "amp_js_v",
  "__twitter_impression",
  "hsa_cam",
  "hsa_grp",
  "hsa_mt",
  "hsa_src",
  "hsa_ad",
  "hsa_acc",
  "hsa_net",
  "hsa_kw",
  "hsa_tgt",
  "hsa_ver",
]);

/**
 * @param {string} key
 * @returns {boolean}
 */
function isTrackingParam(key) {
  const lower = key.toLowerCase();
  if (lower.startsWith("utm_")) return true;
  if (lower.startsWith("hsa_")) return true;
  return TRACKING_PARAMS.has(lower);
}

/**
 * 移除常见追踪参数，保留对页面有意义的功能性 query。
 * @param {string} rawUrl
 * @returns {string}
 */
export function cleanShareUrl(rawUrl) {
  const input = (rawUrl || "").trim();
  if (!input) return "";

  try {
    const parsed = new URL(input);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return input;
    }

    const kept = new URLSearchParams();
    for (const [key, value] of parsed.searchParams.entries()) {
      if (!isTrackingParam(key)) {
        kept.append(key, value);
      }
    }

    parsed.search = kept.toString() ? `?${kept.toString()}` : "";

    if (parsed.hash && /^#(utm_|fbclid|gclid)/i.test(parsed.hash)) {
      parsed.hash = "";
    }

    if (
      (parsed.protocol === "https:" && parsed.port === "443") ||
      (parsed.protocol === "http:" && parsed.port === "80")
    ) {
      parsed.port = "";
    }

    return parsed.toString();
  } catch {
    return input;
  }
}

/**
 * @param {Partial<PageData>} raw
 * @returns {PageData}
 */
export function normalizePageData(raw) {
  return {
    url: cleanShareUrl(raw.url || ""),
    title: (raw.title || "").trim(),
    description: (raw.description || "").trim(),
    siteName: (raw.siteName || "").trim(),
    excerpt: (raw.excerpt || "").trim(),
  };
}

/**
 * @param {PageData} pageData
 * @returns {string}
 */
export function getSummary(pageData) {
  return pageData.description || pageData.excerpt || pageData.title || pageData.url;
}

/**
 * @param {string} text
 * @param {number} maxLen
 * @returns {string}
 */
export function truncate(text, maxLen) {
  const t = (text || "").replace(/\s+/g, " ").trim();
  if (t.length <= maxLen) return t;
  return t.slice(0, maxLen).trimEnd() + "…";
}
