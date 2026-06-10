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
});

/**
 * @param {{ apiBaseUrl: string, apiKey: string, model: string, prompt: string }} payload
 */
async function handleAIFetch(payload) {
  const { apiBaseUrl, apiKey, model, prompt } = payload;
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
      temperature: 0.8,
      messages: [
        {
          role: "system",
          content: "你是链接分享文案助手，只输出合法 JSON 数组，不要其他文字。",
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
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content/extract.js"],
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
