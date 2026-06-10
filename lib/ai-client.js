import { buildAIPrompt } from "./styles.js";
import { mergeAIResults } from "./template-engine.js";

/**
 * @typedef {Object} AISettings
 * @property {string} apiKey
 * @property {string} apiBaseUrl
 * @property {string} model
 */

const DEFAULT_SETTINGS = {
  apiKey: "",
  apiBaseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
};

/**
 * @returns {Promise<AISettings>}
 */
export async function loadAISettings() {
  const stored = await chrome.storage.local.get(["apiKey", "apiBaseUrl", "model"]);
  return {
    apiKey: stored.apiKey || DEFAULT_SETTINGS.apiKey,
    apiBaseUrl: (stored.apiBaseUrl || DEFAULT_SETTINGS.apiBaseUrl).replace(/\/$/, ""),
    model: stored.model || DEFAULT_SETTINGS.model,
  };
}

/**
 * @param {AISettings} settings
 * @returns {Promise<void>}
 */
export async function ensureAPIPermission(settings) {
  let origin;
  try {
    origin = new URL(settings.apiBaseUrl + "/").origin + "/*";
  } catch {
    throw new Error("API Base URL 格式无效，请在设置中检查");
  }
  const has = await chrome.permissions.contains({ origins: [origin] });
  if (!has) {
    const granted = await chrome.permissions.request({ origins: [origin] });
    if (!granted) {
      throw new Error("需要授权访问 AI API 域名才能使用 AI 生成");
    }
  }
}

/**
 * @param {string} content
 * @returns {Array<{style: string, text: string}>}
 */
export function parseAIResponse(content) {
  const trimmed = (content || "").trim();
  const jsonMatch = trimmed.match(/\[[\s\S]*\]/);
  const jsonText = jsonMatch ? jsonMatch[0] : trimmed;
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error("AI 返回格式无效");
  }
  return parsed;
}

/**
 * @param {import('./page-data.js').PageData} pageData
 * @param {AISettings} settings
 * @returns {Promise<import('./template-engine.js').Recommendation[]>}
 */
export async function generateWithAI(pageData, settings) {
  await ensureAPIPermission(settings);

  const prompt = buildAIPrompt(pageData);
  const response = await chrome.runtime.sendMessage({
    type: "AI_FETCH",
    payload: {
      apiBaseUrl: settings.apiBaseUrl,
      apiKey: settings.apiKey,
      model: settings.model,
      prompt,
    },
  });

  if (!response?.ok) {
    throw new Error(response?.error || "AI 请求失败");
  }

  const items = parseAIResponse(response.content);
  return mergeAIResults(items, pageData);
}
