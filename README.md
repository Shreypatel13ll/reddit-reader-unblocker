# Reddit Reader Unblocker

Manifest V3 browser extension for Chrome and Edge that removes Reddit reading interruptions, restores scrolling, and can redirect Reddit pages to `old.reddit.com`.

This is inspired by the public [`sixP-NaraKa/reddit-nsfw-unblocker`](https://github.com/sixP-NaraKa/reddit-nsfw-unblocker) extension, but this version adds a modern popup UI, settings, and an optional classic Reddit mode.

## Features

- Removes NSFW/login modal layers, blur overlays, and scroll locks on Reddit pages.
- Optionally opens Reddit pages on `old.reddit.com`.
- Stores a local `over18=1` Reddit cookie when the 18+ preference is enabled.
- Includes quick actions to clean the active tab or reopen it on old Reddit.
- Runs only on `reddit.com` and subdomains.

## Install

1. Open `chrome://extensions` or `edge://extensions`.
2. Turn on **Developer mode**.
3. Choose **Load unpacked**.
4. Select this folder: `E:\reddit unblocker`.

## Notes

- For adult users only. Follow your local laws and Reddit's terms.
- This only affects public pages your browser can already load. It does not bypass server-side restrictions, private communities, deleted posts, or content removed by Reddit.
- If Reddit changes its UI selectors, update `src/content.js`.
