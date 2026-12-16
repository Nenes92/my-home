#!/usr/bin/env python3
"""Read-only, LAN-only artwork display for My Home. Python standard library only."""
import argparse
import datetime as dt
import hashlib
import ipaddress
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

GROUPS = {'openspacestudio', 'tuttalacasa'}
ACTIVE = {'playing', 'buffering'}
PAGE_PATH = '/my-home-tv-musica/ascolto'
MAX_IMAGE = 8 * 1024 * 1024
PAGE = r'''<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>My Home · In ascolto</title><style>
*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;overflow:hidden;background:#050707;color:#f5f6f3;font-family:Arial,Helvetica,sans-serif;cursor:none}body{display:grid;place-items:center}.ambient{position:absolute;inset:-9%;background-position:center;background-size:cover;filter:blur(75px) saturate(.72);opacity:0;transition:opacity 1.3s ease;transform:scale(1.09)}.ambient.active{opacity:.55}.shade{position:absolute;inset:0;background:linear-gradient(105deg,rgba(0,0,0,.60),rgba(7,12,12,.87) 83%),radial-gradient(ellipse at 30% 44%,transparent,#030505 95%)}.stage{position:relative;display:grid;grid-template-columns: minmax(0,46%) minmax(0,1fr);align-items:center;width:88vw;gap:6vw;max-width:1750px;opacity:0;transition:opacity .55s ease,transform .8s ease;transform:translateY(12px);will-change:transform,opacity}.stage.visible{opacity:1;transform:translateY(0)}.art{position:relative;aspect-ratio:1;width:min(100%,72vh);margin:auto;border-radius:clamp(14px,1.9vw,30px);box-shadow:0 40px 90px #0008;overflow:hidden;background:linear-gradient(135deg,#192622,#0a1515);display:grid;place-items:center}.art img{width:100%;height:100%;object-fit:cover;display:block}.art img[hidden]{display:none}.art-placeholder{font-size:clamp(80px,13vw,230px);color:#89b3a5;font-weight:200}.art-placeholder[hidden]{display:none}.details{min-width:0;padding:1vh 0}.group{font-size:clamp(13px,1.3vw,26px);color:#a7d7c3;font-weight:bold;letter-spacing:.14em;text-transform:uppercase;margin-bottom:3vh;display:flex;align-items:center;gap:14px}.dot{width:10px;height:10px;border-radius:100%;background:#83dfbd;box-shadow:0 0 15px #83dfbd80}.title{font-size:clamp(32px,5.25vw,100px);font-weight:750;line-height:1.04;letter-spacing:-.043em;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;margin:0 0 2.5vh}.artist{font-size:clamp(20px,2.7vw,49px);line-height:1.15;color:#d9dfda;font-weight:450;margin:0 0 1.4vh;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.album{font-size:clamp(15px,1.65vw,30px);color:#a7b6ac;line-height:1.3;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin:0}.progress{margin-top:5vh;max-width:100%}.progress[hidden]{display:none}.track{height:5px;border-radius:20px;background:#ffffff25;overflow:hidden}.fill{height:100%;width:0;background:#b8dfc7;border-radius:20px;transition:width .5s linear}.times{display:flex;justify-content:space-between;font-size:clamp(12px,1vw,18px);color:#a9b5b0;margin-top:12px;font-variant-numeric:tabular-nums}.idle{position:absolute;inset:0;display:grid;place-items:center;background:#050707;color:#66736c;opacity:0;pointer-events:none;transition:opacity .7s ease}.idle.visible{opacity:1}.idle span{font-size:clamp(14px,1.6vw,27px);letter-spacing:.08em}.idle.dark{background:#000}.idle.dark span{visibility:hidden}.full{position:fixed;right:20px;bottom:20px;padding:12px 20px;background:#1a2222;border:1px solid #ffffff25;border-radius:15px;color:#ddd;font:inherit;opacity:0;transition:opacity .3s;cursor:pointer}.full:focus,.full:hover,body.show-full .full{opacity:1}body:fullscreen .full{display:none}body.show-full{cursor:default}@media(max-width:700px) and (orientation:portrait){.stage{grid-template-columns:1fr;gap:5vh;width:83vw}.art{width:min(100%,43vh)}.title{font-size:clamp(30px,8vw,60px)}.artist{font-size:clamp(18px,5vw,36px)}.group{margin-bottom:1vh}.progress{margin-top:3vh}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><div class="ambient" id="ambient"></div><div class="shade"></div><main id="stage" class="stage" aria-live="polite"><div class="art"><img id="cover" alt="Copertina album" hidden><span id="placeholder" class="art-placeholder">♫</span></div><div class="details"><div class="group"><i class="dot"></i><span id="group"></span></div><h1 id="title" class="title"></h1><p id="artist" class="artist"></p><p id="album" class="album"></p><div id="progress" class="progress" hidden><div class="track"><div class="fill" id="fill"></div></div><div class="times"><span id="elapsed"></span><span id="duration"></span></div></div></div></main><div id="idle" class="idle visible"><span id="idle-label">In attesa della musica</span></div><button class="full" id="full" type="button">Schermo intero</button><script>
(function(){'use strict';var $=function(id){return document.getElementById(id)}, stage=$('stage'), idle=$('idle'), cover=$('cover'), ambient=$('ambient'), placeholder=$('placeholder'), current=null, lastArt='', missed=0, idleSince=Date.now(), pointerTimer=0, pollTimer=0;
function text(id,v){$(id).textContent=v||''}function duration(v){v=Math.max(0,Math.floor(v));var h=Math.floor(v/3600),m=Math.floor((v%3600)/60),s=v%60;return(h?h+':':'')+(h&&m<10?'0':'')+m+':'+(s<10?'0':'')+s}
function showIdle(message){if(!idle.classList.contains('visible'))idleSince=Date.now();current=null;stage.classList.remove('visible');ambient.classList.remove('active');idle.classList.add('visible');text('idle-label',message);idle.classList.toggle('dark',Date.now()-idleSince>30000);lastArt='';cover.removeAttribute('src');cover.hidden=true;placeholder.hidden=false;ambient.style.backgroundImage='none'}
function show(data){if(!data.playing){showIdle(data.error?'Connessione in attesa':'In attesa della musica');return}idleSince=Date.now();idle.classList.remove('visible','dark');stage.classList.add('visible');text('title',data.title);text('artist',data.artist);text('album',data.album!==data.title?data.album:'');text('group',data.group);document.title=data.title+' · My Home';if(data.art!==lastArt){lastArt=data.art||'';var art=lastArt;if(art&&/^\/art\/[a-f0-9]{64}$/.test(art)){cover.onload=function(){if(art!==lastArt)return;cover.hidden=false;placeholder.hidden=true;ambient.style.backgroundImage='url("'+art+'")';ambient.classList.add('active')};cover.onerror=function(){if(art!==lastArt)return;cover.hidden=true;placeholder.hidden=false;ambient.classList.remove('active');lastArt=''};cover.src=art}else{cover.removeAttribute('src');cover.hidden=true;placeholder.hidden=false;ambient.classList.remove('active')}}current={data:data,started:Date.now()};updateProgress()}
function updateProgress(){var p=$('progress');if(!current||typeof current.data.duration!=='number'||typeof current.data.position!=='number'||current.data.duration<=0){p.hidden=true;return}var d=current.data.duration,v=Math.min(d,Math.max(0,current.data.position+(Date.now()-current.started)/1000));p.hidden=false;$('fill').style.width=(100*v/d)+'%';text('elapsed',duration(v));text('duration',duration(d))}
function poll(){clearTimeout(pollTimer);var request=new XMLHttpRequest();request.open('GET','/now-playing',true);request.timeout=5000;request.onload=function(){try{if(request.status!==200)throw Error();show(JSON.parse(request.responseText));missed=0}catch(e){fail()}finally{pollTimer=setTimeout(poll,2600)}};request.onerror=request.ontimeout=function(){fail();pollTimer=setTimeout(poll,3500)};request.send()}
function fail(){if(++missed>=2)showIdle('Connessione in attesa')}
function fullscreen(){var el=document.documentElement,fn=el.requestFullscreen||el.webkitRequestFullscreen;if(fn){try{var r=fn.call(el);if(r&&r.catch)r.catch(function(){})}catch(e){}}}
$('full').onclick=fullscreen;document.addEventListener('keydown',function(e){if(e.key==='f'||e.key==='F')fullscreen()});document.addEventListener('mousemove',function(){document.body.classList.add('show-full');clearTimeout(pointerTimer);pointerTimer=setTimeout(function(){document.body.classList.remove('show-full')},2300)});setInterval(function(){updateProgress();if(idle.classList.contains('visible')&&Date.now()-idleSince>30000)idle.classList.add('dark')},1000);poll();})();
</script></body></html>'''


