import { SHARE_STYLES } from "./styles.js";
import { getSummary, truncate } from "./page-data.js";

/**
 * @typedef {Object} Recommendation
 * @property {string} styleId
 * @property {string} styleName
 * @property {string} text
 * @property {string} fullText
 */

/**
 * @param {import('./page-data.js').PageData} pageData
 * @returns {Recommendation[]}
 */
export function generateFromTemplates(pageData) {
  const topic = pageData.title || pageData.siteName || "这篇内容";
  const summary = truncate(getSummary(pageData), 60);
  const shortSummary = truncate(getSummary(pageData), 40);
  const site = pageData.siteName || "这个网站";
  const url = pageData.url;

  const builders = {
    casual: () =>
      `刚刷到一篇不错的 👀\n${topic}${shortSummary ? "，" + shortSummary : ""}`,
    work: () =>
      `分享一篇${site}上的文章《${topic}》${summary ? "：" + summary : ""}`,
    minimal: () => `${topic}${shortSummary ? "，" + shortSummary : ""}`,
    recommend: () =>
      `强烈推荐！${topic}${summary ? "——" + summary : ""}，值得一看`,
    discuss: () => {
      const hook = summary || topic;
      return `刚看到这篇讲「${topic}」的，${hook}。你们怎么看？`;
    },
  };

  return SHARE_STYLES.map((style) => {
    const body = (builders[style.id] || builders.minimal)();
    const fullText = `${body}\n${url}`;
    return {
      styleId: style.id,
      styleName: style.name,
      text: body,
      fullText,
    };
  });
}

/**
 * @param {Array<{style: string, text: string}>} items
 * @param {import('./page-data.js').PageData} pageData
 * @returns {Recommendation[]}
 */
export function mergeAIResults(items, pageData) {
  const url = pageData.url;
  const byId = Object.fromEntries(
    (items || []).map((item) => [item.style, (item.text || "").trim()])
  );
  const fallback = Object.fromEntries(
    generateFromTemplates(pageData).map((r) => [r.styleId, r.text])
  );

  return SHARE_STYLES.map((style) => {
    const body = byId[style.id] || fallback[style.id];
    const fullText = `${body}\n${url}`;
    return {
      styleId: style.id,
      styleName: style.name,
      text: body,
      fullText,
    };
  });
}
