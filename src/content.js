const DEFAULT_SETTINGS = {
  enabled: true,
  cleanOverlays: true,
  forceOldReddit: false,
  rememberAdultChoice: true,
  hidePromos: true,
  showBadge: true
};

const REDDIT_HOSTS = new Set([
  "reddit.com",
  "www.reddit.com",
  "new.reddit.com",
  "sh.reddit.com",
  "m.reddit.com",
  "old.reddit.com"
]);

const REDIRECT_EXCLUDED_PATHS = [
  "/account",
  "/appeals",
  "/api",
  "/chat",
  "/help",
  "/login",
  "/media",
  "/poll",
  "/prefs",
  "/register",
  "/settings",
  "/svc"
];

const REMOVE_SELECTORS = [
  "#nsfw-qr-dialog",
  "#blocking-modal",
  "#configured-xpromo-blocking_xpromo_nsfw_blocking",
  "#configured-xpromo-blocking_xpromo_nsfw_blocking_desktop",
  "#configured-xpromo-blocking_xpromo_nsfw_blocking_desktop_cms",
  "[id^='configured-xpromo-max_nsfw_blocking']",
  "[dialog-id^='configured-xpromo-'][dialog-id*='nsfw_blocking']",
  "rpl-dialog[dialog-id*='nsfw_blocking']",
  "#nsfw-desktop-auth-blocking-modal-overlay-element",
  "#nsfw-desktop-auth-blocking-modal-dialog",
  "#nsfw-desktop-auth-blocking-modal",
  "#configured-xpromo-unrated_block",
  "shreddit-experience-tree[experience='xpromo_nsfw_blocking']",
  "shreddit-experience-tree[experience='xpromo_nsfw_blocking_desktop']",
  "shreddit-experience-tree[experience='xpromo_unrated_block']",
  "[data-testid='nsfw-warning']",
  "[data-testid='blocking-modal']",
  "[aria-label='NSFW'] + shreddit-async-loader"
];

const PROMO_SELECTORS = [
  "#credential_picker_container",
  "[id^='google-one-tap']",
  "shreddit-experience-tree[experience*='xpromo']",
  "xpromo-nsfw-blocking-container"
];

let settings = { ...DEFAULT_SETTINGS };
let observer = null;
let styleElement = null;
let cleanupQueued = false;
let lastUrl = location.href;

boot();

async function boot() {
  if (!isSupportedRedditHost(location.hostname)) {
    return;
  }

  settings = await readSettings();

  if (!settings.enabled) {
    return;
  }

  if (maybeRedirectToOldReddit()) {
    return;
  }

  if (!document.documentElement) {
    await new Promise((resolve) => {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  if (settings.cleanOverlays) {
    installBlockingStyles();
    queueCleanup();
    startObserver();
    startUrlWatcher();
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync") {
      return;
    }

    const changedSettings = Object.keys(changes).some((key) => key in DEFAULT_SETTINGS);
    if (!changedSettings) {
      return;
    }

    settings = Object.keys(DEFAULT_SETTINGS).reduce((nextSettings, key) => {
      nextSettings[key] = changes[key]?.newValue ?? settings[key] ?? DEFAULT_SETTINGS[key];
      return nextSettings;
    }, {});

    if (settings.enabled && maybeRedirectToOldReddit()) {
      return;
    }

    if (!settings.enabled || !settings.cleanOverlays) {
      stopObserver();
      removeBlockingStyles();
      return;
    }

    installBlockingStyles();
    queueCleanup();
    startObserver();
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "RR_CLEAN_NOW") {
      runCleanup();
      sendResponse({ ok: true });
      return true;
    }

    if (message?.type === "RR_OPEN_OLD_REDDIT") {
      const target = getOldRedditUrl();
      sendResponse({ ok: Boolean(target), url: target });
      return true;
    }

    return false;
  });
}

function readSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve({ ...DEFAULT_SETTINGS, ...items });
    });
  });
}

function isSupportedRedditHost(hostname) {
  return REDDIT_HOSTS.has(hostname.toLowerCase());
}

function maybeRedirectToOldReddit() {
  if (!settings.forceOldReddit) {
    return false;
  }

  const target = getOldRedditUrl();
  if (!target || target === location.href) {
    return false;
  }

  location.replace(target);
  return true;
}

