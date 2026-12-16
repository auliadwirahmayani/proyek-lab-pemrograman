import { useEffect, useMemo, useState } from 'react'
import places from './data/places.json'
import Explore from './pages/Explore.jsx'

const categories = ['Cafe', 'Coworking', 'Library', 'Book cafe', 'Public space']

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d="M3 10h13M11 5l5 5-5 5" />
    </svg>
  )
}

function readRoute() {
  const hash = window.location.hash
  const detail = hash.match(/^#\/places\/(SPT\d+)$/)
  if (detail) return { page: 'detail', id: detail[1] }
  if (hash === '#/explore') return { page: 'explore' }
  const homeSection = hash.match(/^#\/home\/(cerita|area)$/)
  if (homeSection) return { page: 'home', section: homeSection[1] }
  return { page: 'home' }
}

function PlaceCard({ place, index }) {
  return (
    <a className={`place-card place-card--${index + 1}`} href={`#/places/${place.id}`}>
      <div className={`place-card__visual place-card__visual--${index + 1}`}>
        {place.photo ? (
          <img src={place.photo} alt="" />
        ) : (
          <span className="visual-fallback" aria-hidden="true">
            <span className="visual-fallback__sun">☼</span>
            <span className="visual-fallback__label">ruang untuk jeda</span>
          </span>
        )}
        <span className="image-tag">foto tempat segera hadir</span>
      </div>
      <div className="place-card__body">
        <div>
          <p className="place-card__note">{place.category} <span>·</span> {place.district}</p>
          <h3>{place.name}</h3>
          <p className="place-card__address">{place.address}</p>
        </div>
        <span className="circle-arrow"><ArrowIcon /></span>
      </div>
      <span className="place-card__price">{place.priceRange}</span>
    </a>
  )
}

function SearchForm({ value, onChange, onSubmit, compact = false }) {
  return (
    <form className={`search-form${compact ? ' search-form--compact' : ''}`} onSubmit={onSubmit} role="search">
      <label className="search-form__field">
        <span className="search-form__icon" aria-hidden="true">⌕</span>
        <span className="sr-only">Cari nama tempat atau lokasi</span>
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Cari nama tempat atau kecamatan..."
        />
      </label>
      <button className="button button--sage" type="submit">
        Cari tempat <ArrowIcon />
      </button>
    </form>
  )
}

function SiteHeader({ route }) {
  const onSubpage = route.page !== 'home'
  const homePath = (section) => onSubpage ? `#/home/${section}` : `#${section}`
  return (
    <header className="site-header">
      <a className="wordmark" href={onSubpage ? '#/home' : '#top'} aria-label="StudySpot beranda">
        <span className="wordmark__mark">✳</span>
        <span>Study<span>Spot</span></span>
      </a>
      <nav className="main-nav" aria-label="Navigasi utama">
        <a href="#/explore">Jelajahi</a>
        <a href={homePath('cerita')}>Cerita kami</a>
        <a href={homePath('area')}>Area</a>
      </nav>
      <a className="header-link" href="#/explore">Lihat tempat <ArrowIcon /></a>
    </header>
  )
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>StudySpot <span className="footer-dot">•</span> Semarang</span>
      <span>Temukan tempatmu. Temukan fokusmu.</span>
      <a href="#top">Kembali ke atas ↑</a>
    </footer>
  )
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')

  useEffect(() => {
    const updateRoute = () => {
      const nextRoute = readRoute()
      setRoute(nextRoute)
      requestAnimationFrame(() => {
        const target = nextRoute.section ? document.getElementById(nextRoute.section) : null
        if (target) target.scrollIntoView()
        else window.scrollTo(0, 0)
      })
    }
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  const filteredPlaces = useMemo(() => {
    const normalized = submittedQuery.trim().toLocaleLowerCase('id')
    if (!normalized) return places
    return places.filter((place) =>
      `${place.name} ${place.address} ${place.district} ${place.category}`
        .toLocaleLowerCase('id')
        .includes(normalized),
    )
  }, [submittedQuery])

  const selectedPlace = route.page === 'detail'
    ? places.find((place) => place.id === route.id)
    : null

  function submitSearch(event) {
    event.preventDefault()
    setSubmittedQuery(query)
    window.location.hash = '/explore'
  }

  return (
    <div className="site-shell" id="top">
      <SiteHeader route={route} />
      {selectedPlace ? (
        <main className="detail-page">
          <a className="back-link" href="#/explore">← Kembali ke jelajah</a>
          <div className="detail-page__layout">
            <div className="detail-page__visual">
              {selectedPlace.photo ? (
                <img src={selectedPlace.photo} alt="" />
              ) : (
                <span className="visual-fallback" aria-hidden="true">
                  <span className="visual-fallback__sun">☼</span>
                  <span className="visual-fallback__label">foto tempat belum tersedia</span>
                </span>
              )}
            </div>
            <div className="detail-page__copy">
              <p className="section-kicker">{selectedPlace.category} / {selectedPlace.district}</p>
              <h1>{selectedPlace.name}</h1>
              <p className="detail-page__address">{selectedPlace.address}</p>
              <dl className="place-facts">
                <div><dt>Jam</dt><dd>{selectedPlace.hours}</dd></div>
                <div><dt>Kisaran harga</dt><dd>{selectedPlace.priceRange}</dd></div>
                <div><dt>Wi-Fi</dt><dd>{selectedPlace.wifi}</dd></div>
                <div><dt>Stopkontak</dt><dd>{selectedPlace.powerOutlets}</dd></div>
              </dl>
              <p className="verification-note">{selectedPlace.verification.status}. {selectedPlace.verification.note}</p>
              <h2 className="sources-title">Sumber informasi</h2>
              <ul className="source-list">
                {selectedPlace.sources.map((source) => (
                  <li key={source.name}><a href={source.url} target="_blank" rel="noreferrer">{source.name} ↗</a></li>
                ))}
              </ul>
              <a className="button button--sage" href="#jelajahi">Jelajahi tempat lain <ArrowIcon /></a>
            </div>
          </div>
        </main>
      ) : route.page === 'explore' ? (
        <Explore query={query} setQuery={setQuery} />
      ) : (
        <main>
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero__copy">
              <p className="eyebrow"><span className="eyebrow__dot" /> Panduan kecil untuk hari yang lebih fokus</p>
              <h1 id="hero-title">Cari ruang untuk <em>ide-ide</em> besar.</h1>
              <p className="hero__intro">
                Direktori tempat belajar yang dikurasi dengan hangat, untuk menemani
                sesi fokusmu di seluruh Semarang.
              </p>
              <SearchForm value={query} onChange={setQuery} onSubmit={submitSearch} />
              <a className="hero__explore-link" href="#/explore">atau langsung jelajahi tempat <ArrowIcon /></a>
              <p className="hero__aside">Dibuat dengan rasa ingin tahu<br />dari Semarang, untuk Semarang.</p>
            </div>
            <div className="hero__visual" aria-label="Ilustrasi suasana ruang belajar, bukan foto lokasi tertentu">
              <div className="hero__image hero__image--main" />
              <div className="hero__image hero__image--inset" />
              <span className="scribble scribble--top">take<br />your time</span>
              <span className="hero__label">semarang</span>
              <span className="hero__image-caption">inspirasi suasana · bukan lokasi terdaftar</span>
            </div>
          </section>

          <section className="intro-strip" id="cerita">
            <p className="section-kicker">01 / tentang StudySpot</p>
            <div>
              <h2>Bukan sekadar tempat duduk.</h2>
              <p>Kami percaya tempat yang tepat bisa mengubah cara kita berpikir. StudySpot membantumu menemukan sudut kecil yang terasa seperti milikmu.</p>
            </div>
            <span className="sun-doodle" aria-hidden="true">☼</span>
          </section>

          <section className="category-section" aria-labelledby="category-title">
            <div className="section-heading">
              <div>
                <p className="section-kicker">02 / pilih suasanamu</p>
                <h2 id="category-title">Ruang untuk setiap cara belajar.</h2>
              </div>
              <p className="section-heading__note">Kategori lain akan terisi<br />saat datanya tersedia.</p>
            </div>
            <div className="category-list">
              {categories.map((category, index) => (
                <a className={`category-item category-item--${index + 1}`} href="#jelajahi" key={category}>
                  <span className="category-item__number">0{index + 1}</span>
                  <span className="category-item__name">{category}</span>
                  <span className="category-item__arrow"><ArrowIcon /></span>
                </a>
              ))}
            </div>
          </section>

          <section className="explore-section" id="jelajahi" aria-labelledby="explore-title">
            <div className="section-heading">
              <div>
                <p className="section-kicker">03 / pilihan awal</p>
                <h2 id="explore-title">Temukan ritmemu.</h2>
              </div>
              <p className="section-heading__note">Tiga tempat pilihan di Semarang,<br />dengan informasi transparan.</p>
            </div>
            <SearchForm compact value={query} onChange={setQuery} onSubmit={submitSearch} />
            {submittedQuery && <p className="results-summary">Hasil untuk “{submittedQuery}” · {filteredPlaces.length} tempat</p>}
            {filteredPlaces.length > 0 ? (
              <div className="place-grid">
                {filteredPlaces.map((place, index) => <PlaceCard key={place.id} place={place} index={index} />)}
              </div>
            ) : (
              <p className="empty-results">Belum ada tempat yang cocok. Coba nama tempat, kecamatan, atau lokasi lain.</p>
            )}
            <p className="data-note">Informasi awal dari sumber yang tercantum di tiap detail. Mohon verifikasi ulang sebelum berkunjung.</p>
          </section>

          <section className="area-section" id="area" aria-labelledby="area-title">
            <div className="section-heading">
              <div>
                <p className="section-kicker">04 / jelajah sekitar</p>
                <h2 id="area-title">Semarang, dari sudut ke sudut.</h2>
              </div>
              <p className="section-heading__note">Area mengikuti data tempat<br />yang saat ini tersedia.</p>
            </div>
            <div className="area-list">
              {[...new Set(places.map((place) => place.district))].map((district, index) => {
                const count = places.filter((place) => place.district === district).length
                return (
                  <a className="area-row" href="#jelajahi" key={district} onClick={() => {
                    setQuery(district)
                    setSubmittedQuery(district)
                  }}>
                    <span className="area-row__index">0{index + 1}</span>
                    <span className="area-row__name">{district}</span>
                    <span className="area-row__count">{count} tempat</span>
                    <ArrowIcon />
                  </a>
                )
              })}
            </div>
          </section>

          <section className="closing-note">
            <span className="closing-note__stamp">study<br />well <span>♡</span></span>
            <p className="section-kicker">05 / mulai dari sini</p>
            <h2>Petualanganmu<br /><em>dimulai di sini.</em></h2>
            <p>Temukan sudut Semarang yang pas untuk ceritamu berikutnya.</p>
              <a className="button button--cream" href="#/explore">Jelajahi tempat <ArrowIcon /></a>
          </section>
        </main>
      )}
      <SiteFooter />
    </div>
  )
}

export default App
