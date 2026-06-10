/** @typedef {{ id: string, name: string, scene: string, hint: string }} ShareStyle */

/** @type {ShareStyle[]} */
export const SHARE_STYLES = [
  {
    id: "casual",
    name: "朋友闲聊",
    scene: "微信好友、小群",
    hint: "口语化、轻松，可带 emoji",
  },
  {
    id: "work",
    name: "工作专业",
    scene: "飞书 / Slack 工作群",
    hint: "简洁专业，点出价值",
  },
  {
    id: "minimal",
    name: "极简一句",
    scene: "懒得打字",
    hint: "一句话带过",
  },
  {
    id: "recommend",
    name: "安利种草",
    scene: "值得收藏的内容",
    hint: "强调亮点，有推荐感",
  },
  {
    id: "discuss",
    name: "讨论开场",
    scene: "想引发回复",
    hint: "抛问题或观点",
  },
];

/**
 * @param {import('./page-data.js').PageData} pageData
 * @returns {string}
 */
export function buildAIPrompt(pageData) {
  const stylesDesc = SHARE_STYLES.map(
    (s) => `- ${s.id}: ${s.name}（${s.hint}）`
  ).join("\n");

  return `你是一个链接分享文案助手。根据以下网页信息，为每种风格各写一条中文推荐语。

要求：
1. 共 5 条，风格 id 必须为：casual, work, minimal, recommend, discuss
2. 每条只写推荐语正文，不要包含 URL
3. 语气要明显区分，符合各风格描述
4. 基于页面真实内容，不要编造不存在的信息
5. 输出纯 JSON 数组，格式：[{"style":"casual","text":"..."}, ...]，不要 markdown 代码块

风格说明：
${stylesDesc}

网页信息：
- 标题：${pageData.title || "（无）"}
- 站点：${pageData.siteName || "（无）"}
- 摘要：${pageData.description || pageData.excerpt || "（无）"}
- 正文摘录：${(pageData.excerpt || "").slice(0, 300) || "（无）"}`;
}
