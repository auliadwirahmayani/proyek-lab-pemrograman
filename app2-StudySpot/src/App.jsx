const spots = [
  {
    title: 'Sudut yang belum diberi nama',
    note: 'Koleksi tempat belajar akan segera hadir',
    image:
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=85',
    className: 'spot-card--wide',
  },
  {
    title: 'Ruang untuk fokus',
    note: 'Temukan suasana yang cocok untukmu',
    image:
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=85',
    className: 'spot-card--small',
  },
]

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d="M3 10h13M11 5l5 5-5 5" />
    </svg>
  )
}

function App() {
  return (
    <div className="site-shell" id="top">
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="StudySpot beranda">
          <span className="wordmark__mark">✳</span>
          <span>Study<span>Spot</span></span>
        </a>
        <nav className="main-nav" aria-label="Navigasi utama">
          <a href="#jelajahi">Jelajahi</a>
          <a href="#cerita">Cerita kami</a>
          <a href="#panduan">Panduan</a>
        </nav>
        <a className="header-link" href="#jelajahi">
          Lihat semua <ArrowIcon />
        </a>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <p className="eyebrow"><span className="eyebrow__dot" /> Panduan kecil untuk hari yang lebih fokus</p>
            <h1 id="hero-title">Cari ruang untuk <em>ide-ide</em> besar.</h1>
            <p className="hero__intro">
              Direktori tempat belajar yang dikurasi dengan hangat, untuk menemani
              sesi fokusmu di seluruh Semarang.
            </p>
            <a className="button button--sage" href="#jelajahi">
              Mulai menjelajah <ArrowIcon />
            </a>
            <p className="hero__aside">Dibuat dengan rasa ingin tahu<br />dari Semarang, untuk Semarang.</p>
          </div>
          <div className="hero__visual" aria-label="Kolase suasana tempat belajar">
            <div className="hero__image hero__image--main" />
            <div className="hero__image hero__image--inset" />
            <span className="scribble scribble--top">take<br />your time</span>
            <span className="hero__label">semarang</span>
          </div>
        </section>

        <section className="intro-strip" id="cerita">
          <p className="section-kicker">01 / tentang StudySpot</p>
          <div>
            <h2>Bukan sekadar tempat duduk.</h2>
            <p>
              Kami percaya tempat yang tepat bisa mengubah cara kita berpikir.
              StudySpot membantumu menemukan sudut kecil yang terasa seperti milikmu.
            </p>
          </div>
          <span className="sun-doodle" aria-hidden="true">☼</span>
        </section>

        <section className="explore-section" id="jelajahi" aria-labelledby="explore-title">
          <div className="section-heading">
            <div>
              <p className="section-kicker">02 / ruang pilihan</p>
              <h2 id="explore-title">Temukan ritmemu.</h2>
            </div>
            <p className="section-heading__note">Tempat-tempat yang akan menemani<br />prosesmu, satu per satu.</p>
          </div>
          <div className="spot-grid">
            {spots.map((spot) => (
              <article className={`spot-card ${spot.className}`} key={spot.title}>
                <div className="spot-card__image" style={{ backgroundImage: `url("${spot.image}")` }}>
                  <span className="image-tag">foto ilustrasi</span>
                </div>
                <div className="spot-card__body">
                  <div>
                    <p className="spot-card__note">{spot.note}</p>
                    <h3>{spot.title}</h3>
                  </div>
                  <span className="circle-arrow"><ArrowIcon /></span>
                </div>
              </article>
            ))}
            <div className="quote-card">
              <span className="quote-card__mark">“</span>
              <p>Ambil jeda.<br /><em>Biarkan ide<br />menemukanmu.</em></p>
              <span className="quote-card__line" />
              <span className="quote-card__caption">sebuah pengingat kecil</span>
            </div>
          </div>
        </section>

        <section className="closing-note" id="panduan">
          <span className="closing-note__stamp">study<br />well <span>♡</span></span>
          <p className="section-kicker">03 / sebentar lagi</p>
          <h2>Petualanganmu<br /><em>dimulai di sini.</em></h2>
          <p>Data tempat, peta, dan cerita dari komunitas sedang kami siapkan.</p>
        </section>
      </main>

      <footer className="site-footer">
        <span>StudySpot <span className="footer-dot">•</span> Semarang</span>
        <span>Temukan tempatmu. Temukan fokusmu.</span>
        <span>© 2026</span>
      </footer>
    </div>
  )
}

export default App
