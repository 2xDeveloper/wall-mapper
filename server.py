#!/usr/bin/env python3
"""Wall mapper server. Python only, nothing to install for the main parts.

- Serves the page to this computer, and to a phone on the same wifi.
- Keeps the phone and the computer in sync: the layout and the shared videos.
- Turns a video link into a file with yt-dlp, when yt-dlp is installed (see requirements.txt).

This computer may always use it. Every other device needs the private code that is part of the
phone link. The code, the videos and the photos are kept in data/, which git ignores.
"""
import hmac
import importlib.util
import json
import mimetypes
import os
import re
import secrets
import shutil
import socket
import subprocess
import sys
import threading
import time
import uuid
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
PAGE = ROOT / 'dist' / 'index.html'
PORT = int(os.environ.get('WM_PORT', '8766'))
DATA = Path(os.environ.get('WM_DATA', ROOT / 'data'))
VIDEOS = DATA / 'videos'   # downloaded links
SHARED = DATA / 'shared'   # everything the devices share: <id>.bin and <id>.json
CODE_FILE = DATA / 'phone_code.txt'

MAX_STATE = 8 << 20        # biggest layout, in bytes
MAX_MEDIA = 3 << 30        # biggest video or photo
KEEP_FREE = 2 << 30        # disk space that always stays free
CHUNK = 1 << 18
WAIT = 8                   # seconds a device waits for news before it asks again

VIDEOS.mkdir(parents=True, exist_ok=True)
SHARED.mkdir(parents=True, exist_ok=True)


# ---------- private code for other devices ----------
def load_code():
    try:
        code = CODE_FILE.read_text(encoding='utf-8').strip()
        if len(code) >= 8:
            return code
    except OSError:
        pass
    code = ''.join(secrets.choice('abcdefghjkmnpqrstuvwxyz23456789') for _ in range(10))
    fd = os.open(CODE_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(code)
    return code


CODE = load_code()


def phone_links():
    hosts = []
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('10.255.255.255', 9))  # sends nothing, only picks the network address
            ip = s.getsockname()[0]
        if not ip.startswith('127.'):
            hosts.append(ip)
    except OSError:
        pass
    if sys.platform == 'darwin':
        try:
            name = subprocess.run(['scutil', '--get', 'LocalHostName'], capture_output=True, text=True,
                                  timeout=3).stdout.strip()
            if name:
                hosts.append(name + '.local')
        except (OSError, subprocess.SubprocessError):
            pass
    return ['http://%s:%d/?k=%s' % (host, PORT, CODE) for host in hosts]


# ---------- shared layout ----------
# Every part of the wall (layers, scenes, ...) is kept on its own: key -> (change number, who, value).
# A device sends the last change number it saw and gets only what is newer.
NEWS = threading.Condition()
EPOCH = uuid.uuid4().hex[:8]  # new after every start, so devices know that they have to send everything again
STATE = {}
REVISION = [0]
HOST_SEEN = [0.0]
BUILD = ['', 0.0]


def page_build():
    """The build number of the page on disk. Old copies of the page use it to offer a reload."""
    try:
        changed = PAGE.stat().st_mtime
    except OSError:
        return ''
    if BUILD[1] != changed:
        hit = re.search(r"const BUILD = '([0-9a-z]+)'", PAGE.read_text(encoding='utf-8'))
        BUILD[0] = hit.group(1) if hit else ''
        BUILD[1] = changed
    return BUILD[0]


def good_layout(data):
    return (isinstance(data, dict) and len(data) <= 40
            and all(re.fullmatch(r'[A-Za-z0-9]{1,16}', key) for key in data)
            and isinstance(data.get('layers', []), list))


# ---------- shared videos and photos ----------
def good_id(mid):
    return bool(re.fullmatch(r'[A-Za-z0-9_-]{1,40}', mid or ''))


def media_paths(mid):
    return SHARED / (mid + '.bin'), SHARED / (mid + '.json')


def with_size(meta):
    st = media_paths(meta['id'])[0].stat()
    return dict(meta, size=st.st_size, v=int(st.st_mtime))


def write_meta(mid, name, ctype):
    kind = 'image' if ctype.startswith('image') else 'video'
    meta = {'id': mid, 'name': name[:200], 'type': kind, 'ctype': ctype}
    media_paths(mid)[1].write_text(json.dumps(meta), encoding='utf-8')
    return with_size(meta)


def media_list():
    out = []
    for path in sorted(SHARED.glob('*.json')):
        try:
            out.append(with_size(json.loads(path.read_text(encoding='utf-8'))))
        except (OSError, ValueError, KeyError):
            pass  # a file that is still being written, or half deleted
    return out


