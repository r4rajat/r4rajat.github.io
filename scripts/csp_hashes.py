#!/usr/bin/env python3
"""Keep the Content-Security-Policy script hashes in step with inline scripts.

GitHub Pages can't send headers, so each page carries its CSP in a
<meta http-equiv="Content-Security-Policy"> tag. That policy allows inline
scripts only by SHA-256 hash. If an inline script changes, its hash must too,
or the browser blocks it.

    python3 scripts/csp_hashes.py          # check; exits 1 if a hash is missing
    python3 scripts/csp_hashes.py --fix    # rewrite script-src with current hashes

Only executable inline scripts are hashed (JSON-LD data blocks are not run,
so CSP doesn't apply to them).
"""
import base64
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ['index.html', '404.html']

SCRIPT_RE = re.compile(r'<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>', re.S)
CSP_RE = re.compile(r'(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")')


def inline_hashes(html):
    hashes = []
    for m in SCRIPT_RE.finditer(html):
        attrs = m.group('attrs')
        if 'src=' in attrs:
            continue
        kind = re.search(r'type="([^"]+)"', attrs)
        if kind and kind.group(1) not in ('text/javascript', 'module'):
            continue  # data block, e.g. application/ld+json
        digest = hashlib.sha256(m.group('body').encode('utf-8')).digest()
        hashes.append("'sha256-" + base64.b64encode(digest).decode() + "'")
    return hashes


def main():
    fix = '--fix' in sys.argv
    ok = True
    for name in PAGES:
        path = ROOT / name
        html = path.read_text(encoding='utf-8')
        csp = CSP_RE.search(html)
        if not csp:
            print(f'{name}: no CSP meta tag')
            ok = False
            continue
        wanted = inline_hashes(html)
        policy = csp.group(2)
        missing = [h for h in wanted if h not in policy]
        if not missing:
            print(f'{name}: ok ({len(wanted)} inline script(s))')
            continue
        if not fix:
            print(f'{name}: missing {", ".join(missing)}')
            ok = False
            continue
        directives = [d.strip() for d in policy.split(';')]
        for i, d in enumerate(directives):
            if d.startswith('script-src'):
                kept = [t for t in d.split()[1:] if not t.startswith("'sha256-")]
                directives[i] = ' '.join(['script-src', *kept, *wanted])
        new_policy = '; '.join(directives)
        path.write_text(html[:csp.start(2)] + new_policy + html[csp.end(2):], encoding='utf-8')
        print(f'{name}: updated script-src with {len(wanted)} hash(es)')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
