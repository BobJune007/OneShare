/**
 * 提取网页文本与图片信息，供 AI 总结使用。
 */
(function extractSummaryData() {
  function getMeta(name) {
    const el = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    return el ? (el.getAttribute("content") || "").trim() : "";
  }

  function getSiteName() {
    return (
      getMeta("og:site_name") ||
      getMeta("application-name") ||
      location.hostname.replace(/^www\./, "")
    );
  }

  function getTitle() {
    return (getMeta("og:title") || getMeta("twitter:title") || document.title || "").trim();
  }

  function getDescription() {
    return (
      getMeta("og:description") ||
      getMeta("twitter:description") ||
      getMeta("description") ||
      ""
    ).trim();
  }

  function collectReadableText(root) {
    if (!root) return "";
    const clone = root.cloneNode(true);
    clone
      .querySelectorAll(
        "script, style, nav, header, footer, aside, noscript, svg, button, form, [aria-hidden='true'], .ad, .ads, .comment, .comments"
      )
      .forEach((el) => el.remove());

    const blocks = Array.from(clone.querySelectorAll("h1, h2, h3, h4, p, li, blockquote, pre"))
      .map((el) => (el.textContent || "").replace(/\s+/g, " ").trim())
      .filter((t) => t.length > 12);

    if (blocks.length > 0) return blocks.join("\n");
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function getMainText() {
    const candidates = [
      document.querySelector("article"),
      document.querySelector("main"),
      document.querySelector('[role="main"]'),
      document.querySelector(".post-content"),
      document.querySelector(".article-content"),
      document.querySelector("#content"),
    ].filter(Boolean);

    for (const node of candidates) {
      const text = collectReadableText(node);
      if (text.length > 120) return text.slice(0, 8000);
    }

    return collectReadableText(document.body).slice(0, 8000);
  }

  function getHeadings() {
    const headings = Array.from(document.querySelectorAll("h1, h2, h3"))
      .map((el) => (el.textContent || "").replace(/\s+/g, " ").trim())
      .filter((t) => t.length > 2 && t.length < 120);
    return [...new Set(headings)].slice(0, 12);
  }

  function getImages() {
    const images = [];
    const seen = new Set();

    document.querySelectorAll("img").forEach((img) => {
      const src = img.currentSrc || img.src || img.getAttribute("data-src") || "";
      if (!src || src.startsWith("data:") || src.startsWith("blob:")) return;
      try {
        const url = new URL(src, location.href).href;
        if (seen.has(url)) return;
        seen.add(url);
        const w = img.naturalWidth || img.width || 0;
        const h = img.naturalHeight || img.height || 0;
        if (w > 0 && h > 0 && (w < 80 || h < 80)) return;
        images.push({
          url,
          alt: (img.alt || "").trim(),
          width: w,
          height: h,
        });
      } catch {
        // skip invalid url
      }
    });

    return images
      .sort((a, b) => b.width * b.height - a.width * a.height)
      .slice(0, 10);
  }

  return {
    url: location.href,
    title: getTitle(),
    description: getDescription(),
    siteName: getSiteName(),
    text: getMainText(),
    headings: getHeadings(),
    images: getImages(),
  };
})();