# ---------- link downloads ----------
JOBS = {}
# Picture and sound are often separate files: get both, then join them into one mp4.
FORMATS = ('bv*[height<=1080][vcodec^=avc1]+ba[ext=m4a]/b[height<=1080][vcodec^=avc1][acodec!=none]/'
           'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/bv*[height<=1080]+ba/b[height<=1080]/b')


def find_ytdlp():
    if importlib.util.find_spec('yt_dlp'):
        return [sys.executable, '-m', 'yt_dlp']
    hit = shutil.which('yt-dlp')
    return [hit] if hit else None


def find_ffmpeg():
    """The program that joins picture and sound: the one on this computer, or the one from imageio-ffmpeg."""
    hit = shutil.which('ffmpeg')
    if hit:
        return hit
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except (ImportError, RuntimeError):
        return None


def has_sound(path):
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        return None
    try:
        info = subprocess.run([ffmpeg, '-hide_banner', '-i', str(path)], capture_output=True, text=True,
                              errors='replace', timeout=30).stderr
        return 'Audio:' in info
    except (OSError, subprocess.SubprocessError):
        return None


def plain_error(lines):
    """Turn the last lines of yt-dlp into one sentence for the page."""
    error = ' '.join(line for line in lines if 'ERROR' in line)
    low = error.lower()
    if any(word in low for word in ('private', 'unavailable', 'removed')):
        return 'That video is private or was taken down.'
    if 'confirm your age' in low:
        return 'That video needs an age check. Try another one.'
    if any(word in low for word in ('not a bot', '429', '403')):
        return 'The site said no for now. Wait a minute and try again.'
    if 'max-filesize' in ' '.join(lines):
        return 'That video is too long for this. Try a shorter one.'
    if 'unsupported url' in low or 'no video' in low:
        return 'That link does not have a video in it.'
    return re.sub(r'^.*ERROR:\s*', '', error)[:160] or 'The download failed. Try again.'


def download(job, url):
    tool = find_ytdlp()
    if not tool:
        job.update(state='error', error='Links need yt-dlp. Run: pip install -r requirements.txt')
        return
    cmd = tool + ['--no-playlist', '--newline', '--no-simulate', '--max-filesize', '900M',
                  '-f', FORMATS, '--merge-output-format', 'mp4', '-o', str(VIDEOS / '%(id)s_s.%(ext)s'),
                  '-O', 'before_dl:TITLE:%(title)s', '-O', 'after_move:FILE:%(filepath)s']
    ffmpeg = find_ffmpeg()
    if ffmpeg:
        cmd += ['--ffmpeg-location', ffmpeg]
    cmd += ['--', url]
    try:
        with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                              errors='replace') as run:
            last, part, before = [], 0, 0.0
            for line in run.stdout:
                line = line.strip()
                last = (last + [line])[-6:]
                m = re.search(r'\[download\]\s+([\d.]+)%', line)
                if m:  # the picture comes first (big), then the sound (small)
                    now = float(m.group(1))
                    if now < before - 50:
                        part += 1
                    before = now
                    job['pct'] = max(job['pct'], now * .88 if part == 0 else 88 + now * .1)
                if line.startswith('TITLE:'):
                    job['title'] = line[6:]
                if line.startswith('FILE:'):
                    job['file'] = os.path.basename(line[5:])
        if run.returncode == 0 and job['file']:
            job.update(state='done', pct=100)
        else:
            job.update(state='error', error=plain_error(last))
    except Exception as e:  # the page asks about this job until it gets an answer
        job.update(state='error', error=str(e))


LOCKED = ('<!DOCTYPE html><meta name="viewport" content="width=device-width"><title>Wall mapper</title>'
          '<body style="background:#05080a;color:#e8fbff;font:18px system-ui;padding:32px">'
          '<h1 style="font-size:22px">This link is missing its code</h1>'
          '<p>On the computer, open Wall mapper, press the three dots, then "Control it from my phone".</p>').encode()


