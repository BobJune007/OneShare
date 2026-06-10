import {
  DEFAULT_IMAGE_FILTER,
  filterImages,
  formatAspectRatio,
  formatImageSize,
  sanitizeFilename,
} from "../lib/image-utils.js";

const HOVER_PREVIEW_DELAY = 500;
const HOVER_CLOSE_DELAY = 120;
const CURSOR_GAP = 16;
const VIEWPORT_MARGIN = 8;

const PRESETS = {
  all: { minWidth: 0, minHeight: 0, minPixels: 0, hideSmall: false },
  large: { minWidth: 800, minHeight: 600, minPixels: 0, hideSmall: false },
  medium: { minWidth: 200, minHeight: 200, minPixels: 40000, hideSmall: false },
  icon: { minWidth: 0, minHeight: 0, minPixels: 0, hideSmall: false, maxWidth: 120, maxHeight: 120 },
};

/**
 * @param {object} els
 */
export function initImagesTab(els) {
  /** @type {import('../lib/image-utils.js').PageImage[]} */
  let allImages = [];
  /** @type {Set<string>} */
  let selected = new Set();
  let filter = { ...DEFAULT_IMAGE_FILTER };
  let pageTitle = "oneshare-images";
  let loaded = false;
  let lightboxIndex = -1;
  let hoverPreviewActive = false;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let hoverOpenTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let hoverCloseTimer = null;
  /** @type {HTMLElement | null} */
  let hoverCardEl = null;
  let lastPointer = { x: 0, y: 0 };

  function showLoading() {
    els.imagesLoading.classList.remove("hidden");
    els.imagesError.classList.add("hidden");
    els.imagesPanel.classList.add("hidden");
  }

  function showError(message) {
    els.imagesLoading.classList.add("hidden");
    els.imagesError.classList.remove("hidden");
    els.imagesPanel.classList.add("hidden");
    els.imagesErrorText.textContent = message;
  }

  function getFiltered() {
    return filterImages(allImages, filter);
  }

  function updateStats() {
    const visible = getFiltered();
    const selectedCount = visible.filter((img) => selected.has(img.url)).length;
    els.imagesStats.textContent = `共 ${allImages.length} 张 · 筛选 ${visible.length} 张 · 已选 ${selectedCount} 张`;
    els.downloadSelectedBtn.disabled = selectedCount === 0;
    els.downloadSelectedBtn.textContent =
      selectedCount > 0 ? `下载已选 (${selectedCount})` : "下载已选";
  }

  function syncCardSelection(url) {
    const card = els.imagesGrid.querySelector(`[data-url="${CSS.escape(url)}"]`);
    if (!card) return;
    const isSelected = selected.has(url);
    card.classList.toggle("selected", isSelected);
    const check = card.querySelector(".image-check");
    if (check) check.textContent = isSelected ? "✓" : "";
  }

  function renderGrid() {
    const visible = getFiltered();
    els.imagesGrid.innerHTML = "";

    if (visible.length === 0) {
      const empty = document.createElement("p");
      empty.className = "images-empty";
      empty.textContent = "没有符合筛选条件的图片，试试放宽像素或宽高比条件。";
      els.imagesGrid.appendChild(empty);
      updateStats();
      return;
    }

    for (const img of visible) {
      const card = document.createElement("div");
      card.className = "image-card";
      card.setAttribute("role", "button");
      card.tabIndex = 0;
      card.dataset.url = img.url;
      if (selected.has(img.url)) card.classList.add("selected");

      const thumb = document.createElement("img");
      thumb.className = "image-thumb";
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.src = img.url;
      thumb.addEventListener("error", () => {
        thumb.replaceWith(makePlaceholder());
      });

      const meta = document.createElement("div");
      meta.className = "image-meta";
      meta.innerHTML = `<span>${formatImageSize(img)}</span><span>${formatAspectRatio(img)} · ${img.type}</span>`;

      const check = document.createElement("span");
      check.className = "image-check";
      check.textContent = selected.has(img.url) ? "✓" : "";

      card.append(thumb, meta, check);
      card.addEventListener("click", () => toggleSelect(img.url));
      card.addEventListener("mouseenter", (e) => {
        hoverCardEl = card;
        updatePointer(e);
        scheduleHoverPreview(img.url);
      });
      card.addEventListener("mousemove", onCardMouseMove);
      card.addEventListener("mouseleave", (e) => handleCardMouseLeave(e));
      els.imagesGrid.appendChild(card);
    }

    updateStats();
    if (lightboxIndex >= 0) updateLightboxView(false);
  }

  function makePlaceholder() {
    const div = document.createElement("div");
    div.className = "image-placeholder";
    div.textContent = "无法预览";
    return div;
  }

  function toggleSelect(url) {
    if (selected.has(url)) selected.delete(url);
    else selected.add(url);
    syncCardSelection(url);
    updateStats();
    updateLightboxSelectBtn();
  }

  function readFilterFromUI() {
    filter = {
      ...filter,
      minWidth: parseInt(els.filterMinW.value, 10) || 0,
      minHeight: parseInt(els.filterMinH.value, 10) || 0,
      maxWidth: parseInt(els.filterMaxW.value, 10) || 0,
      maxHeight: parseInt(els.filterMaxH.value, 10) || 0,
      minPixels: (parseInt(els.filterMinW.value, 10) || 0) * (parseInt(els.filterMinH.value, 10) || 0),
      type: els.filterType.value,
      hideSmall: els.filterHideSmall.checked,
      sort: els.filterSort.value,
      aspectRatio: filter.aspectRatio,
    };
  }

  function applyPreset(name) {
    const preset = PRESETS[name];
    if (!preset) return;
    filter = {
      ...DEFAULT_IMAGE_FILTER,
      ...preset,
      type: filter.type,
      sort: filter.sort,
      aspectRatio: filter.aspectRatio,
    };
    els.filterMinW.value = String(preset.minWidth || "");
    els.filterMinH.value = String(preset.minHeight || "");
    els.filterMaxW.value = String(preset.maxWidth || "");
    els.filterMaxH.value = String(preset.maxHeight || "");
    els.filterHideSmall.checked = preset.hideSmall ?? DEFAULT_IMAGE_FILTER.hideSmall;
    syncAspectButtons();
    renderGrid();
  }

  function applyAspect(aspect) {
    filter.aspectRatio = aspect;
    syncAspectButtons();
    renderGrid();
  }

  function syncAspectButtons() {
    els.aspectBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.aspect === filter.aspectRatio);
    });
  }

  function clearHoverOpenTimer() {
    if (hoverOpenTimer) clearTimeout(hoverOpenTimer);
    hoverOpenTimer = null;
  }

  function clearHoverCloseTimer() {
    if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
    hoverCloseTimer = null;
  }

  function isInsidePreviewUI(target) {
    if (!target) return false;
    return Boolean(target.closest?.(".image-card, #lightbox-panel"));
  }

  function updatePointer(e) {
    lastPointer.x = e.clientX;
    lastPointer.y = e.clientY;
  }

  function onCardMouseMove(e) {
    updatePointer(e);
    if (hoverPreviewActive) positionHoverPreviewPanel();
  }

  /**
   * @param {{left: number, top: number, right: number, bottom: number}} a
   * @param {{left: number, top: number, right: number, bottom: number}} b
   */
  function rectsOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function resetPanelPosition() {
    els.lightboxPanel.style.left = "";
    els.lightboxPanel.style.top = "";
    els.lightboxPanel.style.transform = "";
  }

  function clampToViewport(left, top, width, height) {
    return {
      left: Math.max(
        VIEWPORT_MARGIN,
        Math.min(left, window.innerWidth - width - VIEWPORT_MARGIN)
      ),
      top: Math.max(
        VIEWPORT_MARGIN,
        Math.min(top, window.innerHeight - height - VIEWPORT_MARGIN)
      ),
    };
  }

  function makeRect(left, top, width, height) {
    return { left, top, right: left + width, bottom: top + height };
  }

  function getCursorRect() {
    const radius = 8;
    return {
      left: lastPointer.x - radius,
      top: lastPointer.y - radius,
      right: lastPointer.x + radius,
      bottom: lastPointer.y + radius,
    };
  }

  /**
   * @param {number} width
   * @param {number} height
   * @returns {Array<{left: number, top: number, side: string}>}
   */
  function getPlacementCandidates(width, height) {
    const x = lastPointer.x;
    const y = lastPointer.y;
    const gap = CURSOR_GAP;
    return [
      { side: "left", left: x - width - gap, top: y - height / 2 },
      { side: "right", left: x + gap, top: y - height / 2 },
      { side: "top", left: x - width / 2, top: y - height - gap },
      { side: "bottom", left: x - width / 2, top: y + gap },
      { side: "top-left", left: x - width - gap, top: y - height - gap },
      { side: "top-right", left: x + gap, top: y - height - gap },
      { side: "bottom-left", left: x - width - gap, top: y + gap },
      { side: "bottom-right", left: x + gap, top: y + gap },
    ];
  }

  /**
   * @param {number} left
   * @param {number} top
   * @param {number} width
   * @param {number} height
   */
  function scorePlacement(left, top, width, height) {
    const clamped = clampToViewport(left, top, width, height);
    const previewRect = makeRect(clamped.left, clamped.top, width, height);
    let score = 0;

    score += Math.abs(clamped.left - left) * 3;
    score += Math.abs(clamped.top - top) * 3;

    if (rectsOverlap(previewRect, getCursorRect())) score += 50_000;

    if (hoverCardEl) {
      const cardRect = hoverCardEl.getBoundingClientRect();
      if (rectsOverlap(previewRect, cardRect)) score += 100_000;
    }

    const centerX = clamped.left + width / 2;
    const centerY = clamped.top + height / 2;
    score += Math.hypot(centerX - lastPointer.x, centerY - lastPointer.y) * 0.05;

    return { score, left: clamped.left, top: clamped.top };
  }

  function positionHoverPreviewPanel() {
    const panel = els.lightboxPanel;
    const panelRect = panel.getBoundingClientRect();
    const width = panelRect.width || 268;
    const height = panelRect.height || 300;

    let best = { score: Infinity, left: VIEWPORT_MARGIN, top: VIEWPORT_MARGIN };

    for (const candidate of getPlacementCandidates(width, height)) {
      const result = scorePlacement(candidate.left, candidate.top, width, height);
      if (result.score < best.score) {
        best = result;
      }
    }

    panel.style.left = `${best.left}px`;
    panel.style.top = `${best.top}px`;
    panel.style.transform = "none";
  }

  function scheduleHoverPreview(url) {
    clearHoverOpenTimer();
    clearHoverCloseTimer();
    hoverOpenTimer = setTimeout(() => {
      hoverOpenTimer = null;
      showHoverPreview(url);
    }, HOVER_PREVIEW_DELAY);
  }

  function handleCardMouseLeave(e) {
    clearHoverOpenTimer();
    if (isInsidePreviewUI(e.relatedTarget)) return;
    if (e.relatedTarget?.closest?.(".image-card")) {
      return;
    }
    hoverCardEl = null;
    scheduleHoverClose();
  }

  function scheduleHoverClose() {
    if (!hoverPreviewActive) return;
    clearHoverCloseTimer();
    hoverCloseTimer = setTimeout(() => {
      hoverCloseTimer = null;
      closeLightbox();
    }, HOVER_CLOSE_DELAY);
  }

  function showHoverPreview(url) {
    const visible = getFiltered();
    const index = visible.findIndex((img) => img.url === url);
    if (index < 0) return;

    hoverPreviewActive = true;
    lightboxIndex = index;
    els.lightbox.classList.add("lightbox--hover");
    els.lightbox.classList.remove("hidden");
    els.lightbox.setAttribute("aria-hidden", "false");
    updateLightboxView(true);
    requestAnimationFrame(() => {
      positionHoverPreviewPanel();
    });
  }

  function openLightbox(url, { hover = false } = {}) {
    const visible = getFiltered();
    lightboxIndex = visible.findIndex((img) => img.url === url);
    if (lightboxIndex < 0) return;
    hoverPreviewActive = hover;
    els.lightbox.classList.toggle("lightbox--hover", hover);
    els.lightbox.classList.remove("hidden");
    els.lightbox.setAttribute("aria-hidden", "false");
    updateLightboxView(true);
  }

  function closeLightbox() {
    clearHoverOpenTimer();
    clearHoverCloseTimer();
    els.lightbox.classList.add("hidden");
    els.lightbox.classList.remove("lightbox--hover");
    els.lightbox.setAttribute("aria-hidden", "true");
    lightboxIndex = -1;
    hoverPreviewActive = false;
    hoverCardEl = null;
    resetPanelPosition();
  }

  function pinLightbox() {
    hoverPreviewActive = false;
    els.lightbox.classList.remove("lightbox--hover");
    resetPanelPosition();
  }

  function updateLightboxSelectBtn() {
    const img = getFiltered()[lightboxIndex];
    if (!img) return;
    const isSelected = selected.has(img.url);
    els.lightboxSelectBtn.textContent = isSelected ? "取消选中" : "选中";
    els.lightboxSelectBtn.classList.toggle("active", isSelected);
  }

  function updateLightboxView(resetImage = true) {
    const visible = getFiltered();
    const img = visible[lightboxIndex];
    if (!img) {
      closeLightbox();
      return;
    }

    if (resetImage) {
      els.lightboxImg.classList.remove("hidden");
      els.lightboxPlaceholder.classList.add("hidden");
      els.lightboxImg.src = img.url;
      els.lightboxImg.onerror = () => {
        els.lightboxImg.classList.add("hidden");
        els.lightboxPlaceholder.classList.remove("hidden");
      };
    }

    els.lightboxMeta.textContent = `${formatImageSize(img)} · ${formatAspectRatio(img)} · ${img.type}`;
    els.lightboxCounter.textContent = `${lightboxIndex + 1} / ${visible.length}`;
    els.lightboxPrev.disabled = lightboxIndex <= 0;
    els.lightboxNext.disabled = lightboxIndex >= visible.length - 1;
    updateLightboxSelectBtn();

    if (hoverPreviewActive) {
      requestAnimationFrame(() => positionHoverPreviewPanel());
    }
  }

  function stepLightbox(delta) {
    const visible = getFiltered();
    const next = lightboxIndex + delta;
    if (next < 0 || next >= visible.length) return;
    lightboxIndex = next;
    updateLightboxView(true);
  }

  async function extractImages(tab) {
    const response = await chrome.runtime.sendMessage({
      type: "EXTRACT_IMAGES",
      tabId: tab.id,
    });
    if (!response?.ok) throw new Error(response?.error || "图片提取失败");
    return response.data || [];
  }

  async function run() {
    if (loaded) {
      renderGrid();
      return;
    }

    showLoading();
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error("无法获取当前标签页");

      allImages = await extractImages(tab);
      pageTitle = sanitizeFilename(tab.title || "oneshare-images");
      loaded = true;

      els.imagesLoading.classList.add("hidden");
      els.imagesError.classList.add("hidden");
      els.imagesPanel.classList.remove("hidden");
      renderGrid();
    } catch (err) {
      showError(err.message || "图片提取失败");
    }
  }

  els.filterApplyBtn.addEventListener("click", () => {
    readFilterFromUI();
    renderGrid();
  });

  els.filterPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.filterPresetBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyPreset(btn.dataset.preset);
    });
  });

  els.aspectBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyAspect(btn.dataset.aspect);
    });
  });

  els.selectAllBtn.addEventListener("click", () => {
    getFiltered().forEach((img) => selected.add(img.url));
    renderGrid();
  });

  els.clearSelectBtn.addEventListener("click", () => {
    selected.clear();
    renderGrid();
  });

  els.copyUrlsBtn.addEventListener("click", async () => {
    const urls = getFiltered().filter((img) => selected.has(img.url)).map((i) => i.url);
    if (urls.length === 0) return;
    await navigator.clipboard.writeText(urls.join("\n"));
    els.copyUrlsBtn.textContent = "已复制";
    setTimeout(() => {
      els.copyUrlsBtn.textContent = "复制链接";
    }, 1200);
  });

  els.downloadSelectedBtn.addEventListener("click", async () => {
    const items = getFiltered().filter((img) => selected.has(img.url));
    if (items.length === 0) return;

    els.downloadSelectedBtn.disabled = true;
    els.downloadSelectedBtn.textContent = "下载中…";

    const response = await chrome.runtime.sendMessage({
      type: "DOWNLOAD_IMAGES",
      payload: {
        images: items,
        folder: `OneShare/${pageTitle}`,
      },
    });

    els.downloadSelectedBtn.disabled = false;
    updateStats();

    if (!response?.ok) {
      alert(response?.error || "下载失败");
      return;
    }

    els.downloadSelectedBtn.textContent = `已下载 ${response.count} 张`;
    setTimeout(updateStats, 1500);
  });

  els.imagesRescanBtn.addEventListener("click", () => {
    loaded = false;
    selected.clear();
    closeLightbox();
    run();
  });

  els.lightboxPanel.addEventListener("mouseenter", () => {
    clearHoverCloseTimer();
  });
  els.lightboxPanel.addEventListener("mouseleave", (e) => {
    if (isInsidePreviewUI(e.relatedTarget)) return;
    scheduleHoverClose();
  });

  els.lightboxClose.addEventListener("click", closeLightbox);
  els.lightboxBackdrop.addEventListener("click", () => {
    if (hoverPreviewActive) return;
    closeLightbox();
  });
  els.lightboxPrev.addEventListener("click", () => {
    pinLightbox();
    stepLightbox(-1);
  });
  els.lightboxNext.addEventListener("click", () => {
    pinLightbox();
    stepLightbox(1);
  });
  els.lightboxSelectBtn.addEventListener("click", () => {
    pinLightbox();
    const img = getFiltered()[lightboxIndex];
    if (!img) return;
    toggleSelect(img.url);
  });
  els.lightboxCopyBtn.addEventListener("click", async () => {
    pinLightbox();
    const img = getFiltered()[lightboxIndex];
    if (!img) return;
    await navigator.clipboard.writeText(img.url);
    els.lightboxCopyBtn.textContent = "已复制";
    setTimeout(() => {
      els.lightboxCopyBtn.textContent = "复制链接";
    }, 1200);
  });
  els.lightboxOpenBtn.addEventListener("click", () => {
    pinLightbox();
    const img = getFiltered()[lightboxIndex];
    if (!img) return;
    chrome.tabs.create({ url: img.url });
  });

  document.addEventListener("keydown", (e) => {
    if (els.lightbox.classList.contains("hidden")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") {
      pinLightbox();
      stepLightbox(-1);
    }
    if (e.key === "ArrowRight") {
      pinLightbox();
      stepLightbox(1);
    }
  });

  return { run, closeLightbox };
}
