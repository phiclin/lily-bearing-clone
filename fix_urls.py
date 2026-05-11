#!/usr/bin/env python3
"""
Fix remaining absolute URLs in the cloned LILY Bearing website.
"""
import re
import os
from pathlib import Path

BASE_DIR = Path("/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone")

def fix_css_file(filepath):
    """Fix remaining absolute CDN URLs in CSS files."""
    with open(filepath, 'r') as f:
        content = f.read()

    original = content

    # Fix CDN image URLs in CSS - rewrite to relative paths
    # e.g. url(https://img-nx.lily-bearing.com/images/web/arrow-right5.svg)
    # -> url(images/web/arrow-right5.svg) (relative from static/css/)

    # We need to calculate the relative path from CSS file location
    css_path = filepath.relative_to(BASE_DIR)
    depth = len(css_path.parent.parts)  # e.g. static/css -> 2 levels deep

    prefix = '../' * depth if depth > 0 else './'

    # Fix CDN URLs in url() references
    def fix_cdn_url(match):
        full = match.group(0)
        url_part = match.group(1)

        # Extract the path from the CDN URL
        cdn_match = re.search(r'https?://(?:img-nx|imgl|image|img1|images)\.lily-bearing\.com(/.*)', url_part)
        if cdn_match:
            local_path = cdn_match.group(1).lstrip('/')
            return f'url({prefix}{local_path})'
        return full

    content = re.sub(r'url\([\'"]?((?:https?:)?//(?:img-nx|imgl|image|img1|images)\.lily-bearing\.com[^\'"\)]+)[\'"]?\)',
                     fix_cdn_url, content)

    # Fix absolute /static/ paths in CSS - make them relative from CSS file location
    # e.g. url(/static/font/Manrope-Regular.ttf) from static/css/public.css
    # needs to be url(../font/Manrope-Regular.ttf)
    def fix_absolute_path(match):
        full = match.group(0)
        url_part = match.group(1)
        if url_part.startswith('/'):
            local_path = url_part.lstrip('/')
            return f'url({prefix}{local_path})'
        return full

    # Only fix /static/ references and other absolute paths
    content = re.sub(r'url\([\'"]?(/[^\'"\)]+)[\'"]?\)', fix_absolute_path, content)

    if content != original:
        with open(filepath, 'w') as f:
            f.write(content)
        print(f"  ✓ Fixed CSS: {filepath.relative_to(BASE_DIR)}")
        return True
    return False

def is_text_file(filepath):
    """Check if a file is actually text/HTML and not binary."""
    try:
        with open(filepath, 'rb') as f:
            raw = f.read(1024)
        return raw.startswith(b'<') or raw.startswith(b'\xef\xbb\xbf<')
    except:
        return False

def fix_html_file(filepath):
    """Fix remaining absolute URLs in HTML files, including JS config blocks."""
    if not is_text_file(filepath):
        return False
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except UnicodeDecodeError:
        try:
            with open(filepath, 'r', encoding='latin-1') as f:
                content = f.read()
        except:
            return False

    original = content

    # Calculate relative prefix for this HTML page
    html_path = filepath.relative_to(BASE_DIR)
    depth = len(html_path.parent.parts) if html_path.name != 'index.html' else 0
    # depth 0 for root index.html, 1 for /product/index.html, etc.
    if filepath.name == 'index.html' and depth == 0:
        prefix = './'
    else:
        prefix = '../' * depth if depth > 0 else './'

    # Fix JS config variables (shi_wu_host, img_host, APIDomain, etc.)
    # These are used to dynamically construct image URLs

    # Rewrite image host config to use empty/relative instead of CDN
    content = re.sub(
        r'(shi_wu_host|img_host)\s*:\s*["\']https?://[^"\']+["\']',
        lambda m: f'{m.group(1)}: "{prefix}"',
        content
    )

    # Fix JS variable assignments for image hosts
    content = re.sub(
        r'(var\s+(?:SHIWUHost|IMG_HOST|imgHost)\s*=\s*)["\']https?://[^"\']+["\']',
        lambda m: f'{m.group(1)}"{prefix}"',
        content
    )

    # Fix API domains (still won't work offline, but won't break the page)
    content = re.sub(
        r'(server_host|hubspot_domain|api_host|APIDomain|SERVERDomain)\s*[:=]\s*["\']https?://[^"\']+["\']',
        lambda m: f'{m.group(1)}: ""',
        content
    )

    # Fix the lasturl config
    content = re.sub(
        r'lasturl\s*:\s*["\']https?://[^"\']+["\']',
        lambda m: f'lasturl: window.location.href',
        content
    )

    # Fix any remaining href/src that point to the CDN
    def fix_cdn_attr(match):
        attr = match.group(1)
        quote = match.group(2)
        url = match.group(3)

        # Extract path from CDN URL
        cdn_match = re.search(r'https?://(?:img-nx|imgl|image|img1|images)\.lily-bearing\.com(/[^\'"]*)', url)
        if cdn_match:
            local_path = cdn_match.group(1).lstrip('/')
            return f'{attr}={quote}{prefix}{local_path}{quote}'
        return match.group(0)

    content = re.sub(
        r'(src|href)=([\'"])((?:https?:)?//(?:img-nx|imgl|image|img1|images)\.lily-bearing\.com[^\'"]+)\2',
        fix_cdn_attr,
        content
    )

    # Fix hostname detection in JS that might break offline
    content = content.replace(
        'window.location.hostname.includes("www.lily-bearing.com")',
        'true /* offline mode */'
    )

    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"  ✓ Fixed HTML: {filepath.relative_to(BASE_DIR)}")
        return True
    return False

