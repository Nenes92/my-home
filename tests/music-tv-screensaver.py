import importlib.util
import ipaddress
import json
from pathlib import Path
import threading
import unittest
import urllib.error
import urllib.request

spec=importlib.util.spec_from_file_location('music',Path(__file__).resolve().parents[1]/'server/music-tv-screensaver.py')
music=importlib.util.module_from_spec(spec);spec.loader.exec_module(music)

def player(id,name,status='playing',**attributes):
    return {'entity_id':'media_player.'+id,'state':status,'attributes':{'friendly_name':name,**attributes}}

class Tests(unittest.TestCase):
    def test_group_album(self):
        g=player('open_space_studio','OpenSpace Studio',media_title='One',media_artist='Artist',media_album_name='Album',entity_picture='/api/media_player_proxy/foo?token=hidden')
        state,pic=music.choose([g]);self.assertEqual(state['title'],'One');self.assertEqual(state['album'],'Album');self.assertNotIn('token',str(state));self.assertIn('hidden',pic)
    def test_spotify_fallback(self):
        g=player('tutta_la_casa','Tutta la casa',media_title='One')
        s=player('spotify_test','Spotify',source='Tutta la casa',media_title='One',media_artist='Artist',entity_picture='https://i.scdn.co/image/test')
        state,pic=music.choose([g,s]);self.assertEqual(state['artist'],'Artist');self.assertEqual(pic,'https://i.scdn.co/image/test')
    def test_pause_idle(self):
        self.assertEqual(music.choose([player('open_space_studio','OpenSpace Studio','paused',media_title='One')])[0],{'playing':False})
        self.assertEqual(music.choose([player('soundbar','Soundbar',media_title='One')])[0],{'playing':False})
        self.assertEqual(music.choose([player('spotify_test','Spotify',source='Phone',media_title='One')])[0],{'playing':False})
    def test_proxy_allowlist(self):
        m=music.Music('http://127.0.0.1:18123','secret')
        rejected=['http://192.168.1.1/foo','https://other.invalid/image','//other.invalid/img','https://i.scdn.co@other.invalid/foo']
        for url in rejected:self.assertIsNone(m.artwork(url))
        calls=[]
        m.get=lambda url,auth,limit:(calls.append((url,auth)) or (b'png','image/png'))
        self.assertTrue(m.artwork('/api/media_player_proxy/foo?token=x'))
        self.assertTrue(m.artwork('https://i.scdn.co/image/test'))
        self.assertEqual(calls,[('http://127.0.0.1:18123/api/media_player_proxy/foo?token=x',True),('https://i.scdn.co/image/test',False)])
    def test_server_readonly(self):
        m=music.Music('http://127.0.0.1:18123','secret')
        m.current={'playing':True,'title':'One','art':'/art/'+'a'*64}
        m.image=('a'*64,b'jpeg','image/jpeg')
        server=music.create_server('127.0.0.1',0,ipaddress.ip_network('127.0.0.0/8'),m)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        base='http://127.0.0.1:'+str(server.server_port)
        try:
            with urllib.request.urlopen(base+music.PAGE_PATH) as r:self.assertIn(b'My Home',r.read())
            with urllib.request.urlopen(base+'/now-playing') as r:self.assertEqual(json.load(r)['title'],'One')
            with urllib.request.urlopen(base+'/art/'+'a'*64) as r:self.assertEqual(r.read(),b'jpeg')
            for path in ['/api/states','/now-playing?url=http://foo','/art/'+'b'*64]:
                with self.assertRaises(urllib.error.HTTPError) as ctx:urllib.request.urlopen(base+path)
                self.assertEqual(ctx.exception.code,404)
            with self.assertRaises(urllib.error.HTTPError) as ctx:urllib.request.urlopen(urllib.request.Request(base+'/now-playing',data=b'x'))
            self.assertEqual(ctx.exception.code,405)
        finally:server.shutdown();server.server_close();thread.join()

if __name__=='__main__':unittest.main()
