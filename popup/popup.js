const DEFAULT_SETTINGS = {
  enabled: true,
  cleanOverlays: true,
  forceOldReddit: false,
  rememberAdultChoice: true,
  hidePromos: true,
  showBadge: true
};

const settingInputs = Array.from(document.querySelectorAll("[data-setting]"));
const statusPill = document.getElementById("statusPill");
const tabStatus = document.getElementById("tabStatus");
const cleanNowButton = document.getElementById("cleanNow");
const openOldButton = document.getElementById("openOld");

let settings = { ...DEFAULT_SETTINGS };
let activeTab = null;

document.addEventListener("DOMContentLoaded", init);

async function init() {
  settings = await getSettings();
  activeTab = await getActiveTab();

  renderSettings();
  renderTabStatus();
  wireEvents();
}

function wireEvents() {
  for (const input of settingInputs) {
    input.addEventListener("change", async () => {
      const key = input.dataset.setting;
      settings[key] = input.checked;
      await chrome.storage.sync.set({ [key]: input.checked });
      await sendRuntimeMessage({ type: "RR_SYNC_NOW" });
      renderSettings();
      renderTabStatus();
    });
  }

  cleanNowButton.addEventListener("click", async () => {
    await sendTabMessage({ type: "RR_CLEAN_NOW" });
    flashButton(cleanNowButton, "Cleaned");
  });

  openOldButton.addEventListener("click", async () => {
    if (!activeTab?.id || !isRedditUrl(activeTab.url)) {
      return;
    }

    const url = toOldRedditUrl(activeTab.url);
    if (url) {
      await chrome.tabs.update(activeTab.id, { url });
      window.close();
    }
  });
}

function renderSettings() {
  for (const input of settingInputs) {
    input.checked = Boolean(settings[input.dataset.setting]);
  }

  statusPill.textContent = settings.enabled ? "ON" : "OFF";
  statusPill.classList.toggle("off", !settings.enabled);
}

function renderTabStatus() {
  const onReddit = isRedditUrl(activeTab?.url);
  tabStatus.textContent = onReddit ? "Ready on this Reddit tab" : "Open a Reddit tab to use actions";
  cleanNowButton.disabled = !onReddit || !settings.enabled || !settings.cleanOverlays;
  openOldButton.disabled = !onReddit || activeTab?.url?.includes("://old.reddit.com/");
}

function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve({ ...DEFAULT_SETTINGS, ...items });
    });
  });
}

function getActiveTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs[0] ?? null);
    });
  });
}

function sendRuntimeMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      resolve(response);
    });
  });
}

function sendTabMessage(message) {
  return new Promise((resolve) => {
    if (!activeTab?.id) {
      resolve(null);
      return;
    }

    chrome.tabs.sendMessage(activeTab.id, message, (response) => {
      resolve(response);
    });
  });
}

function flashButton(button, label) {
  const original = button.innerHTML;
  button.textContent = label;
  window.setTimeout(() => {
    button.innerHTML = original;
  }, 900);
}

function isRedditUrl(url) {
  if (!url) {
    return false;
  }

  try {
    const { hostname } = new URL(url);
    return hostname === "reddit.com" || hostname.endsWith(".reddit.com");
  } catch {
    return false;
  }
}

function toOldRedditUrl(url) {
  try {
    const nextUrl = new URL(url);
    if (!isRedditUrl(url) || nextUrl.hostname === "old.reddit.com") {
      return null;
    }

    nextUrl.hostname = "old.reddit.com";
    return nextUrl.toString();
  } catch {
    return null;
  }
}
