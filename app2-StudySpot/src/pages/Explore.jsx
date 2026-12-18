import { useMemo, useState } from 'react'
import places from '../data/places.json'
import PlaceMap from '../components/PlaceMap.jsx'

const categoryOptions = [
  { id: 'cafe', label: 'Cafe / Coffee Shop', matches: (category) => /cafe|coffee shop/i.test(category) },
  { id: 'coworking', label: 'Coworking Space', matches: (category) => /coworking|co-working/i.test(category) },
  { id: 'library', label: 'Library', matches: (category) => /library|perpustakaan/i.test(category) },
  { id: 'book-cafe', label: 'Book Cafe', matches: (category) => /book cafe|book café|kafe buku/i.test(category) },
  { id: 'public-space', label: 'Public Space', matches: (category) => /public space|ruang publik/i.test(category) },
]

const facilityOptions = [
  { id: 'wifi', label: 'Wi-Fi', field: 'wifi' },
  { id: 'powerOutlets', label: 'Stopkontak', field: 'powerOutlets' },
]

function knownFacility(value) {
  return typeof value === 'string'
    && value.trim() !== ''
    && !/belum (ditemukan|diketahui|tersedia)|tidak (diketahui|tersedia)/i.test(value)
}

function priceBoundary(place, side = 'low') {
  const amounts = place.priceRange?.match(/\d[\d.]*/g)
  if (!amounts?.length) return null
  const amount = side === 'high' ? amounts.at(-1) : amounts[0]
  return Number(amount.replaceAll('.', ''))
}

function priceOptions(data) {
  return [...new Set(data.map((place) => place.priceRange).filter(Boolean))]
}

function matchesPrice(place, selectedPrices) {
  return selectedPrices.length === 0 || selectedPrices.includes(place.priceRange)
}

function PlaceCard({ place }) {
  return (
    <article className="explore-card">
      <div className={`explore-card__visual explore-card__visual--${place.id}`}>
        {place.photo ? (
          <img src={place.photo} alt="" />
        ) : (
          <span className="visual-fallback" aria-hidden="true">
            <span className="visual-fallback__sun">☼</span>
            <span className="visual-fallback__label">ruang untuk jeda</span>
          </span>
        )}
        <span className="image-tag">
          {place.photo ? `Foto: ${place.photoCredit || 'sumber'}` : 'foto tempat belum tersedia'}
        </span>
      </div>
      <div className="explore-card__body">
        <p className="place-card__note">{place.category} <span>·</span> {place.district}</p>
        <h2>{place.name}</h2>
        <p className="explore-card__address">{place.address}</p>
        <p className="explore-card__price">{place.priceRange || 'Kisaran harga belum tersedia'}</p>
        <div className="explore-card__facilities">
          {knownFacility(place.wifi) && <span>Wi-Fi</span>}
          {knownFacility(place.powerOutlets) && <span>Stopkontak</span>}
        </div>
        <a className="button button--sage" href={`#/places/${place.id}`}>
          Lihat detail <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  )
}

