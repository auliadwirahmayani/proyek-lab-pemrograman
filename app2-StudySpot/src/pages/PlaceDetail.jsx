import { useState } from 'react'
import PlaceMap, { isVerifiedCoordinate } from '../components/PlaceMap.jsx'

function placePhotos(place) {
  const photos = Array.isArray(place.photos) ? place.photos : []
  const validPhotos = photos.filter((photo) => typeof photo === 'string' && photo.trim())
  if (validPhotos.length) return validPhotos
  return typeof place.photo === 'string' && place.photo.trim() ? [place.photo] : []
}

function isKnown(value) {
  if (typeof value === 'string') {
    return value.trim() !== '' && !/belum (ditemukan|diketahui|tersedia)|tidak diketahui/i.test(value)
  }
  return value !== null && value !== undefined && value !== ''
}

function facilityStatus(value) {
  if (value === true) return 'Tersedia'
  if (value === false) return 'Tidak tersedia'
  return value
}

function getFacilities(place) {
  const items = [
    { label: 'Wi-Fi', value: place.wifi },
    { label: 'Stopkontak', value: place.powerOutlets },
  ]

  if (Array.isArray(place.facilities)) {
    place.facilities.forEach((item) => {
      if (typeof item === 'string') items.push({ label: item, value: 'Tersedia' })
      else if (item && typeof item === 'object') {
        items.push({ label: item.name || item.label, value: item.status || item.value })
      }
    })
  } else if (place.facilities && typeof place.facilities === 'object') {
    Object.entries(place.facilities).forEach(([label, value]) => items.push({ label, value }))
  }

  return items.filter((item) => item.label && isKnown(item.value))
}

function PhotoGallery({ place }) {
  const photos = placePhotos(place)
  return (
    <section className="detail-gallery" aria-label="Galeri tempat">
      <div className={`detail-gallery__main${photos.length ? '' : ' detail-gallery__main--placeholder'}`}>
        {photos.length ? (
          <>
            <img src={photos[0]} alt={`${place.name} — foto tempat`} />
            <span className="detail-gallery__credit">Foto: {place.photoCredit || 'sumber belum dicantumkan'}</span>
          </>
        ) : (
          <div className="visual-fallback" aria-hidden="true">
            <span className="visual-fallback__sun">☼</span>
            <span className="visual-fallback__label">foto tempat belum tersedia</span>
          </div>
        )}
        {!photos.length && <span className="image-tag">placeholder · bukan foto lokasi</span>}
      </div>
      {photos.length > 1 && (
        <div className="detail-gallery__thumbnails">
          {photos.slice(1).map((photo, index) => (
            <img key={`${photo}-${index}`} src={photo} alt={`${place.name} — foto ${index + 2}`} />
          ))}
        </div>
      )}
    </section>
  )
}

