const DEFAULT_SETTINGS = {
  enabled: true,
  cleanOverlays: true,
  forceOldReddit: false,
  rememberAdultChoice: true,
  hidePromos: true,
  showBadge: true
};

chrome.runtime.onInstalled.addListener(() => {
  syncExtensionState();
});

chrome.runtime.onStartup.addListener(() => {
  syncExtensionState();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && Object.keys(changes).some((key) => key in DEFAULT_SETTINGS)) {
    syncExtensionState();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "RR_GET_SETTINGS") {
    getSettings().then(sendResponse);
    return true;
  }

  if (message?.type === "RR_SYNC_NOW") {
    syncExtensionState().then(() => sendResponse({ ok: true }));
    return true;
  }

  return false;
});

syncExtensionState();

async function syncExtensionState() {
  const settings = await ensureSettings();

  await Promise.all([
    syncAdultCookie(settings),
    updateBadge(settings)
  ]);
}

async function ensureSettings() {
  const settings = await getSettings();
  const missingDefaults = Object.keys(DEFAULT_SETTINGS).some((key) => !(key in settings));

  if (missingDefaults) {
    await storageSet({ ...DEFAULT_SETTINGS, ...settings });
  }

  return { ...DEFAULT_SETTINGS, ...settings };
}

function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve({ ...DEFAULT_SETTINGS, ...items });
    });
  });
}

function storageSet(items) {
  return new Promise((resolve) => {
    chrome.storage.sync.set(items, resolve);
  });
}

async function syncAdultCookie(settings) {
  if (!chrome.cookies) {
    return;
  }

  if (settings.enabled && settings.rememberAdultChoice) {
    const expirationDate = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365;

    await setCookie({
      url: "https://www.reddit.com/",
      domain: ".reddit.com",
      name: "over18",
      value: "1",
      path: "/",
      expirationDate,
      sameSite: "lax"
    });

    return;
  }

  await Promise.all([
    removeCookie({ url: "https://www.reddit.com/", name: "over18" }),
    removeCookie({ url: "https://old.reddit.com/", name: "over18" })
  ]);
}

function setCookie(details) {
  return new Promise((resolve) => {
    chrome.cookies.set(details, resolve);
  });
}

function removeCookie(details) {
  return new Promise((resolve) => {
    chrome.cookies.remove(details, resolve);
  });
}

async function updateBadge(settings) {
  if (!chrome.action) {
    return;
  }

  if (!settings.showBadge) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }

  await chrome.action.setBadgeBackgroundColor({ color: settings.enabled ? "#14b8a6" : "#64748b" });
  await chrome.action.setBadgeText({ text: settings.enabled ? "ON" : "OFF" });
}
