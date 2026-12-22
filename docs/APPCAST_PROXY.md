# Sparkle appcast proxy

The proxy refuses an upstream HTML page instead of serving that page from the stats.store origin. A feed whose server labels XML as `text/plain` or `application/octet-stream`, which is what GitHub raw does, is returned as `application/xml`. Successful responses set `X-Content-Type-Options: nosniff` and `Content-Security-Policy: sandbox; default-src 'none'` so XML content cannot execute scripts when opened in a browser.

## Configuration

### 1. Add your appcast URL to the database

```sql
UPDATE apps
SET appcast_base_url = 'https://github.com/yourname/yourrepo'
WHERE bundle_identifier = 'com.yourcompany.yourapp';
```

### 2. Update your Sparkle configuration

Instead of pointing to your actual appcast URL, use:

```
https://stats.store/api/v1/appcast/appcast.xml
```

For prerelease/beta channels:

```
https://stats.store/api/v1/appcast/appcast-prerelease.xml
```

## URL Patterns

### GitHub Repositories

- Input: `https://github.com/owner/repo` (bare `github.com/owner/repo` and `.git` clone URLs are also accepted)
- Proxy converts to: `https://raw.githubusercontent.com/owner/repo/refs/heads/main/[appcast-file]`

### Direct URLs (Folder)

- Input: `https://example.com/updates`
- Proxy converts to: `https://example.com/updates/[appcast-file]`

### Direct URLs (With .xml file)

- Input: `https://example.com/downloads/appcast.xml`
- Proxy uses as-is: `https://example.com/downloads/appcast.xml`
- Smart detection prevents duplicate .xml extensions
- Custom stable filenames are supported. If `appcast_base_url` is `https://example.com/downloads/releases.xml` and the client requests `/appcast.xml`, the proxy fetches `releases.xml`.
- Known unstable feed filenames are `appcast-prerelease.xml` and `appcast-beta.xml`. If `appcast_base_url` accidentally points at one of these and a stable client requests `/appcast.xml`, the proxy fetches sibling `appcast.xml` instead of serving the unstable feed.
- Other custom stable filenames remain exact URLs, including names like `appcast-enterprise.xml`.
- Query strings and fragments on direct `.xml` URLs are preserved when the proxy uses the URL as-is or replaces the filename.

### Domain only

- Input: `mydomain.com`
- Proxy converts to: `https://mydomain.com/[appcast-file]`

For other requested channels, replace the configured XML filename with the requested path. For folders, append the requested path.

## Testing

Run the [HTTP checks](../tests/README.md) against a local server with a disposable registry. Successful requests write telemetry.

```bash
./test-appcast-proxy.sh
```

## Example Sparkle Requests

### With System Profiling (sent once per week)

When Sparkle sends system profile data, the request includes query parameters:

```
GET /api/v1/appcast/appcast.xml?appName=MyApp&appVersion=123&osVersion=14.0&cputype=16777228&model=MacBookPro17,1&ncpu=8&lang=en&ramMB=16384
User-Agent: MyApp/2.1.3 Sparkle/2.0.0
```

### Without System Profiling (most requests)

Most requests come without query parameters due to privacy throttling:

```
GET /api/v1/appcast/appcast.xml
User-Agent: MyApp/2.1.3 Sparkle/2.0.0
```

The registry lookup tries the bundle identifier, then the explicit app name, then the name from the User-Agent. The version comes from `appVersion`, `bundleShortVersionString`, `bundleVersion` or the User-Agent, in that order.

## Troubleshooting

- **400** means there was no usable identifier or a supplied `bundleIdentifier` or `appName` was blank or repeated. Omit unused identifiers to allow User-Agent lookup. Preserve the Sparkle User-Agent when using custom networking.
- **404** means the app is unknown or has no upstream URL. Check the registered `display_name`, `name` and `appcast_base_url`.
- **500** indicates a registry or transport error.
- **502** means the upstream returned a non-success status or unsupported content.

## Telemetry delivery

Telemetry is scheduled with Next.js `after()` so serverless invocations finish the write after responding to Sparkle. A telemetry transport failure does not prevent feed delivery. Invalid hardware integers are recorded as absent rather than truncated; direct JSON ingest instead rejects invalid numeric fields. App names are matched literally, including commas, parentheses, quotes, and backslashes. Registry query failures return 500; an unknown application returns 404.

## Download redirects

`/download/[app]` matches registered names and bundle identifiers case-insensitively and literally. Wildcard characters in a name do not select other apps. GitHub release lookup requires an actual `github.com` HTTP(S) URL; lookalike hosts and URLs that merely contain `github.com` in their path are not GitHub repositories. `.git` suffixes and repository-page query strings are removed before querying releases.
