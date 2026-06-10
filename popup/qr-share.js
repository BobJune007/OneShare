import { cleanShareUrl } from "../lib/page-data.js";

const RESTRICTED_PREFIXES = [
  "chrome://",
  "chrome-extension:",
  "edge:",
  "about:",
  "devtools:",
  "chrome-untrusted:",
];

/**
 * @param {string} url
 */
function isRestrictedUrl(url) {
  if (!url) return true;
  if (RESTRICTED_PREFIXES.some((p) => url.startsWith(p))) return true;
  if (url.endsWith(".pdf") || url.includes(".pdf?")) return true;
  return false;
}

/**
 * @param {object} els
 */
export function initQrShare(els) {
  let currentUrl = "";

  async function getShareUrl() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) throw new Error("无法获取当前页面链接");
    if (isRestrictedUrl(tab.url)) {
      throw new Error("当前页面不支持生成分享链接");
    }
    const url = cleanShareUrl(tab.url);
    if (!url) throw new Error("当前页面链接无效");
    return url;
  }

  function renderQR(url) {
    const host = els.qrCanvasHost;
    host.innerHTML = "";
    const QR = window.QRCode;
    new QR(host, {
      text: url,
      width: 200,
      height: 200,
      colorDark: "#1a1a1a",
      colorLight: "#ffffff",
      correctLevel: QR.CorrectLevel.M,
    });
  }

  function showToast(message) {
    els.qrToast.textContent = message;
    els.qrToast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.qrToast.classList.add("hidden");
    }, 1600);
  }

  function close() {
    els.qrModal.classList.add("hidden");
    els.qrModal.setAttribute("aria-hidden", "true");
    els.qrCanvasHost.innerHTML = "";
    els.qrToast.classList.add("hidden");
  }

  async function open() {
    els.qrModal.classList.remove("hidden");
    els.qrModal.setAttribute("aria-hidden", "false");
    els.qrLoading.classList.remove("hidden");
    els.qrError.classList.add("hidden");
    els.qrBody.classList.add("hidden");
    els.qrToast.classList.add("hidden");
    els.qrCanvasHost.innerHTML = "";

    try {
      currentUrl = await getShareUrl();
      els.qrUrl.textContent = currentUrl;
      els.qrUrl.title = currentUrl;
      renderQR(currentUrl);
      els.qrLoading.classList.add("hidden");
      els.qrBody.classList.remove("hidden");
    } catch (err) {
      els.qrLoading.classList.add("hidden");
      els.qrError.classList.remove("hidden");
      els.qrErrorText.textContent = err.message || "生成失败";
    }
  }

  els.qrBtn.addEventListener("click", open);
  els.qrClose.addEventListener("click", close);
  els.qrBackdrop.addEventListener("click", close);

  els.qrCopyBtn.addEventListener("click", async () => {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      showToast("链接已复制");
    } catch {
      showToast("复制失败");
    }
  });

  els.qrDownloadBtn.addEventListener("click", () => {
    const img = els.qrCanvasHost.querySelector("img");
    const canvas = els.qrCanvasHost.querySelector("canvas");
    const dataUrl = img?.src || canvas?.toDataURL("image/png");
    if (!dataUrl) return;

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "oneshare-qr.png";
    link.click();
    showToast("二维码已保存");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.qrModal.classList.contains("hidden")) {
      close();
    }
  });

  return { open, close };
}
