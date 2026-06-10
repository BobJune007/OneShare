/**
 * Injected into the active tab to extract page metadata.
 * Must be self-contained (no imports) because it runs via executeScript.
 */
(function extractPageData() {
  function metaContent(selector) {
    const el = document.querySelector(selector);
    return el ? (el.getAttribute("content") || "").trim() : "";
  }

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
    return (
      getMeta("og:title") ||
      getMeta("twitter:title") ||
      document.title ||
      ""
    ).trim();
  }

  function getDescription() {
    return (
      getMeta("og:description") ||
      getMeta("twitter:description") ||
      getMeta("description") ||
      ""
    ).trim();
  }

  function collectTextFrom(root) {
    if (!root) return "";
    const clone = root.cloneNode(true);
    clone
      .querySelectorAll(
        "script, style, nav, header, footer, aside, noscript, svg, button, form, [aria-hidden='true']"
      )
      .forEach((el) => el.remove());

    const paragraphs = Array.from(clone.querySelectorAll("p, li, h2, h3"))
      .map((el) => (el.textContent || "").replace(/\s+/g, " ").trim())
      .filter((t) => t.length > 20);

    if (paragraphs.length > 0) {
      return paragraphs.slice(0, 3).join(" ");
    }

    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function getExcerpt() {
    const candidates = [
      document.querySelector("article"),
      document.querySelector("main"),
      document.querySelector('[role="main"]'),
      document.querySelector(".post-content"),
      document.querySelector(".article-content"),
      document.querySelector("#content"),
    ].filter(Boolean);

    for (const node of candidates) {
      const text = collectTextFrom(node);
      if (text.length > 80) return text.slice(0, 500);
    }

    const bodyText = collectTextFrom(document.body);
    return bodyText.slice(0, 500);
  }

  return {
    url: location.href,
    title: getTitle(),
    description: getDescription(),
    siteName: getSiteName(),
    excerpt: getExcerpt(),
  };
})();
