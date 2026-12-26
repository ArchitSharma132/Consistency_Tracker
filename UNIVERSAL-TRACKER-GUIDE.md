# Universal Activity Tracker (v1.1.0)

Portfolio Tracker keeps its existing built-in integrations and adds a best-effort generic tracker for other profile sites.

## Add a website
1. Open Portfolio Tracker settings and paste a profile URL.
2. For a recognized integration, the existing platform fetcher is used. For an unrecognized URL, the extension asks for permission to access that website.
3. Leave the optional Universal tracker settings blank to try automatic discovery from the page HTML and embedded JSON.
4. If the page does not expose activity in its HTML, configure a JSON API or CSS selector and choose **Save & sync** beside that site.

## Custom JSON API
- **API URL:** absolute or relative URL. `{username}` is replaced when a username is available.
- **JSON path:** dot-separated path to an array or object, such as `data.activity`. Leave blank to inspect the response recursively.
- **Date field / Count field:** keys in each activity record, usually `date` and `count`. Dates may be ISO dates or Unix timestamps.

An object keyed by `YYYY-MM-DD` with numeric values is also supported.

## Custom page selector
- **CSS selector:** selects one element per activity day.
- **Date attribute:** defaults to `data-date`; use `text` to read the element text.
- **Count attribute:** defaults to `aria-label`; use `text` to read element text.

The generic reader also checks common attributes (`data-date`, `datetime`, `data-day`, `data-timestamp`) and embedded JSON blocks.

## Important limitations
- There is no reliable way to extract daily activity from literally every website automatically. Sites may hide activity behind authentication, render it only in JavaScript, block automated requests, or expose no daily history.
- The extension reads the profile page/API response; it does not bypass logins, CAPTCHAs, paywalls, or access controls. Cross-origin API requests do not receive credentials. Same-origin profile/API requests may use your existing browser session after you grant the site's host permission.
- A site that requires a complex authenticated workflow or a private API may still need a dedicated integration.
- Website access is requested per site through Chrome's optional host permissions; it is not granted to every website by default.


## Signed-in websites and browser cookies

For custom websites, the tracker now makes profile-page and configured API requests with the browser's `credentials: include` mode. This allows Chrome to attach cookies already stored for the requested website/API origin when the user is signed in and the browser's cookie policy permits it. The site must also allow the extension's credentialed cross-origin request (including appropriate CORS headers) when the request is cross-origin. Same-origin requests avoid that cross-origin CORS requirement.

The extension does **not** read cookie values through the Cookies API, export them, display them, or store them. Cookie handling stays with Chrome. The user must grant host access for the website when prompted. Some sites block extension-origin requests, require CSRF tokens, use non-cookie authentication, or expose no daily activity data; those sites may still need a supported API/configuration or may not be trackable automatically.
