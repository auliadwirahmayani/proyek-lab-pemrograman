# Basic integration checks. Run after installing requirements with: python -m unittest discover -s tests -v
import os, tempfile, unittest
from datetime import datetime, timedelta
import app as mod
class AppTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.NamedTemporaryFile(delete=False); self.tmp.close(); self.old=mod.DB; mod.DB=self.tmp.name; mod.init_db(); mod.app.config['TESTING']=True; self.client=mod.app.test_client()
 def tearDown(self):
  mod.DB=self.old
  try: os.unlink(self.tmp.name)
  except OSError: pass
 def test_health(self): self.assertEqual(self.client.get('/health').json['status'],'ok')
 def test_catalog(self): self.assertIn(b'Nasi Ayam Geprek',self.client.get('/').data)
 def test_admin_requires_login(self): self.assertEqual(self.client.get('/admin').status_code,302)
 def test_customer_checkout(self):
  self.client.post('/cart/add/1',data={'qty':'2'}); when=(datetime.now()+timedelta(minutes=40)).strftime('%Y-%m-%dT%H:%M')
  r=self.client.post('/checkout',data={'customer':'Tester','contact':'081234567890','pickup':when,'notes':'test'},follow_redirects=True)
  self.assertEqual(r.status_code,200); self.assertIn(b'Pesanan berhasil dibuat',r.data)
 def test_seller_login(self):
  r=self.client.post('/login',data={'username':'admin','password':'kantin123'},follow_redirects=True)
  self.assertEqual(r.status_code,200); self.assertIn(b'Ringkasan pesanan',r.data)
if __name__=='__main__': unittest.main()
