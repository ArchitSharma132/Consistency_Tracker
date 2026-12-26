# Portfolio Tracker

A customizable Chrome New Tab dashboard that brings coding, learning, and personal progress into one place. It combines contribution-style activity heatmaps, a daily planner, and productivity widgets.

**Version:** 1.2.0  
**Platform:** Chrome / Chromium (Manifest V3; minimum Chrome version 116)  
**Project Type:** Browser Extension

---

## Features

- Track daily activity across multiple websites in one dashboard.
- View activity in contribution-style calendar heatmaps.
- Use built-in integrations or add custom websites.
- Manually record activity when automatic tracking is unavailable.
- Organize routines and completion status with the Daily Planner.
- Customize themes, wallpaper, fonts, layout, and widget arrangement.
- Add widgets such as search, shortcuts, notes, clock, timer, quotes, images, embeds, and music visualization.

## Supported Platforms

Dedicated integrations are included for:

| Platform | Tracked Activity |
|---|---|
| GitHub | Contribution activity |
| LeetCode | Submission calendar and solved count |
| Codeforces | Accepted submissions by day |
| HackerRank | Profile submission history |
| CodeChef | Daily submission statistics |
| AtCoder | Accepted submissions through the AtCoder Problems API |
| TryHackMe | Public profile activity data |

> **Note:** Integration availability depends on each platform's profile visibility, endpoints, rate limits, and service changes. These are community integrations, not official partnerships.

## Universal Activity Tracker

Use the Universal Tracker for websites without a dedicated integration.

It can:

1. Attempt to discover dates and activity counts from profile HTML and embedded JSON.
2. Read a custom JSON API endpoint when one is provided.
3. Extract activity from calendar elements using CSS selectors and HTML attributes.

**To add a new website:**

1. Open **Settings → Platforms**.
2. Enter the profile URL.
3. Choose a label and color.
4. Add the platform.
5. Expand Universal Tracker settings if additional configuration is needed.
6. Grant the requested site permission in Chrome and refresh the tracker.

### Custom API / DOM Mapping

- **JSON API:** Enter an endpoint that returns JSON, then specify the JSON path and the date/count fields that identify each activity record.
- **DOM Selector:** Enter a CSS selector for each calendar cell and the attributes containing its date and activity count.
- **Automatic Discovery:** Leave optional mappings blank to let automatic discovery try to identify the data.

> The generic parser reads fetched HTML; it does not execute a website's JavaScript. Client-rendered calendars may therefore require an underlying JSON API or a dedicated integration.

## Signed-in Websites and Cookies

Custom profile and API requests use `credentials: "include"`. This allows Chrome to attach existing cookies for the requested origin when browser and website policies permit it.

The extension does not read, display, or store cookie values through the Chrome Cookies API.

Cookie support does not bypass website security. Requests may still fail because of:

- CORS restrictions.
- SameSite or third-party-cookie rules.
- CSRF requirements.
- Rate limits or bot checks.
- CAPTCHAs or private endpoints.

**Security:** Do not enter passwords, session cookies, or secret tokens in custom settings.

## Installation

1. Download and extract the project ZIP.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the extracted project folder containing `manifest.json`.
6. Open a new tab to use Portfolio Tracker.

To apply code changes during development, return to `chrome://extensions`, click the extension's **Reload** button, and open a new tab.

## Using the Dashboard

- Add supported profile URLs in the platform settings.
- Add a manual tracker for activity you want to enter yourself.
- Use each tracker's refresh/sync control to update its activity.
- Open the layout/customization controls to arrange widgets and change appearance.
- Use the Daily Planner to create routines, navigate dates, and mark tasks complete.
- Save and apply layout presets to switch dashboard arrangements.

## Data, Privacy, and Permissions

The extension uses `chrome.storage.local` for:

- Settings and preferences.
- Cached activity data.
- Planner routines and completion status.
- Widget data.

Activity requests are made to the relevant platform or custom-site endpoints. Custom websites require host access, which Chrome may prompt for when a site is added.

The manifest declares permissions for storage, unlimited storage, search, active tabs, tab capture, and offscreen documents, along with host permissions for supported services.

Optional access to other sites is requested for custom tracking. Review permission prompts and only add websites you trust.

## Project Structure

| File | Purpose |
|---|---|
| `manifest.json` | Extension metadata, permissions, and New Tab override. |
| `newtab.html` / `newtab.js` | Main dashboard, tracker integrations, and universal parser. |
| `widgets.js` | Widget rendering and behavior. |
| `layout.js` | Layout editor and widget arrangement. |
| `presets.js` | Dashboard layout presets. |
| `plan.js` | Daily Planner routines and completion tracking. |
| `background.js` | Manifest V3 service worker and message coordination. |
| `popup.html` / `popup.js` | Extension toolbar popup. |
| `offscreen.html` / `offscreen.js` | Offscreen audio analysis for music visualization. |
| `UNIVERSAL-TRACKER-GUIDE.md` | Additional guide to custom tracking. |

## Troubleshooting

| Issue | Possible Solution |
|---|---|
| No activity found | Check the profile URL, sign-in state, site permission, and whether activity data is present in the fetched page/API response. |
| API error | Confirm the endpoint returns JSON, the API host is permitted, and authentication/CORS requirements are satisfied. |
| Calendar not detected | Try a JSON endpoint or configure the correct CSS selector and date/count attributes. |
| Signed-in data unavailable | Existing cookies may not be sent due to browser privacy settings, CORS, SameSite, or site security requirements. |
| New Tab not replaced | Ensure the extension is enabled, reload it, and check that the selected folder contains `manifest.json` at its root. |
| Built-in integration fails | The service may have changed its API, privacy settings, or rate limits. |

## Limitations

- Universal tracking is best-effort and may need site-specific configuration.
- Custom API mapping expects JSON.
- DOM extraction requires the relevant elements to exist in fetched HTML.
- The extension does not bypass authentication, CAPTCHA, bot detection, or access controls.
- Activity metrics can differ between platforms.

## Development and Contributions

The project uses:

- JavaScript
- HTML and CSS
- Chrome Extension Manifest V3 APIs
- Fetch API
- DOMParser
- `chrome.storage.local`

When adding an integration:

1. Identify the profile URL.
2. Locate a reliable activity source.
3. Normalize records to daily counts.
4. Handle missing profiles and request failures.
5. Include sanitized test data.

**Contribution guidelines:** Never commit credentials, cookies, or private tokens.
