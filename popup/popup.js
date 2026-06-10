import { initShareTab } from "./share-tab.js";
import { initSummaryTab } from "./summary-tab.js";
import { initImagesTab } from "./images-tab.js";
import { initQrShare } from "./qr-share.js";
import { loadAISettings } from "../lib/ai-client.js";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const els = {
  pageTitle: $("#page-title"),
  aiStatusBadge: $("#ai-status-badge"),
  modeBadge: $("#mode-badge"),
  settingsBtn: $("#settings-btn"),
  qrBtn: $("#qr-btn"),
  qrModal: $("#qr-modal"),
  qrBackdrop: $("#qr-backdrop"),
  qrClose: $("#qr-close"),
  qrLoading: $("#qr-loading"),
  qrError: $("#qr-error"),
  qrErrorText: $("#qr-error-text"),
  qrBody: $("#qr-body"),
  qrCanvasHost: $("#qr-canvas-host"),
  qrUrl: $("#qr-url"),
  qrToast: $("#qr-toast"),
  qrCopyBtn: $("#qr-copy-btn"),
  qrDownloadBtn: $("#qr-download-btn"),
  tabShare: $("#tab-share"),
  tabSummary: $("#tab-summary"),
  tabImages: $("#tab-images"),
  panelShare: $("#panel-share"),
  panelSummary: $("#panel-summary"),
  panelImages: $("#panel-images"),
  footerShare: $("#footer-share"),
  footerSummary: $("#footer-summary"),
  footerImages: $("#footer-images"),
  shareLoading: $("#share-loading"),
  shareError: $("#share-error"),
  shareErrorText: $("#share-error-text"),
  shareNotice: $("#share-notice"),
  shareList: $("#share-list"),
  shareRetryBtn: $("#share-retry-btn"),
  regenerateBtn: $("#regenerate-btn"),
  summaryLoading: $("#summary-loading"),
  summaryError: $("#summary-error"),
  summaryErrorText: $("#summary-error-text"),
  summaryNotice: $("#summary-notice"),
  summaryContent: $("#summary-content"),
  summaryModeBadge: $("#summary-mode-badge"),
  summaryMeta: $("#summary-meta"),
  summaryOverview: $("#summary-overview"),
  summaryKeyPoints: $("#summary-key-points"),
  summaryCoreValue: $("#summary-core-value"),
  summaryImagesBlock: $("#summary-images-block"),
  summaryImageInsights: $("#summary-image-insights"),
  summaryRetryBtn: $("#summary-retry-btn"),
  summaryRegenerateBtn: $("#summary-regenerate-btn"),
  summaryCopyBtn: $("#summary-copy-btn"),
  imagesLoading: $("#images-loading"),
  imagesError: $("#images-error"),
  imagesErrorText: $("#images-error-text"),
  imagesPanel: $("#images-panel"),
  imagesGrid: $("#images-grid"),
  imagesStats: $("#images-stats"),
  filterMinW: $("#filter-min-w"),
  filterMinH: $("#filter-min-h"),
  filterMaxW: $("#filter-max-w"),
  filterMaxH: $("#filter-max-h"),
  filterType: $("#filter-type"),
  filterSort: $("#filter-sort"),
  filterHideSmall: $("#filter-hide-small"),
  filterApplyBtn: $("#filter-apply-btn"),
  filterPresetBtns: $$(".preset-btn"),
  aspectBtns: $$(".aspect-btn"),
  lightbox: $("#lightbox"),
  lightboxPanel: $("#lightbox-panel"),
  lightboxBackdrop: $("#lightbox-backdrop"),
  lightboxClose: $("#lightbox-close"),
  lightboxPrev: $("#lightbox-prev"),
  lightboxNext: $("#lightbox-next"),
  lightboxImg: $("#lightbox-img"),
  lightboxPlaceholder: $("#lightbox-placeholder"),
  lightboxMeta: $("#lightbox-meta"),
  lightboxCounter: $("#lightbox-counter"),
  lightboxSelectBtn: $("#lightbox-select-btn"),
  lightboxCopyBtn: $("#lightbox-copy-btn"),
  lightboxOpenBtn: $("#lightbox-open-btn"),
  selectAllBtn: $("#select-all-btn"),
  clearSelectBtn: $("#clear-select-btn"),
  copyUrlsBtn: $("#copy-urls-btn"),
  downloadSelectedBtn: $("#download-selected-btn"),
  imagesRescanBtn: $("#images-rescan-btn"),
};

const shareTab = initShareTab(els);
const summaryTab = initSummaryTab(els);
const imagesTab = initImagesTab(els);
const qrShare = initQrShare(els);

let activeTab = "share";

async function updateAIStatus() {
  const settings = await loadAISettings();
  const enabled = Boolean(settings.apiKey);
  els.aiStatusBadge.classList.remove("hidden", "enabled", "disabled", "ai");
  els.aiStatusBadge.classList.add("ai-status", enabled ? "enabled" : "disabled");
  if (enabled) {
    els.aiStatusBadge.classList.add("ai");
    els.aiStatusBadge.textContent = "AI 已启用";
    els.settingsBtn.title = `AI 已配置（${settings.model}），点击修改`;
  } else {
    els.aiStatusBadge.textContent = "AI 未配置";
    els.settingsBtn.title = "配置 AI API Key，推荐语与总结将全局生效";
  }
}

function switchTab(name) {
  activeTab = name;
  const isShare = name === "share";
  const isSummary = name === "summary";
  const isImages = name === "images";

  els.tabShare.classList.toggle("active", isShare);
  els.tabSummary.classList.toggle("active", isSummary);
  els.tabImages.classList.toggle("active", isImages);

  els.panelShare.classList.toggle("hidden", !isShare);
  els.panelSummary.classList.toggle("hidden", !isSummary);
  els.panelImages.classList.toggle("hidden", !isImages);

  els.footerShare.classList.toggle("hidden", !isShare);
  els.footerSummary.classList.toggle("hidden", !isSummary);
  els.footerImages.classList.toggle("hidden", !isImages);

  els.modeBadge.classList.toggle("hidden", !isShare);

  if (!isImages) {
    imagesTab.closeLightbox?.();
  }
  qrShare.close?.();

  if (isShare) shareTab.run();
  else if (isSummary) summaryTab.run();
  else if (isImages) imagesTab.run();
}

function refreshActiveTab() {
  if (activeTab === "share") shareTab.run();
  else if (activeTab === "summary") summaryTab.run();
}

els.tabShare.addEventListener("click", () => switchTab("share"));
els.tabSummary.addEventListener("click", () => switchTab("summary"));
els.tabImages.addEventListener("click", () => switchTab("images"));

els.settingsBtn.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.apiKey || changes.apiBaseUrl || changes.model) {
    updateAIStatus();
    refreshActiveTab();
  }
});

updateAIStatus();
switchTab("share");
