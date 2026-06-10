import { buildImageFilename } from "../lib/image-utils.js";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "AI_FETCH") {
    handleAIFetch(message.payload)
      .then((content) => sendResponse({ ok: true, content }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }

  if (message.type === "EXTRACT_PAGE") {
    handleExtractPage(message.tabId)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }

  if (message.type === "EXTRACT_IMAGES") {
    handleExtractImages(message.tabId)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }

  if (message.type === "EXTRACT_SUMMARY") {
    handleExtractSummary(message.tabId)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }

  if (message.type === "DOWNLOAD_IMAGES") {
    handleDownloadImages(message.payload)
      .then((count) => sendResponse({ ok: true, count }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }
});

/**
 * @param {{ apiBaseUrl: string, apiKey: string, model: string, prompt: string, systemPrompt?: string }} payload
 */
async function handleAIFetch(payload) {
  const { apiBaseUrl, apiKey, model, prompt, systemPrompt } = payload;
  if (!apiKey) {
    throw new Error("未配置 API Key");
  }

  const url = `${apiBaseUrl.replace(/\/$/, "")}/chat/completions`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      messages: [
        {
          role: "system",
          content:
            systemPrompt || "你是链接分享文案助手，只输出合法 JSON 数组，不要其他文字。",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API 错误 ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("API 返回内容为空");
  }
  return content;
}

/**
 * @param {number} tabId
 */
async function handleExtractPage(tabId) {
  return injectScript(tabId, ["content/extract.js"]);
}

async function handleExtractImages(tabId) {
  return injectScript(tabId, ["content/extract-images.js"]);
}

async function handleExtractSummary(tabId) {
  return injectScript(tabId, ["content/extract-summary.js"]);
}

/**
 * @param {number} tabId
 * @param {string[]} files
 */
async function injectScript(tabId, files) {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      files,
    });
    if (!result?.result) {
      throw new Error("未能读取页面内容");
    }
    return result.result;
  } catch (err) {
    const msg = err?.message || "";
    if (msg.includes("Cannot access contents of")) {
      throw new Error("当前页面无法注入脚本（可能是 PDF、浏览器内置页或受限页面）");
    }
    throw err;
  }
}

/**
 * @param {{ images: Array<{url: string}>, folder: string }} payload
 */
async function handleDownloadImages(payload) {
  const { images, folder } = payload;
  if (!images?.length) throw new Error("没有可下载的图片");

  let count = 0;
  for (let i = 0; i < images.length; i += 1) {
    const image = images[i];
    try {
      await chrome.downloads.download({
        url: image.url,
        filename: `${folder}/${buildImageFilename(image.url, i + 1)}`,
        conflictAction: "uniquify",
        saveAs: false,
      });
      count += 1;
      await sleep(120);
    } catch {
      // skip failed items
    }
  }

  if (count === 0) throw new Error("下载失败，可能被浏览器跨域策略拦截");
  return count;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