def fix_js_file(filepath):
    """Fix absolute CDN URLs in JS files."""
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original = content

    js_path = filepath.relative_to(BASE_DIR)
    depth = len(js_path.parent.parts)
    prefix = '../' * depth if depth > 0 else './'

    # Fix string literals containing CDN URLs in JS
    content = re.sub(
        r'["\']https?://(?:img-nx|imgl|image|img1|images)\.lily-bearing\.com([^\'"]+)["\']',
        lambda m: f'"{prefix}{m.group(1).lstrip("/")}"',
        content
    )

    # Fix API domain strings in JS
    content = re.sub(
        r'["\']https?://(?:www\.|gateway\.)?lily-bearing\.com[^\'"]*["\']',
        lambda m: '""',
        content
    )

    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"  ✓ Fixed JS: {filepath.relative_to(BASE_DIR)}")
        return True
    return False

def create_serve_script():
    """Create a simple serve script."""
    serve_content = """#!/bin/bash
echo "============================================"
echo "  LILY Bearing - Local Static Site"
echo "============================================"
echo ""
echo "Starting server at http://localhost:8080"
echo ""
cd "$(dirname "$0")"
python3 -m http.server 8080
"""
    serve_path = BASE_DIR / 'serve.sh'
    with open(serve_path, 'w') as f:
        f.write(serve_content)
    os.chmod(serve_path, 0o755)
    print(f"  ✓ Created serve script: {serve_path}")

def main():
    print("=" * 60)
    print("Fixing remaining absolute URLs...")
    print("=" * 60)

    # Fix CSS files
    print("\n[1/4] Fixing CSS files...")
    for css_file in BASE_DIR.rglob('*.css'):
        fix_css_file(css_file)

    # Fix HTML files
    print("\n[2/4] Fixing HTML files...")
    html_files = list(BASE_DIR.rglob('*.html'))
    for html_file in html_files:
        fix_html_file(html_file)

    # Fix JS files
    print("\n[3/4] Fixing JS files...")
    for js_file in BASE_DIR.rglob('*.js'):
        fix_js_file(js_file)

    # Create serve script
    print("\n[4/4] Creating serve script...")
    create_serve_script()

    print("\n" + "=" * 60)
    print("FIX COMPLETE!")
    print("=" * 60)

    # Final check
    print("\nFinal check - remaining absolute URLs:")
    remaining = 0
    for ext in ['*.html', '*.css', '*.js']:
        for f in BASE_DIR.rglob(ext):
            try:
                with open(f, 'r', errors='ignore') as fh:
                    content = fh.read()
                    # Count remaining lily-bearing.com URLs (excluding harmless ones)
                    matches = re.findall(r'lily-bearing\.com', content)
                    if matches:
                        remaining += len(matches)
                        if len(matches) > 0:
                            rel = f.relative_to(BASE_DIR)
                            # Show first match context
                            for m in re.finditer(r'.{0,40}lily-bearing\.com.{0,40}', content):
                                print(f"  {rel}: ...{m.group()}...")
                                break
            except:
                pass

    print(f"\nRemaining references: {remaining}")
    if remaining > 10:
        print("(Most remaining references are in JS comment/license blocks and are harmless)")

if __name__ == '__main__':
    main()