function PlaceDetail({ place, places }) {
  const [copyMessage, setCopyMessage] = useState('')
  const coordinatesValid = isVerifiedCoordinate(place.coordinates)
  const facilities = getFacilities(place)
  const similarPlaces = places
    .filter((candidate) => candidate.id !== place.id)
    .filter((candidate) => candidate.category === place.category || candidate.district === place.district)
    .slice(0, 3)

  async function copyAddress() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(place.address)
      } else {
        throw new Error('Clipboard API tidak tersedia')
      }
      setCopyMessage('Alamat berhasil disalin.')
    } catch {
      const temporaryInput = document.createElement('textarea')
      temporaryInput.value = place.address
      temporaryInput.setAttribute('readonly', '')
      temporaryInput.style.position = 'fixed'
      temporaryInput.style.opacity = '0'
      document.body.appendChild(temporaryInput)
      temporaryInput.select()
      const copied = document.execCommand('copy')
      temporaryInput.remove()
      setCopyMessage(copied
        ? 'Alamat berhasil disalin.'
        : 'Alamat tidak dapat disalin otomatis. Silakan salin alamat di atas.')
    }
  }

  return (
    <main className="detail-page detail-page--complete">
      <nav className="detail-breadcrumb" aria-label="Breadcrumb">
        <a href="#/home">Beranda</a>
        <span>/</span>
        <a href="#/explore">Jelajahi</a>
        <span>/</span>
        <span aria-current="page">{place.name}</span>
      </nav>

      <div className="detail-page__layout">
        <PhotoGallery place={place} />
        <div className="detail-page__copy">
          <p className="section-kicker">{place.category} <span>·</span> {place.district}</p>
          <h1>{place.name}</h1>
          <p className="detail-page__address">{place.address}</p>
          <div className="detail-actions">
            {coordinatesValid && (
              <a
                className="button button--sage"
                href={`https://www.google.com/maps/search/?api=1&query=${place.coordinates[0]},${place.coordinates[1]}`}
                target="_blank"
                rel="noreferrer"
              >
                Lihat di Google Maps ↗
              </a>
            )}
            <button className="button button--outline" type="button" onClick={copyAddress}>Salin alamat</button>
          </div>
          <p className="copy-feedback" role="status" aria-live="polite">{copyMessage}</p>

          {(isKnown(place.priceRange) || isKnown(place.hours)) && (
            <dl className="place-facts">
              {isKnown(place.priceRange) && <div><dt>Kisaran harga</dt><dd>{place.priceRange}</dd></div>}
              {isKnown(place.hours) && <div><dt>Jam operasional</dt><dd>{place.hours}</dd></div>}
            </dl>
          )}
          <p className="verification-note">
            <strong>{place.verification?.status || 'Status verifikasi belum tersedia.'}</strong>
            {place.verification?.note && <> {place.verification.note}</>}
          </p>
        </div>
      </div>

      <div className="detail-content-grid">
        <section className="detail-section">
          <p className="section-kicker">01 / yang perlu diketahui</p>
          <h2>Fasilitas</h2>
          {facilities.length ? (
            <ul className="facility-list">
              {facilities.map((facility, index) => (
                <li key={`${facility.label}-${index}`}>
                  <span className="facility-list__icon" aria-hidden="true">✳</span>
                  <span>{facility.label}</span>
                  <small>{facilityStatus(facility.value)}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="detail-muted">Informasi fasilitas sedang dilengkapi.</p>
          )}
        </section>

        <section className="detail-section detail-section--description">
          <p className="section-kicker">02 / tentang tempat ini</p>
          <h2>Suasana &amp; deskripsi</h2>
          {isKnown(place.description)
            ? <p>{place.description}</p>
            : <p className="detail-muted">Deskripsi tempat sedang dilengkapi. Kami hanya menampilkan informasi yang telah tersedia dari sumber tercantum.</p>}
        </section>
      </div>

      <section className="detail-location">
        <div className="detail-section__heading">
          <div>
            <p className="section-kicker">03 / temukan lokasinya</p>
            <h2>Lokasi</h2>
          </div>
          <p>{place.district}, Semarang</p>
        </div>
        <PlaceMap places={[place]} />
      </section>

      <section className="detail-sources">
        <div>
          <p className="section-kicker">04 / transparansi informasi</p>
          <h2>Sumber &amp; verifikasi</h2>
          <p className="detail-muted">Informasi dapat berubah. Periksa kembali ke sumber sebelum berkunjung.</p>
        </div>
        {place.sources?.length ? (
          <ul className="source-list">
            {place.sources.map((source, index) => (
              <li key={`${source.name}-${index}`}>
                {typeof source.url === 'string' && /^https?:\/\//i.test(source.url)
                  ? <a href={source.url} target="_blank" rel="noreferrer">{source.name} ↗</a>
                  : <span>{source.name}</span>}
              </li>
            ))}
          </ul>
        ) : <p className="detail-muted">Sumber informasi belum tersedia.</p>}
      </section>

      {similarPlaces.length > 0 && (
        <section className="similar-places">
          <div className="detail-section__heading">
            <div><p className="section-kicker">05 / lanjut menjelajah</p><h2>Tempat serupa</h2></div>
            <a href="#/explore">Lihat semua tempat ↗</a>
          </div>
          <div className="similar-places__list">
            {similarPlaces.map((similar) => (
              <a href={`#/places/${similar.id}`} key={similar.id}>
                <span>{similar.category} · {similar.district}</span>
                <strong>{similar.name}</strong>
                <span>{similar.priceRange || 'Harga belum tersedia'} ↗</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <a className="back-link detail-back-link" href="#/explore">← Kembali ke Jelajahi</a>
    </main>
  )
}

export function PlaceNotFound() {
  return (
    <main className="detail-not-found">
      <span aria-hidden="true">☼</span>
      <p className="section-kicker">404 / tempat tidak ditemukan</p>
      <h1>Sepertinya ruang ini belum ada.</h1>
      <p>ID tempat tidak ditemukan di direktori StudySpot.</p>
      <a className="button button--sage" href="#/explore">Kembali ke Jelajahi</a>
    </main>
  )
}

export default PlaceDetail
