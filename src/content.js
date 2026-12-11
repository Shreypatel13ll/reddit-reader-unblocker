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

const POST_BLUR_STYLES = `
  :host([reason="nsfw"]) .inner.blurred:has(> slot[name="revealed"]) {
    filter: none !important;
    background: transparent !important;
    pointer-events: auto !important;
  }

  :host([reason="nsfw"]) .outer:has(slot[name="revealed"]) :is(.overlay, .bg-scrim) {
    display: none !important;
  }

  :host([reason="nsfw"][is-richtext-content]) .outer:has(slot[name="revealed"]) {
    height: auto !important;
  }
`;

const BLUR_DIALOG_SELECTOR = [
  ".dialog-open > .dialog-overlay-blur",
  ".dialog-open > [part='overlay'][class*='blur']"
].join(",");

let settings = { ...DEFAULT_SETTINGS };
let observer = null;
let styleElement = null;
let postBlurStyles = null;
let waitingForPostShadowRoots = false;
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
  }

  startPageWatcher();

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

  postBlurStyles ??= new CSSStyleSheet();
  postBlurStyles.replaceSync(POST_BLUR_STYLES);
}

function removeBlockingStyles() {
  styleElement?.remove();
  styleElement = null;
  postBlurStyles?.replaceSync("");
  waitingForPostShadowRoots = false;
}

function startObserver() {
  if (observer || !document.documentElement) {
    return;
  }

  observer = new MutationObserver(queueCleanup);
  observer.observe(document.documentElement, {
    attributeFilter: ["reason", "slot", "open"],
    childList: true,
    subtree: true
  });
}

function stopObserver() {
  observer?.disconnect();
  observer = null;
}

function startPageWatcher() {
  window.setInterval(() => {
    if (!settings.enabled) {
      return;
    }

    if (location.href === lastUrl) {
      if (!settings.cleanOverlays) {
        return;
      }

      // Reddit can attach the shadow root without changing the document DOM.
      if (waitingForPostShadowRoots) {
        clearPostBlur();
      }

      // Dialogs open by toggling a class inside a shadow root, which the
      // document MutationObserver cannot see.
      removeBlurDialogs();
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
  clearPostBlur();
  unlockScrolling();
}

function clearPostBlur() {
  // The document stylesheet cannot reach Reddit's shadow DOM.
  waitingForPostShadowRoots = false;
  const containers = document.querySelectorAll("shreddit-blurred-container[reason='nsfw']:has(> [slot='revealed'])");
  for (const container of containers) {
    const root = container.shadowRoot;
    if (!root) {
      waitingForPostShadowRoots = true;
    } else if (!root.adoptedStyleSheets.includes(postBlurStyles)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, postBlurStyles];
    }
  }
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

  forEachShadowRoot(document, (root) => {
    if (removeBlurDialogHost(root)) {
      return false;
    }

    removeShadowBlockers(root);
    return true;
  });
}

function removeBlurDialogs() {
  let removed = false;
  forEachShadowRoot(document, (root) => {
    if (removeBlurDialogHost(root)) {
      removed = true;
      return false;
    }
    return true;
  });

  if (removed) {
    unlockScrolling();
  }
}

// Reddit's blocking dialogs render `<div part="base" class="dialog dialog-open">`
// with a blurred overlay inside a web component's shadow root, so the host has
// to go: hiding the inner div would just be re-rendered by the component.
function removeBlurDialogHost(root) {
  if (!root.querySelector(BLUR_DIALOG_SELECTOR)) {
    return false;
  }

  root.host.remove();
  return true;
}

// Walks every shadow root, including ones nested inside other shadow roots.
// The callback returns false to skip descending into a root it removed.
function forEachShadowRoot(root, callback) {
  for (const node of root.querySelectorAll("*")) {
    if (node.shadowRoot && callback(node.shadowRoot) !== false) {
      forEachShadowRoot(node.shadowRoot, callback);
    }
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
