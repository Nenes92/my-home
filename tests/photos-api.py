import sys, tempfile, os, unittest
from pathlib import Path
from unittest.mock import patch
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'nas'))
import photos
class PhotosTest(unittest.TestCase):
 def test_archive(self):
  with tempfile.TemporaryDirectory() as d:
   m=Path(d); r=m/'Fotografia';r.mkdir();(r/'Viaggi').mkdir();(r/'segreto.txt').write_text('private');(r/'.hidden').mkdir();(r/'link').symlink_to(m);Image.new('RGB',(800,600),'teal').save(r/'foto.jpg')
   with patch.dict(os.environ, {'MY_PHOTOS_ROOT':str(r)}),patch('os.path.ismount',return_value=True):
    root=photos.root_dir(d);self.assertEqual(root,r)
    self.assertEqual([x['name'] for x in photos.list_folder(root,'')['items']],['Viaggi','foto.jpg'])
    for path in ('../segreto.txt','link','/etc/passwd','.hidden','Viaggi/../foto.jpg'):
     with self.assertRaises((ValueError,OSError)):photos.resolve_path(root,path)
    data=photos.preview(root,'foto.jpg');self.assertEqual(data[:2],b'\xff\xd8');self.assertEqual(Image.open(__import__('io').BytesIO(data)).size,(400,300))
    before=(r/'foto.jpg').read_bytes();photos.preview(root,'foto.jpg',True);self.assertEqual((r/'foto.jpg').read_bytes(),before)
   with patch.dict(os.environ, {'MY_PHOTOS_ROOT':str(r)}),patch('os.path.ismount',return_value=False):
    with self.assertRaises(ValueError):photos.root_dir(d)
if __name__=='__main__':unittest.main()
