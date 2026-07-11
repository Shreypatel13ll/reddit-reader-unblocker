# Store Submission Draft

## Important Review Risk

This extension is likely to face Chrome Web Store / Edge Add-ons review risk because it removes Reddit login and adult-content prompts. If you submit it, be transparent in the listing, mark it as mature where available, and do not claim that it bypasses private, paid, deleted, restricted, or server-side content.

## Package

Upload:

```text
E:\reddit unblocker\reddit-reader-unblocker.zip
```

The ZIP has `manifest.json` at the root.

## Listing Assets

Use these local files in the Chrome Web Store listing:

```text
E:\reddit unblocker\icons\icon128.png
E:\reddit unblocker\store-assets\screenshot-1280x800.png
E:\reddit unblocker\store-assets\small-promo-440x280.png
```

## Chrome Web Store

Dashboard:

```text
https://chrome.google.com/webstore/devconsole/
```

Official upload flow:

1. Register or sign into your Chrome Web Store developer account.
2. Click **Add new item**.
3. Upload `reddit-reader-unblocker.zip`.
4. Complete Store Listing, Privacy, Distribution, and Test Instructions.
5. Submit for review.

## Edge Add-ons

Dashboard:

```text
https://partner.microsoft.com/dashboard/microsoftedge/
```

You need a Microsoft Partner Center developer account. Microsoft says Edge extensions are uploaded as ZIP files and converted during publishing.

## Suggested Listing

Name:

```text
Reddit Reader Unblocker
```

Short description:

```text
Clean Reddit reading pages, remove interruptions, and optionally open posts with classic old Reddit.
```

Detailed description:

```text
Reddit Reader Unblocker helps adult users read public Reddit pages with fewer client-side interruptions.

Features:
- Removes supported Reddit modal overlays, blur layers, promo prompts, and scroll locks.
- Optionally redirects supported Reddit pages to old.reddit.com.
- Lets you remember the local adult-content preference in this browser.
- Provides a popup UI with quick cleanup and classic Reddit actions.

This extension only changes pages locally in your browser. It does not access private Reddit communities, deleted posts, removed content, paid content, or server-restricted pages.
```

Category:

```text
Productivity
```

Content rating:

```text
Mature
```

Single purpose:

```text
Improve readability of public Reddit pages by removing client-side reading interruptions and optionally opening pages on old.reddit.com.
```

Permissions justification:

```text
storage: Saves extension settings such as enabled state and old Reddit preference.
cookies: Sets or removes Reddit's over18 preference cookie when the user enables or disables that option.
activeTab: Lets the popup send a cleanup command to the currently active Reddit tab.
Host permissions for reddit.com: Required to run the content script only on Reddit pages.
```

Data usage:

```text
The extension does not collect, sell, transmit, or share user data. Settings are stored locally through Chrome extension storage. The extension modifies Reddit pages locally in the browser.
```

Test instructions:

```text
1. Load the extension.
2. Open a public Reddit post or subreddit page.
3. Use the extension popup to toggle cleanup or old Reddit redirect.
4. Confirm that the popup settings persist and that supported client-side overlays are removed.
No test account is required.
```

## Privacy Policy

Use `PRIVACY_POLICY.md` as the source text. Chrome requires a publicly accessible URL in the dashboard if the item handles user data, so host that text on a page you control before submitting.