def norm(value):
    return re.sub(r'[^a-z0-9]+', '', str(value or '').lower())


def attrs(state):
    return state.get('attributes', {}) if isinstance(state, dict) else {}


def group_state(state):
    a = attrs(state)
    return str(state.get('entity_id', '')).startswith('media_player.') and (norm(a.get('friendly_name')) in GROUPS or norm(str(state.get('entity_id', '')).split('.', 1)[-1]) in GROUPS)


def spotify_state(state):
    return str(state.get('entity_id', '')).startswith('media_player.spotify')


def clean(value, maxlen=250):
    return str(value or '').strip()[:maxlen]


def number(value):
    return float(value) if type(value) in (float, int) and 0 <= value < 100000 else None


def choose(states, now=None):
    now = time.time() if now is None else now
    groups = [s for s in states if group_state(s)]
    sp = [s for s in states if spotify_state(s) and norm(attrs(s).get('source')) in GROUPS and s.get('state') in ACTIVE]
    active = [s for s in groups if s.get('state') in ACTIVE and attrs(s).get('media_title')]
    active.sort(key=lambda s: s.get('state') != 'playing')
    # Prefer the actually active group, then the Spotify integration if it reports that same group.
    if len(active) > 1 and len(sp) == 1:
        preferred = [s for s in active if norm(attrs(s).get('friendly_name')) == norm(attrs(sp[0]).get('source'))]
        if preferred:
            active = preferred
    player = active[0] if active else sp[0] if len(sp) == 1 and attrs(sp[0]).get('media_title') else None
    if not player:
        return {'playing': False}, ''
    a = attrs(player)
    matching = next((attrs(s) for s in sp if attrs(s).get('media_title') == a.get('media_title') and (not a.get('media_artist') or not attrs(s).get('media_artist') or attrs(s).get('media_artist') == a.get('media_artist'))), {})
    is_sp = spotify_state(player)
    group = a.get('source') if is_sp else a.get('friendly_name') or player.get('entity_id', '')
    position = number(a.get('media_position'))
    duration = number(a.get('media_duration'))
    if position is None:
        position = number(matching.get('media_position'))
    if duration is None:
        duration = number(matching.get('media_duration'))
    stamp = a.get('media_position_updated_at') or matching.get('media_position_updated_at')
    if position is not None and stamp and player.get('state') == 'playing':
        try:
            delta = now - dt.datetime.fromisoformat(str(stamp).replace('Z', '+00:00')).timestamp()
            position += max(0, min(delta, duration or 3600))
        except (ValueError, TypeError, OverflowError):
            pass
    if position is not None and duration is not None:
        position = min(position, duration)
    return {'playing': True, 'title': clean(a.get('media_title')), 'artist': clean(a.get('media_artist') or matching.get('media_artist')), 'album': clean(a.get('media_album_name') or matching.get('media_album_name')), 'group': clean(group, 80), 'position': position, 'duration': duration}, a.get('entity_picture') or matching.get('entity_picture') or ''


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())


