# Reddit Reader Unblocker

Manifest V3 browser extension for Chrome and Microsoft Edge that removes common Reddit reading interruptions, restores page scrolling, and can open supported Reddit pages with the classic `old.reddit.com` layout.

This project is inspired by [`sixP-NaraKa/reddit-nsfw-unblocker`](https://github.com/sixP-NaraKa/reddit-nsfw-unblocker), but adds a modern popup UI, saved settings, a badge, and optional old Reddit redirect mode.

Repository:

```text
https://github.com/Shreypatel13ll/reddit-reader-unblocker
```

## Features

- Removes supported Reddit modal layers, blur overlays, and scroll locks.
- Optionally redirects supported Reddit pages to `old.reddit.com`.
- Saves a local `over18=1` Reddit preference cookie when enabled.
- Includes popup toggles for cleanup, classic Reddit mode, adult preference, promo cleanup, and extension state.
- Includes quick popup actions for cleaning the current tab and opening the current page on old Reddit.
- Runs only on `reddit.com` and Reddit subdomains.

## Install From GitHub

This extension is not published on the Chrome Web Store. Install it manually from GitHub:

1. Open the GitHub repo:

   ```text
   https://github.com/Shreypatel13ll/reddit-reader-unblocker
   ```

2. Click **Code** > **Download ZIP**.
3. Extract the ZIP somewhere permanent, for example:

   ```text
   C:\Extensions\reddit-reader-unblocker
   ```

4. Open Chrome or Edge extensions:

   ```text
   chrome://extensions
   edge://extensions
   ```

5. Turn on **Developer mode**.
6. Click **Load unpacked**.
7. Select the extracted folder that contains `manifest.json`.

## Install With Git

If you use Git, clone the repo and load the cloned folder:

```bash
git clone https://github.com/Shreypatel13ll/reddit-reader-unblocker.git
```

Then open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the cloned folder.

## Update

Manual install does not auto-update.

To update from GitHub ZIP:

1. Download the latest ZIP from GitHub again.
2. Extract it over your old extension folder, or replace the old folder.
3. Open `chrome://extensions` or `edge://extensions`.
4. Click the reload button on the Reddit Reader Unblocker extension card.

To update with Git:

```bash
git pull
```

Then reload the extension from the browser extensions page.

## How It Works

- `src/content.js` runs on Reddit pages and removes supported client-side overlays, blur layers, promo prompts, and scroll locks.
- `src/background.js` stores settings, manages the extension badge, and sets or removes the local `over18` preference cookie.
- `popup/` contains the extension popup UI and settings controls.
- `icons/` contains the browser extension icons.

## Permissions

- `storage`: saves extension settings.
- `cookies`: sets or removes Reddit's local `over18` preference cookie when that option is enabled or disabled.
- `activeTab`: lets the popup clean the current Reddit tab.
- `reddit.com` host permissions: allow the content script to run only on Reddit pages.

## Free Distribution Options

- **GitHub source ZIP**: free and already supported. Users manually download, extract, and use **Load unpacked**.
- **GitHub Releases**: free. You can attach a prepared ZIP release so users do not need to clone the repo.
- **Microsoft Edge Add-ons**: Microsoft says registration and extension submission are free, but review is still required.
- **Firefox Add-ons**: Mozilla add-on submission is available with a Mozilla account, but this extension should be tested and may need Firefox compatibility changes before submission.

Chrome Web Store publishing is not included here because Google requires Chrome Web Store developer registration and review.

## Limitations

- This only changes public pages locally in your browser.
- It does not unlock private communities, deleted posts, removed content, paid content, or server-side restrictions.
- Reddit can change selectors at any time. If cleanup stops working, update `src/content.js`.
- Manual install shows Chrome/Edge developer-mode warnings. That is normal for unpacked extensions.

## Troubleshooting

- If the extension does not appear, make sure you selected the folder that contains `manifest.json`.
- If changes do not apply, reload the extension on `chrome://extensions` or `edge://extensions`, then refresh the Reddit tab.
- If old Reddit redirect loops or affects a page you do not want redirected, turn off **Classic Reddit** in the popup.
- If the badge or settings look stale, close and reopen the popup after reloading the extension.

## Notes

- For adult users only.
- Follow your local laws and Reddit's terms.
- Use responsibly on pages your browser can already access.
