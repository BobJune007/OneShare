/**
 * 从当前页面提取图片资源（自包含，供 executeScript 注入）。
 */
(function extractImages() {
  /** @type {Map<string, {url: string, width: number, height: number, type: string, source: string}>} */
  const images = new Map();

  function guessType(url) {
    const path = (url || "").split("?")[0].split("#")[0].toLowerCase();
    if (path.endsWith(".png")) return "png";
    if (path.endsWith(".webp")) return "webp";
    if (path.endsWith(".gif")) return "gif";
    if (path.endsWith(".svg")) return "svg";
    if (path.endsWith(".avif")) return "avif";
    if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "jpg";
    if (url.startsWith("data:image/")) {
      const m = url.match(/^data:image\/([a-z0-9+.-]+)/i);
      return m ? m[1].replace("jpeg", "jpg") : "unknown";
    }
    return "unknown";
  }

  function bestFromSrcset(srcset) {
    if (!srcset) return null;
    let best = null;
    for (const part of srcset.split(",")) {
      const chunk = part.trim();
      if (!chunk) continue;
      const bits = chunk.split(/\s+/);
      const candidate = bits[0];
      let size = 0;
      if (bits[1]) {
        if (bits[1].endsWith("w")) size = parseInt(bits[1], 10) || 0;
        if (bits[1].endsWith("x")) size = Math.round(parseFloat(bits[1]) * 1000) || 0;
      }
      if (!best || size > best.size) best = { url: candidate, size };
    }
    return best?.url || null;
  }

  function normalizeUrl(raw) {
    if (!raw || raw.startsWith("javascript:") || raw.startsWith("blob:")) return null;
    try {
      return new URL(raw, location.href).href;
    } catch {
      return null;
    }
  }

  function addImage(rawUrl, width, height, source) {
    const url = normalizeUrl(rawUrl);
    if (!url) return;

    const w = Math.max(0, Math.round(width || 0));
    const h = Math.max(0, Math.round(height || 0));
    const type = guessType(url);
    const existing = images.get(url);

    if (!existing || w * h > existing.width * existing.height) {
      images.set(url, { url, width: w, height: h, type, source });
    }
  }

  function metaContent(name) {
    const el = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
    return el ? (el.getAttribute("content") || "").trim() : "";
  }

  // <img>
  document.querySelectorAll("img").forEach((img) => {
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    const src = img.currentSrc || img.src;
    addImage(src, w, h, "img");

    for (const attr of ["data-src", "data-original", "data-lazy-src", "data-url"]) {
      const lazy = img.getAttribute(attr);
      if (lazy) addImage(lazy, w, h, "img-lazy");
    }

    const srcset = img.getAttribute("srcset");
    const best = bestFromSrcset(srcset);
    if (best) addImage(best, w, h, "img-srcset");
  });

  // <picture>
  document.querySelectorAll("picture source[srcset], picture source[src]").forEach((source) => {
    const srcset = source.getAttribute("srcset");
    const src = source.getAttribute("src");
    const picked = bestFromSrcset(srcset) || src;
    addImage(picked, 0, 0, "picture");
  });

  // <video poster>
  document.querySelectorAll("video[poster]").forEach((video) => {
    addImage(video.getAttribute("poster"), video.videoWidth, video.videoHeight, "video-poster");
  });

  // og / twitter image
  for (const key of ["og:image", "og:image:url", "twitter:image"]) {
    const content = metaContent(key);
    if (content) addImage(content, 0, 0, "meta");
  }

  // 可见元素的 background-image（限量扫描，避免过重）
  const bgNodes = document.querySelectorAll(
    "main, article, [role='main'], section, div, figure, a, span"
  );
  const limit = Math.min(bgNodes.length, 400);
  for (let i = 0; i < limit; i += 1) {
    const el = bgNodes[i];
    const rect = el.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) continue;
    const style = getComputedStyle(el);
    const bg = style.backgroundImage;
    if (!bg || bg === "none") continue;
    const matches = bg.match(/url\((['"]?)(.*?)\1\)/g);
    if (!matches) continue;
    for (const m of matches) {
      const inner = m.replace(/^url\((['"]?)/, "").replace(/(['"]?)\)$/, "");
      addImage(inner, rect.width, rect.height, "background");
    }
  }

  return Array.from(images.values()).sort((a, b) => b.width * b.height - a.width * a.height);
})();