function getOldRedditUrl() {
  const current = new URL(location.href);

  if (current.hostname === "old.reddit.com" || !isSupportedRedditHost(current.hostname)) {
    return null;
  }

  const path = current.pathname.toLowerCase();
  if (REDIRECT_EXCLUDED_PATHS.some((excludedPath) => path === excludedPath || path.startsWith(`${excludedPath}/`))) {
    return null;
  }

  current.hostname = "old.reddit.com";
  return current.toString();
}

function installBlockingStyles() {
  if (!document.documentElement || styleElement || !settings.cleanOverlays) {
    return;
  }

  styleElement = document.createElement("style");
  styleElement.id = "reddit-reader-unblocker-style";
  styleElement.textContent = `
    html, body {
      overflow: auto !important;
    }

    body.rpl-scroll-lock {
      overflow: auto !important;
      position: static !important;
    }

    /* Reddit can leave an empty blur layer next to the modal. */
    body > div:empty[style*='filter:' i][style*='blur(' i],
    ${REMOVE_SELECTORS.join(",\n    ")} {
      display: none !important;
      pointer-events: none !important;
      visibility: hidden !important;
    }
  `;
  document.documentElement.appendChild(styleElement);
}

function removeBlockingStyles() {
  styleElement?.remove();
  styleElement = null;
}

function startObserver() {
  if (observer || !document.documentElement) {
    return;
  }

  observer = new MutationObserver(queueCleanup);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
}

function stopObserver() {
  observer?.disconnect();
  observer = null;
}

function startUrlWatcher() {
  window.setInterval(() => {
    if (location.href === lastUrl) {
      return;
    }

    lastUrl = location.href;

    if (maybeRedirectToOldReddit()) {
      return;
    }

    queueCleanup();
  }, 700);
}

function queueCleanup() {
  if (cleanupQueued || !settings.enabled || !settings.cleanOverlays) {
    return;
  }

  cleanupQueued = true;
  requestAnimationFrame(() => {
    cleanupQueued = false;
    runCleanup();
  });
}

function runCleanup() {
  if (!settings.enabled || !settings.cleanOverlays) {
    return;
  }

  removeNodes(REMOVE_SELECTORS);

  if (settings.hidePromos) {
    cleanPromos();
  }

  cleanShadowPrompts();
  unlockScrolling();
}

function removeNodes(selectors) {
  for (const selector of selectors) {
    for (const node of document.querySelectorAll(selector)) {
      node.remove();
    }
  }
}

function cleanPromos() {
  for (const selector of PROMO_SELECTORS) {
    for (const node of document.querySelectorAll(selector)) {
      if (node.tagName.toLowerCase() === "xpromo-nsfw-blocking-container") {
        cleanXpromoContainer(node);
      } else {
        node.remove();
      }
    }
  }
}

function cleanShadowPrompts() {
  for (const container of document.querySelectorAll("xpromo-nsfw-blocking-container")) {
    cleanXpromoContainer(container);
  }

  for (const node of document.querySelectorAll("*")) {
    if (!node.shadowRoot) {
      continue;
    }

    removeShadowBlockers(node.shadowRoot);
  }
}

function cleanXpromoContainer(container) {
  const root = container.shadowRoot;
  if (!root) {
    return;
  }

  removeShadowBlockers(root);

  for (const layer of root.querySelectorAll(".prompt, .bg-scrim, .overlay")) {
    layer.remove();
  }
}

function removeShadowBlockers(root) {
  const blockers = root.querySelectorAll([
    "[dialog-id^='configured-xpromo-'][dialog-id*='nsfw_blocking']",
    "rpl-dialog[dialog-id*='nsfw_blocking']",
    "[id*='blocking']",
    "[id*='nsfw']",
    "[class*='blocking']",
    "[class*='nsfw']",
    "[class*='xpromo']",
    "dialog",
    "[role='dialog']"
  ].join(","));

  for (const blocker of blockers) {
    blocker.remove();
  }
}

function unlockScrolling() {
  const body = document.body;
  const documentElement = document.documentElement;

  documentElement?.style.removeProperty("overflow");
  documentElement?.style.removeProperty("position");

  if (!body) {
    return;
  }

  body.classList.remove("rpl-scroll-lock", "scroll-disabled", "overflow-hidden", "modal-open");
  body.style.removeProperty("overflow");
  body.style.removeProperty("position");
  body.style.removeProperty("top");
  body.style.removeProperty("width");
}
