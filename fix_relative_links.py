#!/usr/bin/env python3
"""
Fix all relative links in HTML files to use absolute paths (/...).
This ensures links work correctly regardless of which subdirectory the page is in.
"""
import os, re

PROJECT = "/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone"
HTML_FILES = []
for root, dirs, files in os.walk(PROJECT):
    if '.git' in root: continue
    for f in files:
        if f.endswith('.html'):
            HTML_FILES.append(os.path.join(root, f))

stats = {'fixed': 0, 'skipped': 0, 'files_modified': 0}

for fp in HTML_FILES:
    with open(fp, 'r', encoding='utf-8', errors='ignore') as f:
        html = f.read()

    rel = os.path.relpath(fp, PROJECT)
    file_dir = os.path.dirname(rel)
    modified = False
    changes = []

    # Fix href attributes
    def fix_href(m):
        url = m.group(1)
        if not url or url.startswith(('#', 'http:', 'https:', '//', 'mailto:', 'tel:', 'data:', 'javascript')):
            return m.group(0)
        if url.startswith('/'):
            return m.group(0)  # already absolute

        # Skip if it's a clean relative path that works from this depth
        # Calculate the absolute path
        full = os.path.normpath(os.path.join(file_dir, url))
        abs_url = '/' + full

        # Don't fix if it resolves to the same relative location...
        # Actually, ALWAYS fix to absolute to prevent issues from any page depth
        # But only if the file exists (to not break things pointing outside our project)

        # For URLs relative to root that should stay relative:
        # e.g., in file product/foo.html, href="about-us.html" -> /about-us.html
        # e.g., in file product/foo.html, href="static/css/style.css" -> /static/css/style.css

        stats['fixed'] += 1
        changes.append(f"  {url} -> {abs_url}")
        return m.group(0).replace(f'href="{url}"', f'href="{abs_url}"').replace(f"href='{url}'", f"href='{abs_url}'")

    html = re.sub(r'href="([^"]*)"', fix_href, html)

    # Fix src attributes (images, scripts, iframes)
    def fix_src(m):
        url = m.group(1)
        if not url or url.startswith(('#', 'http:', 'https:', '//', 'data:', 'javascript')):
            return m.group(0)
        if url.startswith('/'):
            return m.group(0)

        full = os.path.normpath(os.path.join(file_dir, url))
        abs_url = '/' + full
        stats['fixed'] += 1
        changes.append(f"  src: {url} -> {abs_url}")
        return m.group(0).replace(f'src="{url}"', f'src="{abs_url}"').replace(f"src='{url}'", f"src='{abs_url}'")

    html = re.sub(r'src="([^"]*)"', fix_src, html)

    # Fix @import url(...) in inline styles
    def fix_import(m):
        url = m.group(1)
        if not url or url.startswith(('http:', 'https:', '//', 'data:')):
            return m.group(0)
        if url.startswith('/'):
            return m.group(0)
        full = os.path.normpath(os.path.join(file_dir, url))
        abs_url = '/' + full
        stats['fixed'] += 1
        changes.append(f"  @import: {url} -> {abs_url}")
        return m.group(0).replace(url, abs_url)

    html = re.sub(r'@import\s+url\(["\']?([^)"\']+)["\']?\)', fix_import, html)

    if changes:
        modified = True
        stats['files_modified'] += 1

    if modified:
        with open(fp, 'w', encoding='utf-8') as f:
            f.write(html)
        # Print first few changes per file
        print(f"\n📄 {rel}")
        for c in changes[:5]:
            print(c)
        if len(changes) > 5:
            print(f"  ... and {len(changes)-5} more")

print(f"\n\n=== Summary ===")
print(f"Files modified: {stats['files_modified']}")
print(f"Total links fixed: {stats['fixed']}")
