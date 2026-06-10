import { cleanShareUrl, truncate } from "./page-data.js";

/**
 * @typedef {Object} SummaryImage
 * @property {string} url
 * @property {string} alt
 * @property {number} width
 * @property {number} height
 */

/**
 * @typedef {Object} PageSummaryData
 * @property {string} url
 * @property {string} title
 * @property {string} description
 * @property {string} siteName
 * @property {string} text
 * @property {string[]} headings
 * @property {SummaryImage[]} images
 */

/**
 * @typedef {Object} PageSummary
 * @property {string} overview
 * @property {string[]} keyPoints
 * @property {string} coreValue
 * @property {string[]} imageInsights
 */

/**
 * @param {Partial<PageSummaryData>} raw
 * @returns {PageSummaryData}
 */
export function normalizeSummaryData(raw) {
  return {
    url: cleanShareUrl(raw.url || ""),
    title: (raw.title || "").trim(),
    description: (raw.description || "").trim(),
    siteName: (raw.siteName || "").trim(),
    text: (raw.text || "").trim(),
    headings: Array.isArray(raw.headings) ? raw.headings.filter(Boolean) : [],
    images: Array.isArray(raw.images) ? raw.images : [],
  };
}

/**
 * @param {PageSummaryData} data
 * @returns {string}
 */
export function buildSummaryPrompt(data) {
  const imageLines = data.images
    .map((img, i) => {
      const alt = img.alt || "（无 alt 描述）";
      return `${i + 1}. ${alt} · ${img.width}×${img.height}`;
    })
    .join("\n");

  return `你是网页内容分析助手。请阅读以下网页的文本与图片信息，输出结构化中文总结。

要求：
1. 提炼真实信息，不要编造网页没有的内容
2. 综合正文与图片 alt/结构信息
3. 输出合法 JSON 对象，不要 markdown 代码块
4. 格式：
{
  "overview": "2-3 句话概述全文",
  "keyPoints": ["核心知识点1", "核心知识点2", "..."],
  "coreValue": "1-2 句话说明对读者的核心价值/收获",
  "imageInsights": ["结合图片信息的关键观察，无图则空数组"]
}
5. keyPoints 3-6 条，每条简洁有力
6. imageInsights 0-4 条，仅基于提供的图片 alt/上下文，不要臆测画面细节

网页信息：
- 标题：${data.title || "（无）"}
- 站点：${data.siteName || "（无）"}
- 摘要：${data.description || "（无）"}
- 小标题：${data.headings.join(" / ") || "（无）"}
- 正文（节选）：
${(data.text || "").slice(0, 5000) || "（无）"}

图片信息（${data.images.length} 张）：
${imageLines || "（无有效图片）"}`;
}

/**
 * @param {string} content
 * @returns {PageSummary}
 */
export function parseSummaryResponse(content) {
  const trimmed = (content || "").trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  const jsonText = jsonMatch ? jsonMatch[0] : trimmed;
  const parsed = JSON.parse(jsonText);

  return normalizeSummary({
    overview: parsed.overview,
    keyPoints: parsed.keyPoints,
    coreValue: parsed.coreValue,
    imageInsights: parsed.imageInsights,
  });
}

/**
 * @param {Partial<PageSummary>} raw
 * @returns {PageSummary}
 */
export function normalizeSummary(raw) {
  return {
    overview: (raw.overview || "").trim(),
    keyPoints: (Array.isArray(raw.keyPoints) ? raw.keyPoints : [])
      .map((p) => String(p).trim())
      .filter(Boolean)
      .slice(0, 8),
    coreValue: (raw.coreValue || "").trim(),
    imageInsights: (Array.isArray(raw.imageInsights) ? raw.imageInsights : [])
      .map((p) => String(p).trim())
      .filter(Boolean)
      .slice(0, 6),
  };
}

/**
 * @param {PageSummaryData} data
 * @returns {PageSummary}
 */
export function generateLocalSummary(data) {
  const overview =
    data.description ||
    truncate(data.text, 160) ||
    `这是来自 ${data.siteName || "该站点"} 的「${data.title || "未命名页面"}」。`;

  const keyPoints = [];
  for (const heading of data.headings.slice(0, 5)) {
    keyPoints.push(heading);
  }

  const sentences = (data.text || "")
    .split(/[。！？\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);

  for (const sentence of sentences) {
    if (keyPoints.length >= 6) break;
    if (!keyPoints.includes(sentence)) keyPoints.push(truncate(sentence, 80));
  }

  if (keyPoints.length === 0 && data.title) {
    keyPoints.push(data.title);
  }

  const coreValue = data.description
    ? `核心价值：${truncate(data.description, 120)}`
    : `建议快速浏览要点，判断「${data.title || "该内容"}」是否值得深入阅读。`;

  const imageInsights = data.images
    .filter((img) => img.alt)
    .slice(0, 4)
    .map((img) => `配图：${img.alt}`);

  return normalizeSummary({
    overview,
    keyPoints,
    coreValue,
    imageInsights,
  });
}

/**
 * @param {PageSummary} summary
 * @param {PageSummaryData} data
 * @returns {string}
 */
export function formatSummaryText(summary, data) {
  const lines = [
    `【${data.title || "网页总结"}】`,
    "",
    "📌 概述",
    summary.overview,
    "",
    "💡 核心知识点",
    ...summary.keyPoints.map((p, i) => `${i + 1}. ${p}`),
    "",
    "✨ 核心价值",
    summary.coreValue,
  ];

  if (summary.imageInsights.length > 0) {
    lines.push("", "🖼 图片信息", ...summary.imageInsights.map((p) => `- ${p}`));
  }

  if (data.url) {
    lines.push("", data.url);
  }

  return lines.join("\n");
}