class Handler(BaseHTTPRequestHandler):
    timeout = 60

    def log_message(self, *args):
        pass

    # ----- who is asking -----
    def local(self):
        return self.client_address[0] in ('127.0.0.1', '::1')

    def cookie(self):
        try:
            return SimpleCookie(self.headers.get('Cookie', ''))['wmk'].value
        except (KeyError, CookieError):
            return ''

    def allowed(self, url, query):
        """This computer: only from the page itself. Other devices: only with the code."""
        site = self.headers.get('Sec-Fetch-Site', '')
        page = url.path in ('/', '/index.html')
        if self.local():
            # a wrong Host header means another website points its own name at this computer
            if self.headers.get('Host', '') not in ('127.0.0.1:%d' % PORT, 'localhost:%d' % PORT):
                return False
            return page or url.path == '/ping' or site != 'cross-site'
        if not page and site == 'cross-site':
            return False
        got = (query.get('k', '') if page else '') or self.cookie()
        if hmac.compare_digest(got.encode(), CODE.encode()):
            return True
        time.sleep(.5)  # makes guessing slow
        return False

    # ----- replies -----
    def head(self, code=200, ctype='application/json', length=None, extra=()):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('X-Content-Type-Options', 'nosniff')
        if length is not None:
            self.send_header('Content-Length', str(length))
        for key, value in extra:
            self.send_header(key, value)
        self.end_headers()

    def reply(self, obj, code=200, extra=()):
        body = json.dumps(obj).encode()
        self.head(code, 'application/json', len(body), (('Cache-Control', 'no-store'),) + tuple(extra))
        self.wfile.write(body)

    def send_file(self, path, ctype):
        """The whole file, or one byte range (iPhones only play video from a server that supports ranges)."""
        size = path.stat().st_size
        first, last, code = 0, size - 1, 200
        extra = [('Accept-Ranges', 'bytes'), ('Cache-Control', 'private, max-age=86400')]
        m = re.fullmatch(r'bytes=(\d*)-(\d*)', self.headers.get('Range', '').strip())
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                first = int(m.group(1))
                last = min(int(m.group(2)), size - 1) if m.group(2) else size - 1
            else:
                first = max(0, size - int(m.group(2)))
            if first > last or first >= size:
                return self.head(416, 'text/plain', 0, [('Content-Range', 'bytes */%d' % size)])
            code = 206
            extra.append(('Content-Range', 'bytes %d-%d/%d' % (first, last, size)))
        left = last - first + 1
        self.head(code, ctype, left, extra)
        try:
            with open(path, 'rb') as f:
                f.seek(first)
                while left > 0:
                    chunk = f.read(min(CHUNK, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
        except (ConnectionError, TimeoutError):
            pass  # the browser jumped to another part of the video

    def refuse(self, url):
        if url.path in ('/', '/index.html') and self.command == 'GET':
            self.head(403, 'text/html; charset=utf-8', len(LOCKED))
            self.wfile.write(LOCKED)
        else:
            self.reply({'error': 'not allowed'}, 403)

    # ----- requests -----
    def parts(self):
        url = urlparse(self.path)
        return url, {key: values[0] for key, values in parse_qs(url.query).items()}

    def length(self):
        try:
            return int(self.headers.get('Content-Length', ''))
        except ValueError:
            return -1

    def do_OPTIONS(self):
        # only the "is the server on?" check may come from a page opened as a plain file
        if self.path == '/ping' and self.local():
            return self.head(204, 'text/plain', 0, [('Access-Control-Allow-Origin', '*'),
                                                    ('Access-Control-Allow-Private-Network', 'true')])
        self.head(403, 'text/plain', 0)

    def do_GET(self):
        url, query = self.parts()
        if url.path == '/favicon.ico':
            return self.head(204, 'image/x-icon', 0)
        if not self.allowed(url, query):
            return self.refuse(url)
        if url.path in ('/', '/index.html'):
            return self.get_page()
        if url.path == '/ping':
            return self.reply({'ok': True}, 200, (('Access-Control-Allow-Origin', '*'),))
        if url.path == '/phone':
            return self.reply({'links': phone_links() if self.local() else []})
        if url.path == '/state':
            return self.get_state(query)
        if url.path == '/media':
            return self.reply({'media': media_list()})
        if url.path.startswith('/media/'):
            return self.get_media(url.path[7:])
        if url.path == '/fetch':
            return self.start_download(query.get('url', ''))
        if url.path == '/status':
            return self.reply(JOBS.get(query.get('id', '')) or {'state': 'error', 'error': 'Unknown job'})
        self.reply({'error': 'not found'}, 404)

    def get_page(self):
        try:
            data = PAGE.read_bytes()
        except OSError:
            return self.reply({'error': 'dist/index.html is missing. Run build.py first.'}, 404)
        extra = [('Cache-Control', 'no-store'), ('X-Frame-Options', 'DENY')]
        if not self.local():
            extra.append(('Set-Cookie', 'wmk=%s; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax' % CODE))
        self.head(200, 'text/html; charset=utf-8', len(data), extra)
        self.wfile.write(data)

    def get_state(self, query):
        """Long polling: answers at once when there is news, else waits a few seconds for some."""
        if self.local():
            HOST_SEEN[0] = time.time()
        me = query.get('me', '-')
        full = query.get('epoch') != EPOCH
        try:
            since = int(query.get('since', '-1'))
        except ValueError:
            since = -1
        end = time.time() + WAIT
        with NEWS:
            while True:
                data = {key: value for key, (rev, who, value) in STATE.items()
                        if full or (rev > since and who != me)}
                left = end - time.time()
                if data or full or left <= 0 or REVISION[0] == 0:
                    break
                NEWS.wait(left)
            revision = REVISION[0]
        self.reply({'rev': revision, 'epoch': EPOCH, 'data': data, 'page': page_build(),
                    'host': time.time() - HOST_SEEN[0] < WAIT + 2})

    def get_media(self, mid):
        if not good_id(mid) or not media_paths(mid)[0].is_file():
            return self.reply({'error': 'not found'}, 404)
        try:
            ctype = json.loads(media_paths(mid)[1].read_text(encoding='utf-8'))['ctype']
        except (OSError, ValueError, KeyError):
            ctype = 'video/mp4'
        self.send_file(media_paths(mid)[0], ctype)

    def start_download(self, link):
        if not re.match(r'^https?://', link):
            return self.reply({'error': 'That is not a link'}, 400)
        jid = uuid.uuid4().hex[:10]
        JOBS[jid] = {'state': 'working', 'pct': 0, 'title': '', 'file': ''}
        threading.Thread(target=download, args=(JOBS[jid], link), daemon=True).start()
        self.reply({'id': jid})

    def do_POST(self):
        url, query = self.parts()
        if not self.allowed(url, query):
            return self.refuse(url)
        if url.path == '/state':
            return self.post_state(query)
        if url.path == '/adopt':
            return self.adopt(query)
        self.reply({'error': 'not found'}, 404)

    def post_state(self, query):
        n = self.length()
        if not 0 < n <= MAX_STATE:
            return self.reply({'error': 'too big'}, 413)
        try:
            data = json.loads(self.rfile.read(n))
            if not good_layout(data):
                raise ValueError
        except ValueError:
            return self.reply({'error': 'bad layout'}, 400)
        who = query.get('from', '')[:20]
        with NEWS:
            REVISION[0] += 1
            for key, value in data.items():
                STATE[key] = (REVISION[0], who, value)
            revision = REVISION[0]
            NEWS.notify_all()
        self.reply({'rev': revision, 'epoch': EPOCH})

    def adopt(self, query):
        """Turn a finished link download into a shared video."""
        path = VIDEOS / os.path.basename(query.get('name', ''))
        if not query.get('name') or not path.is_file():
            return self.reply({'error': 'not found'}, 404)
        mid = 'M' + uuid.uuid4().hex[:12]
        try:
            os.link(path, media_paths(mid)[0])  # same file, no extra space
        except OSError:
            shutil.copyfile(path, media_paths(mid)[0])
        ctype = mimetypes.guess_type(path)[0] or 'video/mp4'
        self.reply(dict(write_meta(mid, query.get('title') or 'Video', ctype), sound=has_sound(path)))

    def do_PUT(self):
        url, query = self.parts()
        if not self.allowed(url, query):
            return self.refuse(url)
        mid = url.path[7:] if url.path.startswith('/media/') else ''
        ctype = self.headers.get('Content-Type', '')
        n = self.length()
        if not good_id(mid) or not re.fullmatch(r'(video|image)/[\w.+-]+', ctype):
            return self.reply({'error': 'bad file'}, 400)
        if not 0 < n <= MAX_MEDIA or shutil.disk_usage(SHARED).free < n + KEEP_FREE:
            return self.reply({'error': 'too big'}, 413)
        part = SHARED / ('%s.%s.part' % (mid, uuid.uuid4().hex[:6]))
        left = n
        try:
            with open(part, 'wb') as f:
                while left > 0:
                    chunk = self.rfile.read(min(CHUNK, left))
                    if not chunk:
                        break
                    f.write(chunk)
                    left -= len(chunk)
            if left:
                return  # the sender went away
            os.replace(part, media_paths(mid)[0])
        except OSError:
            return
        finally:
            part.unlink(missing_ok=True)
        self.reply(write_meta(mid, query.get('name') or 'Video', ctype))

    def do_DELETE(self):
        url, query = self.parts()
        if not self.allowed(url, query):
            return self.refuse(url)
        mid = url.path[7:] if url.path.startswith('/media/') else ''
        if not good_id(mid):
            return self.reply({'error': 'bad file'}, 400)
        for path in media_paths(mid):
            path.unlink(missing_ok=True)
        self.reply({'ok': True})


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        # a page that closes while it waits for an answer is normal
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            super().handle_error(request, client_address)


if __name__ == '__main__':
    server = Server(('0.0.0.0', PORT), Handler)
    print('Wall mapper is on: http://127.0.0.1:%d/  (Ctrl C stops it)' % PORT, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
