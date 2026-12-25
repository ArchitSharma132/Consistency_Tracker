# Portfolio Tracker

A Chrome extension that turns the browser's New Tab page into a personal progress dashboard. It can display contribution-style activity heatmaps for coding and productivity platforms, alongside configurable widgets and a music visualizer.

This project uses **Manifest V3** and vanilla HTML, CSS, and JavaScript. There is no build step or package installation required.

## Features

- **New Tab dashboard** — replaces Chrome's New Tab page with the Portfolio Tracker dashboard.
- **Activity heatmaps** — connect supported coding platforms and view activity over time.
- **Supported activity sources**:
  - GitHub
  - LeetCode
  - Codeforces
  - HackerRank
  - CodeChef
  - AtCoder
  - Manual/custom entries
- **Configurable widgets** — show or hide dashboard widgets, including the tracker, Daily Planner, search, shortcuts, quick links, link cards, clock, quotes, notes, timer, text, image, embed, and music visualizer widgets.
- **Appearance settings** — choose Light, Dark, or Custom theme, adjust the custom accent, and choose a font.
- **Popup controls** — manage widget visibility and music-visualizer options from the extension toolbar popup.
- **Music visualizer** — optionally capture the active tab's audio and display frequency data in the visualizer widget.
- **Local settings** — configuration is stored with `chrome.storage.local`.

## Popup appearance

The extension popup uses a soft glass / neumorphic design:

- Translucent, blurred panels and subtle borders.
- Raised icon containers and tactile controls.
- Restrained hover, pressed, expand/collapse, and toggle transitions.
- Theme-aware styling:
  - **Light:** cream, warm white, and soft beige shadows.
  - **Dark:** graphite, grey, white, and black.
  - **Custom:** uses the accent colour selected in the extension's appearance settings.

The popup follows the saved appearance and font settings used by the New Tab dashboard.

## Installation (Chrome)

1. Download and extract the project ZIP.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Choose the extracted `portfolio-tracker-updated` project folder — the folder containing `manifest.json`.
6. Open a new tab to view the dashboard.
7. Select the Portfolio Tracker toolbar icon to open the popup.

When installing an updated copy, open `chrome://extensions`, use the extension's **Reload** control, and refresh any open New Tab page.

## First-time setup

1. Open a new tab.
2. Open the dashboard's settings.
3. Add the accounts or profile handles you want to track.
4. Choose a theme and accent/font preferences.
5. Arrange and configure the widgets you want to use.

Platform availability and returned activity data depend on each platform's current public endpoints and access rules. The extension does not guarantee that every platform will always return data.

## Project structure

| File | Purpose |
|---|---|
| `manifest.json` | Manifest V3 metadata, permissions, toolbar popup, and New Tab override. |
| `newtab.html` | New Tab dashboard markup and styles. |
| `newtab.js` | Dashboard rendering, settings, platform data retrieval, and theme application. |
| `popup.html` | Extension toolbar popup markup and visual styling. |
| `popup.js` | Popup theme synchronization, widget toggles, visualization controls, and settings navigation. |
| `widgets.js` | Dashboard widget rendering and behaviour. |
| `layout.js` | Layout and widget configuration logic. |
| `plan.js` | Daily Planner-related functionality. |
| `presets.js` | Preset definitions used by the dashboard. |
| `background.js` | Background service worker and message handling, including visualizer startup. |
| `offscreen.html` | Offscreen document used for tab-audio processing. |
| `offscreen.js` | Audio analysis for the music visualizer. |

## Permissions

The manifest requests these Chrome permissions:

- `storage` — save settings, widget configuration, and cached data.
- `unlimitedStorage` — allow the extension to retain its local dashboard data.
- `search` — support browser search functionality.
- `activeTab` and `tabCapture` — support user-initiated active-tab audio capture for the visualizer.
- `offscreen` — process captured audio in an offscreen document.

The extension also declares host access for the platform and API domains it uses, including GitHub, LeetCode, Codeforces, HackerRank, CodeChef, and the GitHub contributions API.

## Development notes

- Edit the HTML, CSS, and JavaScript files directly; no compilation step is configured.
- After changing extension files, return to `chrome://extensions` and reload the unpacked extension.
- Test the New Tab dashboard and toolbar popup separately.
- Check the browser DevTools console for runtime errors.
- Test Light, Dark, and Custom themes, including the popup, after changing appearance settings.
- Test widget visibility and visualization controls to ensure saved settings continue to work.
- Audio capture should be started explicitly by the user from the Visualization List in the popup.

## Troubleshooting

**The New Tab page does not change**
- Confirm the extension is enabled.
- Reload the extension from `chrome://extensions`.
- Open a fresh tab.

**The popup or dashboard looks unchanged after editing**
- Reload the unpacked extension.
- Close and reopen the popup or refresh the New Tab page.

**A platform heatmap is empty**
- Check that the profile handle is correct.
- Check the browser console and network access.
- The platform may have changed its endpoint, response format, or access policy.

**The visualizer does not start**
- Start capture from the popup while the intended tab is active.
- Check that Chrome permits tab capture and that the tab is producing audio.
- Inspect the extension service worker and offscreen-document console for errors.

## Compatibility

- Chrome 116 or newer, as specified by `minimum_chrome_version` in `manifest.json`.
- A Chromium browser with support for the Manifest V3 APIs used by this project.

## Privacy and data

Dashboard configuration is stored using Chrome's local extension storage. Platform activity data is retrieved from the remote services configured in the source code. Review the extension's permissions and source code before installing or distributing it. Do not add passwords, API secrets, or other sensitive credentials to the project files.
