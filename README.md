# r4rajat.github.io

Personal portfolio for Rajat Gupta, deployed at **[r4rajat.com](https://r4rajat.com)** via GitHub Pages.

## Stack

Plain HTML, CSS and JavaScript. No build step, no framework, no dependencies beyond two Google Fonts
(Archivo and JetBrains Mono). GitHub Pages serves the files as they are.

```
index.html                     page markup and all content
assets/css/style.css           theme tokens (dark + light), layout, diagrams
assets/js/main.js              theme toggle, mobile menu, reveal on scroll,
                               hero cluster simulation, projects carousel
assets/img/og.png              1200×630 social preview card
assets/img/apple-touch-icon.png
assets/img/education/          education logos
assets/img/icon-*.png          manifest icons (192, 512)
favicon.svg, favicon.png       site icon (a 2×2 "pod" grid)
site.webmanifest               name, colours and icons for browsers
404.html                       not-found page (served by GitHub Pages, noindex)
resume.pdf                     current résumé, linked from the nav, hero and contact
CNAME                          custom domain mapping
robots.txt, sitemap.xml        crawler hints
.well-known/security.txt       security contact (RFC 9116)
.nojekyll                      serve files as-is (needed for .well-known/)
scripts/csp_hashes.py          keeps CSP hashes in step with inline scripts
docs/security.md               CSP, headers, Cloudflare and GitHub settings
docs/specs/                    design notes for each redesign
```

## Editing content

Everything lives in `index.html`: experience entries are the `<li class="commit">` items under `#work`,
side projects are the carousel slides under `#projects` (each with an inline SVG diagram), and skills are
the rows of the `<dl class="stack">`. To update the résumé, replace `resume.pdf` and keep the file name.

## Security and SEO

Each page carries a Content-Security-Policy `<meta>` tag that allows inline scripts only by hash. After
editing the inline theme script in `index.html` or `404.html`, run:

```bash
python3 scripts/csp_hashes.py --fix
```

HTTPS redirects and real security headers are set in Cloudflare; see [docs/security.md](docs/security.md).
SEO metadata (description, canonical URL, Open Graph/Twitter cards, `ProfilePage` structured data) lives in
the `<head>` of `index.html`; bump `dateModified` there and `lastmod` in `sitemap.xml` when content changes.

## Run locally

From the repo root:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## License

[MIT](./LICENSE)
