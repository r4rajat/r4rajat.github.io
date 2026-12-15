# Security setup for r4rajat.com

r4rajat.com is a static site on GitHub Pages, with Cloudflare in front of it (responses carry
`server: cloudflare`). GitHub Pages can't set HTTP response headers, so security is handled in two places:
the repo for what a page can enforce itself, and Cloudflare for real headers and HTTPS.

## What the repo already does

| Control | Where |
|---|---|
| Content-Security-Policy as a `<meta>` tag: scripts only from this origin plus one hashed inline script, styles and fonts only from this origin and Google Fonts, no plugins, no forms, `base-uri 'self'`, `upgrade-insecure-requests` | `index.html`, `404.html` |
| No inline `style=""` attributes or event handlers, so the CSP needs no `'unsafe-inline'` | `index.html`, `assets/css/style.css` |
| `Referrer-Policy: strict-origin-when-cross-origin` as a `<meta>` tag | `index.html`, `404.html` |
| External links open with `rel="noopener"` | `index.html` |
| No third-party JavaScript of our own, no forms. The one outside script is Cloudflare Web Analytics (cookieless), which Cloudflare injects at the edge; the CSP allows exactly `static.cloudflareinsights.com` for the script and `cloudflareinsights.com` for its reports | `index.html`, `404.html` |
| `security.txt` (RFC 9116) with a contact address and expiry | `.well-known/security.txt` |
| `.nojekyll` so GitHub Pages serves `.well-known/` as-is | `.nojekyll` |
| A `noindex` 404 page | `404.html` |

### Keeping the CSP hash current

The CSP allows the small inline theme script (it sets dark/light before first paint) by its SHA-256 hash.
If you edit that script, the browser will block it until the hash is updated:

```bash
python3 scripts/csp_hashes.py --fix
```

Run it without `--fix` to only check. Moving a script into an external file under `assets/js/` needs no hash.

### Renew security.txt

`Expires` is set to 2027-12-15. Bump it before then (RFC 9116 recommends less than a year ahead).

## What needs the Cloudflare dashboard

A `<meta>` CSP can't set `frame-ancestors`, and HSTS, `X-Content-Type-Options` and the rest only work as
real headers. These are dashboard settings for the `r4rajat.com` zone.

1. **SSL/TLS → Overview:** encryption mode **Full**. GitHub Pages has no certificate for the custom domain
   while Cloudflare proxies it, so **Full (strict)** would fail.
2. **SSL/TLS → Edge Certificates:**
   - **Always Use HTTPS: On.** Right now `http://r4rajat.com/` answers with `200` instead of redirecting.
   - **Minimum TLS Version: 1.2.**
   - **HSTS:** enable after the redirect works. Suggested: max-age 12 months, include subdomains on,
     preload off (preload is hard to undo).
3. **Rules → Transform Rules → Modify Response Header** (hostname equals `r4rajat.com`), *Set static*:

   | Header | Value |
   |---|---|
   | `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'sha256-ans/3kRrQqCU/6OeOHAs/QpcxF7QBfT4TcaTYBaKUb0=' https://static.cloudflareinsights.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests` |
   | `X-Content-Type-Options` | `nosniff` |
   | `X-Frame-Options` | `DENY` |
   | `Referrer-Policy` | `strict-origin-when-cross-origin` |
   | `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` |
   | `Cross-Origin-Opener-Policy` | `same-origin` |

   Keep the CSP header in step with the meta tag: same `sha256-…` (`scripts/csp_hashes.py` prints it) and the
   same hosts. Browsers enforce both policies, so anything allowed in only one of them is still blocked.
   If you turn off Cloudflare Web Analytics, remove the two `cloudflareinsights.com` entries from both.

Check the result with `curl -sI https://r4rajat.com/` or securityheaders.com.

## What needs GitHub settings

- **Verify the domain** (github.com → Settings → Pages → *Add a domain*). GitHub gives you a TXT record to add
  in Cloudflare DNS. Verification stops anyone else from claiming `r4rajat.com` on their own Pages site if this
  repo's Pages site is ever turned off while DNS still points at GitHub (a domain takeover).
- **Enforce HTTPS** stays unavailable while Cloudflare proxies the site, because GitHub can't issue a certificate.
  That's expected; the Cloudflare redirect above does the same job.

## Possible next step

Self-host the two fonts (both are OFL licensed) under `assets/fonts/`. That removes the only third-party
requests, and the CSP can drop `fonts.googleapis.com` and `fonts.gstatic.com`.