class Music:
    def __init__(self, base, token):
        self.base, self.token = base.rstrip('/'), token
        self.lock = threading.Lock()
        self.current, self.cover_url, self.image = {'playing': False}, '', None
        self.ids, self.last_discovery = [], 0

    def get(self, url, authenticated, limit, timeout=4):
        headers = {'User-Agent': 'MyHomeMusicTV/1', 'Accept': 'application/json' if limit > MAX_IMAGE else '*/*'}
        if authenticated:
            headers['Authorization'] = 'Bearer ' + self.token
        with OPENER.open(urllib.request.Request(url, headers=headers), timeout=timeout) as response:
            data = response.read(limit + 1)
            if len(data) > limit:
                raise ValueError('Response too large')
            return data, response.headers.get_content_type()

    def states(self):
        if not self.ids or time.monotonic() - self.last_discovery > 90:
            raw, _ = self.get(self.base + '/api/states', True, 12 * 1024 * 1024)
            states = json.loads(raw)
            available = [s for s in states if isinstance(s, dict) and (group_state(s) or spotify_state(s))]
            self.ids = [s['entity_id'] for s in available if re.fullmatch(r'media_player\.[a-z0-9_]+', s.get('entity_id', ''))]
            self.last_discovery = time.monotonic()
            return available
        result = []
        for entity in self.ids:
            try:
                raw, _ = self.get(self.base + '/api/states/' + entity, True, 256 * 1024)
                result.append(json.loads(raw))
            except urllib.error.HTTPError as error:
                if error.code == 404:
                    self.last_discovery = 0
                else:
                    raise
        return result

    def artwork(self, value):
        if not isinstance(value, str) or not value:
            return None
        parts = urllib.parse.urlsplit(value)
        if value.startswith(('/api/media_player_proxy/', '/api/image_proxy/')) and not parts.netloc and not parts.scheme:
            url, auth = self.base + value, True
        elif parts.scheme == 'https' and parts.hostname and (parts.hostname.endswith('.scdn.co') or parts.hostname.endswith('.spotifycdn.com')) and not parts.username and not parts.password and parts.port in (None, 443):
            url, auth = value, False
        else:
            return None
        data, content_type = self.get(url, auth, MAX_IMAGE)
        if content_type not in {'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'}:
            return None
        return hashlib.sha256(data).hexdigest(), data, content_type

    def update(self):
        try:
            state, picture = choose(self.states())
            if state['playing'] and picture:
                # Never expose the HA image URL or any token to the browser. Serve only image bytes.
                if picture != self.cover_url or not self.image:
                    try:
                        image = self.artwork(picture)
                    except (OSError, ValueError, urllib.error.URLError):
                        image = None
                    with self.lock:
                        self.image, self.cover_url = image, picture
                else:
                    image = self.image
                if image:
                    state['art'] = '/art/' + image[0]
            else:
                with self.lock:
                    self.image, self.cover_url = None, ''
            with self.lock:
                self.current = state
        except (OSError, ValueError, TypeError, urllib.error.URLError):
            with self.lock:
                self.current, self.cover_url, self.image = {'playing': False, 'error': True}, '', None

    def run(self):
        while True:
            self.update()
            time.sleep(2.5)


