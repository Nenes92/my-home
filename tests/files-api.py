import os,tempfile,importlib.util,unittest,threading,urllib.request,json,subprocess,shutil
from unittest.mock import patch
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp:
    os.environ["MY_FILES_ROOT"]=tmp
    os.environ["MY_FILES_TOKEN"]="x"*64
    spec=importlib.util.spec_from_file_location("files_api",Path(__file__).parent.parent/"nas/files-api.py")
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    class Test(unittest.TestCase):
        def test_operations(self):
            m.action({"op":"mkdir","parent":"","name":"Documenti"})
            (m.ROOT/"a.txt").write_text("test")
            self.assertTrue({"Documenti","a.txt"}.issubset({x["name"] for x in m.listdir("")}))
            m.action({"op":"copy","path":"a.txt","parent":"Documenti"})
            with self.assertRaises(m.Error):m.action({"op":"copy","path":"a.txt","parent":"Documenti"})
            m.action({"op":"rename","path":"Documenti/a.txt","name":"b.txt"})
            m.action({"op":"trash","path":"a.txt"})
            self.assertTrue((m.ROOT/m.TRASH/"a.txt").exists())
            p=m.ROOT/"Documenti/b.txt"
            m.action({"op":"text","path":"Documenti/b.txt","text":"edited","revision":p.stat().st_mtime_ns})
            self.assertEqual(p.read_text(),"edited")
            with self.assertRaises(m.Error):m.path("../etc")
            (m.ROOT/"link").symlink_to("/etc")
            with self.assertRaises(m.Error):m.path("link/passwd")
            self.assertNotIn("link",[x["name"] for x in m.listdir("")])
        def test_media(self):
            p=m.ROOT/"camera.CR3";p.write_bytes(b"dummy raw")
            self.assertEqual(m.kind(p),"raw")
            with patch.object(m.subprocess,"run",return_value=subprocess.CompletedProcess([],0,b"\xff\xd8mock-preview",b"")):
                self.assertEqual(m.raw_preview(p),b"\xff\xd8mock-preview")
            self.assertEqual(p.read_bytes(),b"dummy raw")
            if shutil.which("ffmpeg"):
                v=m.ROOT/"clip.avi"
                subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","color=c=red:s=320x240:r=10","-t","1","-c:v","mpeg4",str(v)],check=True)
                self.assertEqual(m.kind(v),"video")
                before=v.read_bytes();self.assertEqual(m.video_preview(v)[4:8],b"ftyp");self.assertEqual(v.read_bytes(),before)
        def test_covers_and_info(self):
            album=m.ROOT/"Album";album.mkdir()
            sidecar=album/"._clip.mpg";sidecar.write_bytes(b"metadata")
            (album/".DS_Store").write_bytes(b"metadata")
            self.assertEqual(m.listdir("Album"),[])
            self.assertTrue(sidecar.exists())
            if shutil.which("ffmpeg"):
                photo=album/"photo.png"
                # A tiny valid image generated locally.
                subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","color=c=red:s=64x64","-frames:v","1","-threads","1",str(photo)],check=True)
                before=photo.read_bytes()
                self.assertEqual(m.folder_cover("Album")[:2],b"\xff\xd8")
                self.assertEqual(m.folder_cover("Album","Album/photo.png")[:2],b"\xff\xd8")
                self.assertEqual(m.file_info("Album/photo.png")["streams"][0]["width"],64)
                self.assertEqual(photo.read_bytes(),before)
                empty=m.ROOT/"Empty";empty.mkdir()
                with self.assertRaises(m.Error):m.folder_cover("Empty","Album/photo.png")
        def test_http(self):
            h=m.ThreadingHTTPServer(("127.0.0.1",0),m.Handler);threading.Thread(target=h.serve_forever,daemon=True).start()
            base="http://127.0.0.1:"+str(h.server_port)+"/myhome-api"
            headers={"Authorization":"Bearer "+"x"*64,"Origin":m.ORIGIN}
            try:
                with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(base+"/list")
                self.assertEqual(e.exception.code,401)
                q=urllib.request.Request(base+"/upload?name=uploaded.mp3",data=b"abcdef",headers=headers,method="PUT")
                self.assertEqual(urllib.request.urlopen(q).status,201)
                q=urllib.request.Request(base+"/ticket?path=uploaded.mp3",headers=headers)
                ticket=json.load(urllib.request.urlopen(q))["ticket"]
                q=urllib.request.Request(base+"/content?ticket="+ticket,headers={"Range":"bytes=1-3"})
                r=urllib.request.urlopen(q);self.assertEqual(r.status,206);self.assertEqual(r.read(),b"bcd")
                q=urllib.request.Request(base+"/list",headers={**headers,"Origin":"https://evil.example"})
                with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(q)
                self.assertEqual(e.exception.code,403)
            finally: h.shutdown();h.server_close()
    unittest.main()

