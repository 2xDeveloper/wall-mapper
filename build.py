#!/usr/bin/env python3
"""Joins everything in src/ and thumbs/ into one page: dist/index.html

The page has no other files, so the server and a phone only have to load one thing.
Run it again after every change in src/ or thumbs/.
"""
import base64
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
THUMBS = ROOT / 'thumbs'
OUT = ROOT / 'dist' / 'index.html'

# The order matters: later files use names from earlier ones.
ENGINE = ['engine', 'palettes', 'registry', 'fx-nature', 'fx-illusions', 'fx-party', 'fx-classic', 'simulations']
APP = ['core', 'render', 'sound', 'show', 'editor', 'ui', 'photo', 'sync']
EXPORTS = '{ makeEngine, FXL, PALS, HEAD, VFULL, flt }'


def read(path):
    return path.read_text(encoding='utf-8')


def join(folder, names):
    return '\n'.join(read(SRC / folder / (name + '.js')) for name in names)


def thumbnails():
    """Every effect picture as a data address: {effect id: 'data:image/webp;base64,...'}"""
    return {p.stem: 'data:image/webp;base64,' + base64.b64encode(p.read_bytes()).decode()
            for p in sorted(THUMBS.glob('*.webp'))}


def put(page, mark, text):
    assert page.count(mark) == 1, 'the page needs exactly one ' + mark
    return page.replace(mark, text)


def syntax_error(code):
    """Let node read the script once. Returns its message, or '' when all is well."""
    node = shutil.which('node')
    if not node:
        return ''
    done = subprocess.run([node, '--check', '-'], input=code, capture_output=True, text=True, encoding='utf-8')
    return done.stderr if done.returncode else ''


def main():
    thumbs = thumbnails()
    code = '\n'.join([
        'const ' + EXPORTS + ' = (() => {', join('engine', ENGINE), 'return ' + EXPORTS + ';', '})();',
        'const TH = ' + json.dumps(thumbs) + ';',
        join('app', APP)])
    assert '</script' not in code.lower()

    page = read(SRC / 'index.html')
    page = put(page, '<link rel="stylesheet" href="style.css" />', '<style>\n' + read(SRC / 'style.css') + '</style>')
    # The build number changes with the content. Open pages use it to notice that there is a new version.
    build = hashlib.sha1((page + code).encode()).hexdigest()[:10]
    page = put(page, '/*CODE*/', "const BUILD = '" + build + "';\n" + code)

    problem = syntax_error("(() => {\n'use strict';\nconst BUILD = '';\n" + code + '\n})();')
    if problem:
        sys.exit(problem[-1500:])
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page, encoding='utf-8', newline='\n')
    print('dist/index.html, build %s, %d KB, %d effect pictures' % (build, len(page) // 1024, len(thumbs)))


if __name__ == '__main__':
    main()
