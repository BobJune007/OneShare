import { normalizePageData, truncate } from "../lib/page-data.js";
import { generateFromTemplates } from "../lib/template-engine.js";
import { loadAISettings, generateWithAI } from "../lib/ai-client.js";
import { SHARE_STYLES } from "../lib/styles.js";

const $ = (sel) => document.querySelector(sel);

const els = {
  modeBadge: $("#mode-badge"),
  pageTitle: $("#page-title"),
  loading: $("#loading"),
  error: $("#error"),
  errorText: $("#error-text"),
  notice: $("#notice"),
  list: $("#list"),
  retryBtn: $("#retry-btn"),
  regenerateBtn: $("#regenerate-btn"),
  settingsLink: $("#settings-link"),
};

let currentPageData = null;

function showLoading() {
  els.loading.classList.remove("hidden");
  els.error.classList.add("hidden");
  els.list.classList.add("hidden");
  els.notice.classList.add("hidden");
}

function showError(message) {
  els.loading.classList.add("hidden");
  els.error.classList.remove("hidden");
  els.list.classList.add("hidden");
  els.errorText.textContent = message;
}

function showNotice(message) {
  els.notice.textContent = message;
  els.notice.classList.remove("hidden");
}

function hideNotice() {
  els.notice.classList.add("hidden");
}

function setModeBadge(mode) {
  els.modeBadge.textContent = mode === "ai" ? "AI 生成" : "本地模板";
  els.modeBadge.classList.toggle("ai", mode === "ai");
}

function renderList(recommendations) {
  els.loading.classList.add("hidden");
  els.error.classList.add("hidden");
  els.list.classList.remove("hidden");
  els.list.innerHTML = "";

  const styleScenes = Object.fromEntries(SHARE_STYLES.map((s) => [s.id, s.scene]));

  for (const rec of recommendations) {
    const li = document.createElement("li");
    li.className = "card";

    const header = document.createElement("div");
    header.className = "card-header";

    const styleLabel = document.createElement("span");
    styleLabel.className = "card-style";
    styleLabel.textContent = `${rec.styleName} · ${styleScenes[rec.styleId] || ""}`;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-copy";
    copyBtn.textContent = "复制";
    copyBtn.addEventListener("click", () => copyText(rec.fullText, copyBtn));

    const text = document.createElement("p");
    text.className = "card-text";
    text.textContent = rec.text;

    const url = document.createElement("p");
    url.className = "card-url";
    url.textContent = rec.fullText.split("\n").pop();

    header.append(styleLabel, copyBtn);
    li.append(header, text, url);
    els.list.appendChild(li);
  }
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "已复制";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "复制";
      btn.classList.remove("copied");
    }, 1500);
  } catch {
    btn.textContent = "复制失败";
    setTimeout(() => {
      btn.textContent = "复制";
    }, 1500);
  }
}

function isRestrictedUrl(url) {
  if (!url) return true;
  const blocked = [
    "chrome:",
    "chrome-extension:",
    "edge:",
    "about:",
    "devtools:",
    "chrome-untrusted:",
  ];
  if (blocked.some((p) => url.startsWith(p))) return true;
  if (url.endsWith(".pdf") || url.includes(".pdf?")) return true;
  return false;
}

async function extractPageData(tab) {
  if (!tab?.id) {
    throw new Error("无法获取当前标签页");
  }
  if (isRestrictedUrl(tab.url)) {
    throw new Error("当前页面不支持（浏览器内置页、空白页等无法提取内容）");
  }

  const response = await chrome.runtime.sendMessage({
    type: "EXTRACT_PAGE",
    tabId: tab.id,
  });

  if (!response?.ok) {
    throw new Error(response?.error || "页面内容提取失败");
  }

  return normalizePageData(response.data || {});
}

async function generateRecommendations(pageData) {
  const settings = await loadAISettings();
  if (settings.apiKey) {
    try {
      const results = await generateWithAI(pageData, settings);
      return { recommendations: results, mode: "ai", notice: null };
    } catch (err) {
      const fallback = generateFromTemplates(pageData);
      return {
        recommendations: fallback,
        mode: "template",
        notice: `AI 生成失败，已使用本地模板：${err.message}`,
      };
    }
  }

  return {
    recommendations: generateFromTemplates(pageData),
    mode: "template",
    notice: null,
  };
}

async function run() {
  showLoading();
  hideNotice();
  els.pageTitle.textContent = "正在读取页面…";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentPageData = await extractPageData(tab);

    els.pageTitle.textContent = truncate(
      currentPageData.title || currentPageData.url,
      80
    );

    const { recommendations, mode, notice } = await generateRecommendations(
      currentPageData
    );
    setModeBadge(mode);
    if (notice) showNotice(notice);
    renderList(recommendations);
  } catch (err) {
    showError(err.message || "发生未知错误");
  }
}

els.retryBtn.addEventListener("click", run);
els.regenerateBtn.addEventListener("click", async () => {
  if (!currentPageData) {
    run();
    return;
  }
  showLoading();
  hideNotice();
  try {
    const { recommendations, mode, notice } = await generateRecommendations(
      currentPageData
    );
    setModeBadge(mode);
    if (notice) showNotice(notice);
    renderList(recommendations);
  } catch (err) {
    showError(err.message || "重新生成失败");
  }
});

els.settingsLink.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

run();