function FilterGroup({ title, children }) {
  return (
    <fieldset className="filter-group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  )
}

function Explore({ query, setQuery }) {
  const [selectedCategories, setSelectedCategories] = useState([])
  const [selectedDistricts, setSelectedDistricts] = useState([])
  const [selectedFacilities, setSelectedFacilities] = useState([])
  const [selectedPrices, setSelectedPrices] = useState([])
  const [sortBy, setSortBy] = useState('name')
  const [view, setView] = useState('list')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const districts = useMemo(
    () => [...new Set(places.map((place) => place.district).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')),
    [],
  )
  const prices = useMemo(() => priceOptions(places), [])
  const activeFilterCount = selectedCategories.length
    + selectedDistricts.length
    + selectedFacilities.length
    + selectedPrices.length

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id')
    const matching = places.filter((place) => {
      const matchesSearch = !normalizedQuery
        || [place.name, place.district, place.address, place.category]
          .filter(Boolean)
          .some((value) => value.toLocaleLowerCase('id').includes(normalizedQuery))
      const matchesCategory = selectedCategories.length === 0
        || selectedCategories.some((id) => categoryOptions.find((option) => option.id === id)?.matches(place.category || ''))
      const matchesDistrict = selectedDistricts.length === 0 || selectedDistricts.includes(place.district)
      const matchesFacilities = selectedFacilities.every((id) => {
        const option = facilityOptions.find((item) => item.id === id)
        return option && knownFacility(place[option.field])
      })
      return matchesSearch && matchesCategory && matchesDistrict && matchesFacilities && matchesPrice(place, selectedPrices)
    })

    return matching.sort((a, b) => {
      if (sortBy === 'price-low' || sortBy === 'price-high') {
        const side = sortBy === 'price-low' ? 'low' : 'high'
        const priceA = priceBoundary(a, side)
        const priceB = priceBoundary(b, side)
        if (priceA === null) return priceB === null ? 0 : 1
        if (priceB === null) return -1
        return sortBy === 'price-low' ? priceA - priceB : priceB - priceA
      }
      return a.name.localeCompare(b.name, 'id')
    })
  }, [query, selectedCategories, selectedDistricts, selectedFacilities, selectedPrices, sortBy])

  function toggleValue(value, current, setter) {
    setter(current.includes(value) ? current.filter((item) => item !== value) : [...current, value])
  }

  function resetFilters() {
    setSelectedCategories([])
    setSelectedDistricts([])
    setSelectedFacilities([])
    setSelectedPrices([])
    setSortBy('name')
  }

  return (
    <main className="explore-page">
      <section className="explore-intro">
        <p className="eyebrow"><span className="eyebrow__dot" /> Semarang, dengan ruang untuk fokus</p>
        <h1>Temukan ruang<br />yang <em>cocok untukmu.</em></h1>
        <p className="explore-intro__description">
          Jelajahi direktori tempat belajar di Kota Semarang. Cari tempat sesuai
          suasana, lokasi, dan fasilitas yang kamu butuhkan.
        </p>
        <p className="explore-intro__count"><strong>{places.length}</strong> tempat dalam direktori awal</p>
      </section>

      <section className="explore-workspace" aria-label="Cari dan saring tempat">
        <div className="explore-toolbar">
          <label className="explore-search">
            <span aria-hidden="true">⌕</span>
            <span className="sr-only">Cari tempat berdasarkan nama, kecamatan, alamat, atau kategori</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, kecamatan, alamat, kategori..."
            />
            {query && (
              <button className="clear-search" type="button" onClick={() => setQuery('')} aria-label="Hapus kata kunci">
                ×
              </button>
            )}
          </label>
          <button className="filter-toggle" type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}>
            Saring {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
          </button>
          <label className="sort-control">
            <span>Urutkan</span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="name">Nama A–Z</option>
              <option value="price-low">Harga terendah</option>
              <option value="price-high">Harga tertinggi</option>
            </select>
          </label>
          <div className="view-toggle" role="group" aria-label="Tampilan hasil">
            <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')} aria-pressed={view === 'list'}>List</button>
            <button type="button" className={view === 'map' ? 'is-active' : ''} onClick={() => setView('map')} aria-pressed={view === 'map'}>Map</button>
          </div>
        </div>

        <div className={`explore-layout${filtersOpen ? ' filters-open' : ''}`}>
          <aside className="filters-panel" aria-label="Filter tempat">
            <div className="filters-panel__heading">
              <h2>Saring pilihan</h2>
              <button type="button" onClick={resetFilters} disabled={activeFilterCount === 0 && sortBy === 'name'}>Reset Filter</button>
            </div>
            <FilterGroup title="Kategori">
              {categoryOptions.map((option) => {
                const count = places.filter((place) => option.matches(place.category || '')).length
                return (
                  <label className="filter-option" key={option.id}>
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(option.id)}
                      onChange={() => toggleValue(option.id, selectedCategories, setSelectedCategories)}
                    />
                    <span>{option.label}</span>
                    <small>{count}</small>
                  </label>
                )
              })}
            </FilterGroup>
            <FilterGroup title="Kecamatan">
              {districts.map((district) => (
                <label className="filter-option" key={district}>
                  <input
                    type="checkbox"
                    checked={selectedDistricts.includes(district)}
                    onChange={() => toggleValue(district, selectedDistricts, setSelectedDistricts)}
                  />
                  <span>{district}</span>
                  <small>{places.filter((place) => place.district === district).length}</small>
                </label>
              ))}
            </FilterGroup>
            <FilterGroup title="Fasilitas">
              {facilityOptions.map((option) => {
                const availableCount = places.filter((place) => knownFacility(place[option.field])).length
                return (
                  <label className="filter-option" key={option.id}>
                    <input
                      type="checkbox"
                      checked={selectedFacilities.includes(option.id)}
                      onChange={() => toggleValue(option.id, selectedFacilities, setSelectedFacilities)}
                    />
                    <span>{option.label}</span>
                    <small>{availableCount}</small>
                  </label>
                )
              })}
            </FilterGroup>
            <FilterGroup title="Kisaran harga">
              {prices.map((price) => (
                <label className="filter-option" key={price}>
                  <input
                    type="checkbox"
                    checked={selectedPrices.includes(price)}
                    onChange={() => toggleValue(price, selectedPrices, setSelectedPrices)}
                  />
                  <span>{price}</span>
                </label>
              ))}
            </FilterGroup>
            <button className="filters-done" type="button" onClick={() => setFiltersOpen(false)}>Lihat {filteredPlaces.length} tempat</button>
          </aside>

          <div className="explore-results">
            <div className="results-heading">
              <p><strong>{filteredPlaces.length}</strong> dari {places.length} tempat</p>
              {activeFilterCount > 0 && (
                <div className="active-filters" aria-label="Filter aktif">
                  {selectedCategories.map((id) => {
                    const option = categoryOptions.find((item) => item.id === id)
                    return <button type="button" key={id} onClick={() => toggleValue(id, selectedCategories, setSelectedCategories)}>{option?.label} ×</button>
                  })}
                  {selectedDistricts.map((district) => (
                    <button type="button" key={district} onClick={() => toggleValue(district, selectedDistricts, setSelectedDistricts)}>{district} ×</button>
                  ))}
                  {selectedFacilities.map((id) => {
                    const option = facilityOptions.find((item) => item.id === id)
                    return <button type="button" key={id} onClick={() => toggleValue(id, selectedFacilities, setSelectedFacilities)}>{option?.label} ×</button>
                  })}
                  {selectedPrices.map((price) => (
                    <button type="button" key={price} onClick={() => toggleValue(price, selectedPrices, setSelectedPrices)}>{price} ×</button>
                  ))}
                </div>
              )}
            </div>

            {view === 'list' ? (
              filteredPlaces.length > 0 ? (
                <div className="explore-card-grid">
                  {filteredPlaces.map((place) => <PlaceCard key={place.id} place={place} />)}
                </div>
              ) : (
                <div className="explore-empty" role="status">
                  <span aria-hidden="true">☼</span>
                  <h2>Belum ada tempat yang cocok.</h2>
                  <p>Coba kata kunci atau filter lain. Direktori akan bertambah seiring tempat baru terverifikasi.</p>
                  <button type="button" className="button button--sage" onClick={() => { setQuery(''); resetFilters() }}>Hapus pencarian & filter</button>
                </div>
              )
            ) : (
              <PlaceMap places={filteredPlaces} />
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

export default Explore
