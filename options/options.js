const DEFAULTS = {
  apiKey: "",
  apiBaseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
};

const form = document.getElementById("settings-form");
const apiKeyInput = document.getElementById("api-key");
const apiBaseUrlInput = document.getElementById("api-base-url");
const modelInput = document.getElementById("model");
const clearBtn = document.getElementById("clear-btn");
const statusEl = document.getElementById("status");

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

async function loadSettings() {
  const stored = await chrome.storage.local.get([
    "apiKey",
    "apiBaseUrl",
    "model",
  ]);
  apiKeyInput.value = stored.apiKey || DEFAULTS.apiKey;
  apiBaseUrlInput.value = stored.apiBaseUrl || DEFAULTS.apiBaseUrl;
  modelInput.value = stored.model || DEFAULTS.model;
}

async function requestAPIPermission(baseUrl) {
  try {
    const origin = new URL(baseUrl.replace(/\/$/, "") + "/").origin + "/*";
    const has = await chrome.permissions.contains({ origins: [origin] });
    if (!has) {
      const granted = await chrome.permissions.request({ origins: [origin] });
      return granted;
    }
    return true;
  } catch {
    return false;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const apiKey = apiKeyInput.value.trim();
  const apiBaseUrl = (apiBaseUrlInput.value.trim() || DEFAULTS.apiBaseUrl).replace(
    /\/$/,
    ""
  );
  const model = modelInput.value.trim() || DEFAULTS.model;

  if (apiKey) {
    const granted = await requestAPIPermission(apiBaseUrl);
    if (!granted) {
      setStatus("需要授权访问 API 域名才能保存 AI 配置", true);
      return;
    }
  }

  await chrome.storage.local.set({ apiKey, apiBaseUrl, model });
  setStatus("设置已保存");
});

clearBtn.addEventListener("click", async () => {
  await chrome.storage.local.set({
    apiKey: "",
    apiBaseUrl: DEFAULTS.apiBaseUrl,
    model: DEFAULTS.model,
  });
  apiKeyInput.value = "";
  apiBaseUrlInput.value = DEFAULTS.apiBaseUrl;
  modelInput.value = DEFAULTS.model;
  setStatus("已清除 AI 配置，将使用本地模板");
});

loadSettings();
