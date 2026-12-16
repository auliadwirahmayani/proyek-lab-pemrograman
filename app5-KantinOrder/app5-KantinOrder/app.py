import os, sqlite3, secrets
from datetime import datetime, timedelta
from functools import wraps
from flask import Flask, g, render_template, request, redirect, url_for, session, flash, abort
from werkzeug.security import generate_password_hash, check_password_hash

ROOT=os.path.dirname(os.path.abspath(__file__)); DB=os.path.join(ROOT,'kantinorder.db')
app=Flask(__name__); app.secret_key=os.environ.get('SECRET_KEY','dev-only-change-this-secret')
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='Lax')

def db():
    if 'db' not in g:
        g.db=sqlite3.connect(DB); g.db.row_factory=sqlite3.Row; g.db.execute('PRAGMA foreign_keys=ON')
    return g.db
@app.teardown_appcontext
def close_db(e):
    c=g.pop('db',None)
    if c: c.close()
def init_db():
    c=sqlite3.connect(DB); c.execute('PRAGMA foreign_keys=ON')
    c.executescript('''CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE, password_hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS menu_items(id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT DEFAULT '', category TEXT DEFAULT 'Makanan', price INTEGER NOT NULL CHECK(price>=0), stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0), available INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, customer TEXT NOT NULL, contact TEXT NOT NULL, pickup TEXT NOT NULL, notes TEXT DEFAULT '', total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Menunggu konfirmasi', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS order_items(id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, menu_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL, name TEXT NOT NULL, price INTEGER NOT NULL, qty INTEGER NOT NULL, subtotal INTEGER NOT NULL);''')
    if not c.execute("SELECT id FROM users WHERE username='admin'").fetchone(): c.execute('INSERT INTO users(username,password_hash) VALUES(?,?)',('admin',generate_password_hash(os.environ.get('ADMIN_PASSWORD','kantin123'))))
    if not c.execute('SELECT id FROM menu_items LIMIT 1').fetchone():
        c.executemany('INSERT INTO menu_items(name,description,category,price,stock) VALUES(?,?,?,?,?)',[
        ('Nasi Ayam Geprek','Nasi, ayam geprek, dan lalapan.','Makanan',15000,20),('Nasi Telur Sambal','Nasi, telur, sambal, dan sayuran.','Makanan',12000,18),('Mie Goreng','Mie goreng rumahan dengan telur.','Makanan',13000,15),('Roti Bakar Cokelat','Roti panggang dengan cokelat.','Camilan',10000,12),('Es Teh','Teh manis dingin.','Minuman',4000,30),('Kopi Susu','Kopi susu dingin.','Minuman',10000,15)])
    c.commit(); c.close()
def seller(fn):
    @wraps(fn)
    def wrap(*a,**kw):
        if not session.get('seller'): return redirect(url_for('login',next=request.path))
        return fn(*a,**kw)
    return wrap
app.jinja_env.filters['idr']=lambda n:'Rp'+format(n,',.0f').replace(',','.')
@app.route('/')
def index():
    items=db().execute('SELECT * FROM menu_items WHERE available=1 AND stock>0 ORDER BY category,name').fetchall()
    return render_template('index.html',items=items)
@app.post('/cart/add/<int:i>')
def add(i):
    item=db().execute('SELECT * FROM menu_items WHERE id=? AND available=1',(i,)).fetchone()
    if not item or item['stock']<1: flash('Menu tidak tersedia atau stok habis.','error')
    else:
        cart=session.get('cart',{}); q=max(1,min(20,int(request.form.get('qty',1))))
        if int(cart.get(str(i),0))+q>item['stock']: flash('Jumlah melebihi stok tersedia.','error')
        else: cart[str(i)]=int(cart.get(str(i),0))+q; session['cart']=cart; flash('Menu ditambahkan.','ok')
    return redirect(url_for('index'))
@app.route('/cart',methods=['GET','POST'])
def cart():
    c=db(); rows=[]; total=0
    for k,q in session.get('cart',{}).items():
        it=c.execute('SELECT * FROM menu_items WHERE id=?',(k,)).fetchone()
        if it: rows.append((it,int(q),it['price']*int(q))); total+=it['price']*int(q)
    if request.method=='POST':
        new={}; invalid=[]
        for it,q,_ in rows:
            raw=request.form.get(str(it['id']), str(q))
            try: n=int(raw)
            except (TypeError,ValueError):
                invalid.append(it['name']); continue
            if n==0:  # quantity zero means remove this item
                continue
            if n<1 or n>it['stock']:
                invalid.append(it['name']); new[str(it['id'])]=q
            else:
                new[str(it['id'])]=n
        session['cart']=new
        if invalid: flash('Jumlah tidak valid atau melebihi stok untuk: '+', '.join(invalid)+'. Keranjang dipertahankan; periksa stok dan jumlah.','error')
        else: flash('Jumlah keranjang berhasil diperbarui.','ok')
        return redirect(url_for('cart'))
    return render_template('cart.html',rows=rows,total=total)
