import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

export function isVerifiedCoordinate(coordinates) {
  return Array.isArray(coordinates)
    && coordinates.length === 2
    && Number.isFinite(coordinates[0])
    && Number.isFinite(coordinates[1])
    && coordinates[0] >= -90
    && coordinates[0] <= 90
    && coordinates[1] >= -180
    && coordinates[1] <= 180
}

function PlaceMap({ places }) {
  const mappedPlaces = places.filter((place) => isVerifiedCoordinate(place.coordinates))

  if (mappedPlaces.length === 0) {
    return (
      <div className="map-empty" role="status">
        <span className="map-empty__mark" aria-hidden="true">⌖</span>
        <h2>Belum ada titik di peta.</h2>
        <p>
          Peta lokasi akan tersedia setelah koordinat diverifikasi.
          Sementara ini, kamu tetap bisa melihat semua tempat dalam tampilan List.
        </p>
      </div>
    )
  }

  return (
    <div className="place-map" aria-label="Peta tempat belajar di Semarang">
      <MapContainer
        {...(mappedPlaces.length === 1
          ? { center: mappedPlaces[0].coordinates, zoom: 15 }
          : { bounds: mappedPlaces.map((place) => place.coordinates) })}
        scrollWheelZoom={false}
        className="place-map__canvas"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {mappedPlaces.map((place) => (
          <CircleMarker
            key={place.id}
            center={place.coordinates}
            radius={9}
            pathOptions={{ color: '#594b3f', fillColor: '#789477', fillOpacity: 1, weight: 2 }}
          >
            <Popup>
              <strong>{place.name}</strong>
              <br />
              {place.category}
              {place.priceRange && <><br />{place.priceRange}</>}
              <br />
              <a href={`#/places/${place.id}`}>Lihat detail</a>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}

export default PlaceMap
