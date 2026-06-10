import { truncate } from "../lib/page-data.js";
import {
  formatSummaryText,
  generateLocalSummary,
  normalizeSummaryData,
} from "../lib/summary-engine.js";
import { loadAISettings, generateSummaryWithAI } from "../lib/ai-client.js";

/**
 * @param {object} els
 */
export function initSummaryTab(els) {
  /** @type {import('../lib/summary-engine.js').PageSummaryData | null} */
  let summaryData = null;
  /** @type {import('../lib/summary-engine.js').PageSummary | null} */
  let currentSummary = null;

  function showLoading() {
    els.summaryLoading.classList.remove("hidden");
    els.summaryError.classList.add("hidden");
    els.summaryContent.classList.add("hidden");
    els.summaryNotice.classList.add("hidden");
  }

  function showError(message) {
    els.summaryLoading.classList.add("hidden");
    els.summaryError.classList.remove("hidden");
    els.summaryContent.classList.add("hidden");
    els.summaryErrorText.textContent = message;
  }

  function showNotice(message) {
    els.summaryNotice.textContent = message;
    els.summaryNotice.classList.remove("hidden");
  }

  function hideNotice() {
    els.summaryNotice.classList.add("hidden");
  }

  function setSummaryBadge(mode) {
    const labels = {
      ai: "AI 总结",
      local: "本地摘要",
      needAI: "需配置 AI",
    };
    els.summaryModeBadge.textContent = labels[mode] || "总结";
    els.summaryModeBadge.classList.toggle("ai", mode === "ai");
    els.summaryModeBadge.classList.toggle("warn", mode === "needAI");
  }

  function renderSummary(summary) {
    currentSummary = summary;
    els.summaryLoading.classList.add("hidden");
    els.summaryError.classList.add("hidden");
    els.summaryContent.classList.remove("hidden");

    els.summaryOverview.textContent = summary.overview || "（暂无概述）";

    els.summaryKeyPoints.innerHTML = "";
    if (summary.keyPoints.length === 0) {
      const li = document.createElement("li");
      li.textContent = "未能提取到足够知识点，可尝试配置 AI 获得更好效果。";
      els.summaryKeyPoints.appendChild(li);
    } else {
      for (const point of summary.keyPoints) {
        const li = document.createElement("li");
        li.textContent = point;
        els.summaryKeyPoints.appendChild(li);
      }
    }

    els.summaryCoreValue.textContent = summary.coreValue || "（暂无）";

    if (summary.imageInsights.length > 0) {
      els.summaryImagesBlock.classList.remove("hidden");
      els.summaryImageInsights.innerHTML = "";
      for (const insight of summary.imageInsights) {
        const li = document.createElement("li");
        li.textContent = insight;
        els.summaryImageInsights.appendChild(li);
      }
    } else {
      els.summaryImagesBlock.classList.add("hidden");
    }

    if (summaryData) {
      const imgCount = summaryData.images?.length || 0;
      const textLen = summaryData.text?.length || 0;
      els.summaryMeta.textContent = `已分析正文约 ${textLen} 字 · 图片 ${imgCount} 张`;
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

  async function extractSummaryData(tab) {
    if (!tab?.id) throw new Error("无法获取当前标签页");
    if (isRestrictedUrl(tab.url)) {
      throw new Error("当前页面不支持（浏览器内置页、空白页等无法提取内容）");
    }

    const response = await chrome.runtime.sendMessage({
      type: "EXTRACT_SUMMARY",
      tabId: tab.id,
    });

    if (!response?.ok) throw new Error(response?.error || "网页内容提取失败");
    return normalizeSummaryData(response.data || {});
  }

  async function generateSummary(data) {
    const settings = await loadAISettings();
    if (!settings.apiKey) {
      return {
        summary: generateLocalSummary(data),
        mode: "local",
        notice: "未配置 API Key，已使用本地摘要。配置 AI 后可获得更精准的知识提炼。",
      };
    }

    try {
      const summary = await generateSummaryWithAI(data, settings);
      return { summary, mode: "ai", notice: null };
    } catch (err) {
      return {
        summary: generateLocalSummary(data),
        mode: "local",
        notice: `AI 总结失败，已使用本地摘要：${err.message}`,
      };
    }
  }

  async function run() {
    showLoading();
    hideNotice();
    els.pageTitle.textContent = "正在分析网页…";

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      summaryData = await extractSummaryData(tab);
      els.pageTitle.textContent = truncate(summaryData.title || summaryData.url, 80);

      const { summary, mode, notice } = await generateSummary(summaryData);
      setSummaryBadge(mode);
      if (notice) showNotice(notice);
      renderSummary(summary);
    } catch (err) {
      setSummaryBadge("needAI");
      showError(err.message || "总结生成失败");
    }
  }

  async function regenerate() {
    if (!summaryData) {
      run();
      return;
    }
    showLoading();
    hideNotice();
    try {
      const { summary, mode, notice } = await generateSummary(summaryData);
      setSummaryBadge(mode);
      if (notice) showNotice(notice);
      renderSummary(summary);
    } catch (err) {
      showError(err.message || "重新总结失败");
    }
  }

  async function copySummary(btn) {
    if (!currentSummary || !summaryData) return;
    const text = formatSummaryText(currentSummary, summaryData);
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "已复制";
      setTimeout(() => {
        btn.textContent = "复制总结";
      }, 1500);
    } catch {
      btn.textContent = "复制失败";
      setTimeout(() => {
        btn.textContent = "复制总结";
      }, 1500);
    }
  }

  els.summaryRetryBtn.addEventListener("click", run);
  els.summaryRegenerateBtn.addEventListener("click", regenerate);
  els.summaryCopyBtn.addEventListener("click", () => copySummary(els.summaryCopyBtn));

  return { run };
}