@app.route('/checkout',methods=['GET','POST'])
def checkout():
    c=db(); rows=[]; total=0
    for k,q in session.get('cart',{}).items():
        it=c.execute('SELECT * FROM menu_items WHERE id=?',(k,)).fetchone()
        if it and it['available'] and it['stock']>=int(q): rows.append((it,int(q),it['price']*int(q))); total+=it['price']*int(q)
    if not rows: flash('Keranjang kosong atau stok berubah.','error'); return redirect(url_for('index'))
    if request.method=='POST':
        name=request.form.get('customer','').strip(); contact=request.form.get('contact','').strip(); pickup=request.form.get('pickup','')
        try: when=datetime.strptime(pickup,'%Y-%m-%dT%H:%M')
        except ValueError: when=None
        if len(name)<2 or len(name)>80 or len(contact)<8 or len(contact)>20 or not when or not datetime.now()+timedelta(minutes=15)<=when<=datetime.now()+timedelta(days=2):
            flash('Periksa nama, nomor kontak, dan waktu pengambilan (15 menit sampai 2 hari ke depan).','error')
            return render_template('checkout.html',rows=rows,total=total)
        try:
            c.execute('BEGIN IMMEDIATE')
            for it,q,_ in rows:
                fresh=c.execute('SELECT stock,available FROM menu_items WHERE id=?',(it['id'],)).fetchone()
                if not fresh or not fresh['available'] or fresh['stock']<q: raise ValueError()
            code='KO-'+secrets.token_hex(3).upper()
            oid=c.execute('INSERT INTO orders(code,customer,contact,pickup,notes,total) VALUES(?,?,?,?,?,?)',(code,name,contact,when.strftime('%Y-%m-%d %H:%M'),request.form.get('notes','')[:300],total)).lastrowid
            for it,q,sub in rows:
                c.execute('INSERT INTO order_items(order_id,menu_id,name,price,qty,subtotal) VALUES(?,?,?,?,?,?)',(oid,it['id'],it['name'],it['price'],q,sub))
                c.execute('UPDATE menu_items SET stock=stock-? WHERE id=?',(q,it['id']))
            c.commit(); session.pop('cart',None); return redirect(url_for('confirmation',code=code))
        except (sqlite3.Error,ValueError): c.rollback(); flash('Pesanan gagal disimpan atau stok berubah. Coba lagi.','error'); return redirect(url_for('cart'))
    return render_template('checkout.html',rows=rows,total=total)
@app.route('/order/<code>')
def confirmation(code):
    c=db(); order=c.execute('SELECT * FROM orders WHERE code=?',(code,)).fetchone()
    if not order: abort(404)
    items=c.execute('SELECT * FROM order_items WHERE order_id=?',(order['id'],)).fetchall()
    return render_template('confirmation.html',order=order,items=items)
@app.route('/login',methods=['GET','POST'])
def login():
    if request.method=='POST':
        u=db().execute('SELECT * FROM users WHERE username=?',(request.form.get('username','').strip(),)).fetchone()
        if u and check_password_hash(u['password_hash'],request.form.get('password','')):
            session.clear(); session['seller']=u['id']; return redirect(url_for('admin'))
        flash('Username atau password salah.','error')
    return render_template('login.html')
@app.post('/logout')
@seller
def logout(): session.clear(); return redirect(url_for('index'))
@app.route('/admin')
@seller
def admin():
    c=db(); orders=c.execute('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100').fetchall(); counts=c.execute('SELECT status,COUNT(*) n FROM orders GROUP BY status').fetchall()
    return render_template('admin.html',orders=orders,counts=counts)
@app.post('/admin/order/<int:oid>')
@seller
def status(oid):
    allowed=['Diterima','Sedang disiapkan','Siap diambil','Selesai','Ditolak']; s=request.form.get('status')
    if s not in allowed: abort(400)
    if not db().execute('SELECT id FROM orders WHERE id=?',(oid,)).fetchone(): abort(404)
    db().execute('UPDATE orders SET status=? WHERE id=?',(s,oid)); db().commit(); flash('Status pesanan diperbarui.','ok'); return redirect(url_for('admin'))
@app.route('/admin/menu',methods=['GET','POST'])
@seller
def menus():
    c=db()
    if request.method=='POST':
        name=request.form.get('name','').strip(); category=request.form.get('category','Makanan').strip(); desc=request.form.get('description','').strip()[:200]
        try: price=int(request.form.get('price',0)); stock=int(request.form.get('stock',0))
        except ValueError: price=-1; stock=-1
        if not name or price<0 or stock<0 or price>10000000 or stock>10000: flash('Data menu tidak valid.','error')
        else: c.execute('INSERT INTO menu_items(name,description,category,price,stock) VALUES(?,?,?,?,?)',(name,desc,category,price,stock)); c.commit(); flash('Menu ditambahkan.','ok')
        return redirect(url_for('menus'))
    return render_template('menus.html',items=c.execute('SELECT * FROM menu_items ORDER BY category,name').fetchall())
@app.post('/admin/menu/<int:i>')
@seller
def update_menu(i):
    c=db(); name=request.form.get('name','').strip(); category=request.form.get('category','Makanan').strip(); desc=request.form.get('description','')[:200]
    try: price=int(request.form.get('price',0)); stock=int(request.form.get('stock',0))
    except ValueError: price=-1; stock=-1
    available=1 if request.form.get('available') else 0
    if not name or price<0 or stock<0: flash('Data menu tidak valid.','error')
    else: c.execute('UPDATE menu_items SET name=?,category=?,description=?,price=?,stock=?,available=? WHERE id=?',(name,category,desc,price,stock,available,i)); c.commit(); flash('Menu diperbarui.','ok')
    return redirect(url_for('menus'))
@app.get('/health')
def health(): return {'status':'ok','app':'KantinOrder'}
@app.errorhandler(404)
def missing(e): return render_template('404.html'),404
if __name__=='__main__':
    init_db(); app.run(host='127.0.0.1',port=int(os.environ.get('PORT',5000)),debug=os.environ.get('FLASK_DEBUG')=='1')