def create_server(bind, port, allowed, music):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass  # Don't put tracks, source URLs, or authentication details in logs.

        def reply(self, body, content_type, status=200, cache='no-store'):
            self.send_response(status)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', cache)
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            self.end_headers()
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def do_GET(self):
            if ipaddress.ip_address(self.client_address[0]) not in allowed:
                return self.reply(b'Forbidden', 'text/plain', 403)
            # Exact paths only; no arbitrary URL proxy, no HA API passthrough.
            if self.path in ('/', PAGE_PATH, PAGE_PATH + '/'):
                return self.reply(PAGE.encode(), 'text/html; charset=utf-8')
            if self.path == '/now-playing':
                with music.lock:
                    body = json.dumps(music.current, ensure_ascii=False).encode()
                return self.reply(body, 'application/json; charset=utf-8')
            if re.fullmatch(r'/art/[a-f0-9]{64}', self.path):
                with music.lock:
                    image = music.image
                if image and self.path == '/art/' + image[0]:
                    return self.reply(image[1], image[2], cache='private, max-age=3600')
            return self.reply(b'Not found', 'text/plain', 404)

        def do_POST(self):
            self.reply(b'Method not allowed', 'text/plain', 405)

    return ThreadingHTTPServer((bind, port), Handler)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--bind', required=True)
    parser.add_argument('--subnet', required=True)
    parser.add_argument('--port', type=int, default=18124)
    parser.add_argument('--ha', default='http://127.0.0.1:18123')
    parser.add_argument('--token-file', required=True)
    args = parser.parse_args()
    allowed = ipaddress.ip_network(args.subnet, strict=False)
    if ipaddress.ip_address(args.bind) not in allowed or not allowed.is_private:
        parser.error('Bind address must belong to a private subnet.')
    token = Path(args.token_file).read_text().strip()
    if not token:
        parser.error('Missing token.')
    parsed = urllib.parse.urlsplit(args.ha)
    if parsed.scheme != 'http' or parsed.hostname != '127.0.0.1' or parsed.username or parsed.password or parsed.path not in ('', '/') or parsed.query or parsed.fragment:
        parser.error('Use the existing local Home Assistant proxy.')
    music = Music(args.ha, token)
    server = create_server(args.bind, args.port, allowed, music)
    threading.Thread(target=music.run, daemon=True).start()
    print('My Home music screen ready.', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
