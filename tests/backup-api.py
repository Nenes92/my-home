#!/usr/bin/env python3
"""Contract tests for the isolated NAS backup API using a temporary directory."""
import importlib.util, json, os, pathlib, tempfile, threading, unittest, urllib.request, urllib.error
from http.server import ThreadingHTTPServer
spec=importlib.util.spec_from_file_location('backupapi', pathlib.Path(__file__).parent.parent/'nas'/'backup-api.py')
api=importlib.util.module_from_spec(spec);spec.loader.exec_module(api)
class TestBackup(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();api.ROOT=pathlib.Path(self.tmp.name);api.TOKEN='t'*64
  self.server=ThreadingHTTPServer(('127.0.0.1',0),api.Handler);self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
 def tearDown(self):
  self.server.shutdown();self.server.server_close();self.tmp.cleanup()
 def send(self,app='amara',value=None,origin=api.GITHUB,token=None,source='a'*32):
  if value is None:value={'format':'amara-diary','version':1,'profile':{},'events':[],'plans':[]}
  body=json.dumps(value).encode()
  req=urllib.request.Request('http://127.0.0.1:'+str(self.server.server_port)+'/myhome-backups/backup',data=body,headers={'Origin':origin,'Authorization':'Bearer '+(token if token is not None else api.TOKEN),'X-Backup-App':app,'X-Backup-Source':source,'Content-Type':'application/json'})
  try:
   with urllib.request.urlopen(req) as r:return r.status,json.load(r)
  except urllib.error.HTTPError as e:return e.code,json.load(e)
 def test_immutable_and_separated(self):
  a,b=self.send(),self.send()
  self.assertEqual((a[0],b[0]),(201,201));self.assertNotEqual(a[1]['file'],b[1]['file'])
  self.assertEqual(len(list(api.ROOT.rglob('*.json'))),2)
  self.assertEqual(self.send(source='b'*32)[0],201)
  self.assertEqual(len(list((api.ROOT/'Vita di Amara').iterdir())),2)
 def test_credentials_and_origin(self):
  self.assertEqual(self.send(token='wrong')[0],401)
  self.assertEqual(self.send(origin='https://other.invalid')[0],403)
  self.assertEqual(self.send(source='../evil')[0],400)
  self.assertFalse(list(api.ROOT.iterdir()))
 def test_formats_and_no_overwrite(self):
  self.assertEqual(self.send()[0],201)
  self.assertEqual(self.send(value={'broken':True})[0],400)
  self.assertEqual(len(list(api.ROOT.rglob('*.json'))),1)
  self.assertEqual(self.send('my-plants',{'format':'my-plants','version':2,'plants':[],'events':[],'settings':{}})[0],201)
  self.assertEqual(self.send('smart-home',{'format':'my-home-smart-backup','version':1,'inventory':{'rooms':[],'devices':[]}})[0],201)
  state={'version':1,'profile':{},'entries':[]}
  self.assertEqual(self.send('budgeting',state)[0],403)
  self.assertEqual(self.send('budgeting',state,api.BUDGET)[0],201)
 def test_symlink_rejected(self):
  with tempfile.TemporaryDirectory() as external:
   (api.ROOT/'Vita di Amara').symlink_to(external,target_is_directory=True)
   self.assertEqual(self.send()[0],400);self.assertFalse(list(pathlib.Path(external).iterdir()))
if __name__=='__main__':unittest.main()
