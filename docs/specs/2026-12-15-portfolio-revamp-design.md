# Portfolio Revamp: "Control plane"

**Date:** 2026-12-15
**Supersedes:** [2026-04-27 portfolio redesign](./2026-04-27-portfolio-redesign-design.md) (visual layer and content; the static, no-build architecture stays)

## Goal

Make r4rajat.com look like a modern developer portfolio, with real graphics, a carousel and some interaction, without
looking like a generic template. Bring the content in line with the December 2026 résumé and add the new role at
Tensormem.ai.

## Direction

The visual language comes from the work itself (Kubernetes controllers, storage, backup) rather than from
generic portfolio tropes:

- **Hero figure:** a small, live Deployment controller. Nine pods on three nodes; pods get evicted, the ReplicaSet
  creates replacements, the scheduler places them, and an event log mirrors `kubectl get events`. Visitors can delete
  pods (click, or the `kubectl delete pod --random` button) and watch it reconcile.
- **Numbers with meaning:** the four headline metrics each have a bar strip that encodes the actual figure
  (18 of 24 hours, 7 of 10 memory units, 39 PRs, 7⅓ years).
- **Experience as a git log:** a commit rail with a `HEAD` ref on the current role.
- **Projects carousel:** scroll-snap carousel; every slide has a hand-drawn SVG architecture sketch of the project.
- **Engineering-drawing details:** hairline grid, mono annotations, "Fig. 01" captions, viewfinder corners.

Deliberately avoided: gradient text, glassmorphism blobs, emoji, typing animations, cursor effects, logo walls.

## Visual system

- **Type:** Archivo (variable, width + weight axes) for display and body; JetBrains Mono for labels and data.
- **Dark (default):** ink `#0b0d0c`, text `#e9ece7`, signal green `#34dd72` (kept from the old brand green),
  amber `#f0b44c` for pending, red `#ff6a5c` for failure.
- **Light:** warm paper `#f2f0e9`, ink `#131512`, darker green `#0f7f37` for contrast.
- Theme toggle behaviour is unchanged (OS preference first, `localStorage` wins after a choice).

## Content changes

- New role: Senior Software Engineer at Tensormem.ai (Dec 2026 to present): owning Kubernetes for the platform,
  introducing Kubernetes-based deployment, and writing operators for software built for bare metal.
- InfraCloud, Apisero and GS Lab entries rewritten from the résumé, including measured outcomes.
- New "Open source" section: Kanister (core contributor, 39+ merged PRs) and upstream bug reports
  (kopia/kopia#4140, operator-framework/operator-sdk#6557).
- Skills regrouped to the résumé's six categories. Awards shown on the roles they belong to.
- Education updated (CGPA 8.75/10). Certifications kept.
- `resume.pdf` replaced with the current résumé.

## Housekeeping

- Added `og.png` (1200×630) and `summary_large_image` cards; social previews previously had no image.
- Replaced the stock favicon with a pod-grid mark (`favicon.svg`, `favicon.png`, `apple-touch-icon.png`).
- `assets/js/projects.js` removed; project content now lives in `index.html` so it renders without JavaScript.
- LICENSE now names Rajat Gupta alongside the original template copyright.
- README refreshed; sitemap gained `lastmod`.

## SEO and security (added the same day)

- **SEO:** shorter meta description, `ProfilePage` + `Person` + `WebSite` JSON-LD graph, Open Graph `profile`
  type, `rel="me"` links, a web manifest with icons, a `noindex` 404 page, and Google Fonts axes trimmed to
  the ranges actually used.
- **Security:** CSP and referrer policy as `<meta>` tags (inline script allowed by hash only; inline styles moved
  into the stylesheet), `security.txt`, `.nojekyll`. Header-level controls (HSTS, `frame-ancestors`,
  `X-Content-Type-Options`, HTTP→HTTPS redirect) need Cloudflare; see `docs/security.md`.

## Accessibility and motion

- The cluster figure's pods are pointer-only shortcuts; the button gives keyboard users the same action. The figure's
  visual layers are `aria-hidden` and the caption describes it.
- Carousel: real buttons with `aria-controls`, a focusable scroll region, slide labels ("2 of 4"), mouse drag on top of
  native touch/trackpad scrolling.
- `prefers-reduced-motion`: no reveal animation, no background chaos in the cluster, no ticker or diagram flow
  animation; the carousel jumps instead of smooth-scrolling.
- The simulation pauses when off-screen or when the tab is hidden.
