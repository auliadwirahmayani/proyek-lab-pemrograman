"""Pengambilan data resto langsung (live) dari Google Places API (New) dengan fallback OpenStreetMap Overpass."""
import math
import os
import re
from datetime import datetime, timedelta, timezone

import requests

from import_places import name_score, store_reviews

GOOGLE_NEARBY_URL = "https://places.googleapis.com/v1/places:searchNearby"
GOOGLE_TEXT_URL = "https://places.googleapis.com/v1/places:searchText"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
OVERPASS_URLS = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
)
OSM_HEADERS = {"User-Agent": "MakanApaHariIni/1.0 (semarang-food-finder)"}

GOOGLE_FIELDS = ",".join([
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.location",
    "places.rating",
    "places.userRatingCount",
    "places.googleMapsUri",
    "places.primaryType",
    "places.types",
    "places.regularOpeningHours",
    "places.priceLevel",
    "places.editorialSummary",
    "places.reviews",
])

GOOGLE_INCLUDED_TYPES = [
    "restaurant",
    "cafe",
    "bakery",
    "meal_takeaway",
    "coffee_shop",
    "ice_cream_shop",
]

PRICE_LEVEL_NOTES = {
    "PRICE_LEVEL_FREE": "Gratis",
    "PRICE_LEVEL_INEXPENSIVE": "Terjangkau (Rp)",
    "PRICE_LEVEL_MODERATE": "Menengah (RpRp)",
    "PRICE_LEVEL_EXPENSIVE": "Mahal (RpRpRp)",
    "PRICE_LEVEL_VERY_EXPENSIVE": "Sangat Mahal (RpRpRpRp)",
}

CACHE_TTL_MINUTES = 15
DEFAULT_AGE_DAYS = 400


class LiveFetchError(RuntimeError):
    pass


def iso_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def get_google_places_key():
    key = (os.environ.get("GOOGLE_PLACES_API_KEY") or os.environ.get("GOOGLE_MAPS_API_KEY") or "").strip()
    if not key or key.startswith("isi_"):
        return None
    return key


def active_live_source():
    return "google" if get_google_places_key() else "osm"


def _haversine_km(lat1, lng1, lat2, lng2):
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = p2 - p1
    dlmb = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def infer_category(name="", hints=None):
    text = " ".join([name or ""] + list(hints or [])).lower()
    if re.search(r"\b(soto|sop|soup|rawon|tongseng)\b", text):
        return "Soto & Sop"
    if re.search(r"\b(mie|mi|bakso|ramen|noodle|yamien|yamin|bakmi|kwetiau)\b", text):
        return "Mie & Bakso"
    if re.search(r"\b(kopi|coffee|cafe|café|tea|teh|boba|ice_cream|es\b|gelato|juice|drink|beverage)\b", text):
        return "Kopi & Minuman"
    if re.search(r"\b(bakery|cake|roti|martabak|lunpia|lumpia|snack|jajanan|tahu|gorengan|dessert|pastry|kue)\b", text):
        return "Jajanan"
    if re.search(r"\b(pizza|burger|steak|pasta|italian|american|western|bistro|grill|sandwich)\b", text):
        return "Western"
    if re.search(r"\b(nasi|rice|padang|gudeg|warteg|ayam|bebek|pecel|penyet|seafood|sate|indo|jawa|javanese)\b", text):
        return "Nasi"
    return "Restoran"


# ------------------------------------------------------------------ Google Places API (New)
def _format_google_hours(place):
    reg = place.get("regularOpeningHours") or {}
    descs = reg.get("weekdayDescriptions") or []
    if not descs:
        return ""
    if len(descs) == 7:
        return " | ".join(descs[:2]) + " …"
    return "; ".join(descs[:3])


def fetch_google_places(lat, lng, radius_km, query=None, api_key=None, post=None):
    key = api_key or get_google_places_key()
    if not key:
        raise LiveFetchError("GOOGLE_PLACES_API_KEY belum diisi.")
    post = post or requests.post
    radius_m = max(300.0, min(float(radius_km or 3.0) * 1000.0, 50000.0))
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": GOOGLE_FIELDS,
    }
    if query:
        url = GOOGLE_TEXT_URL
        payload = {
            "textQuery": query,
            "languageCode": "id",
            "regionCode": "ID",
            "pageSize": 20,
            "locationBias": {
                "circle": {"center": {"latitude": lat, "longitude": lng}, "radius": radius_m}
            },
        }
    else:
        url = GOOGLE_NEARBY_URL
        payload = {
            "includedTypes": GOOGLE_INCLUDED_TYPES,
            "maxResultCount": 20,
            "languageCode": "id",
            "regionCode": "ID",
            "locationRestriction": {
                "circle": {"center": {"latitude": lat, "longitude": lng}, "radius": radius_m}
            },
        }
    try:
        resp = post(url, json=payload, headers=headers, timeout=15)
    except requests.RequestException as err:
        raise LiveFetchError(f"Koneksi ke Google Places gagal: {err}") from err

    if resp.status_code != 200:
        try:
            msg = resp.json()["error"]["message"]
        except Exception:
            msg = resp.text[:200]
        raise LiveFetchError(f"Google Places HTTP {resp.status_code}: {msg}")

    out = []
    for p in resp.json().get("places", []):
        loc = p.get("location") or {}
        plat, plng = loc.get("latitude"), loc.get("longitude")
        if plat is None or plng is None:
            continue
        name = (p.get("displayName") or {}).get("text", "").strip()
        if not name:
            continue
        hints = [p.get("primaryType") or ""] + list(p.get("types") or [])
        summary = ((p.get("editorialSummary") or {}).get("text") or "").strip()
        price_note = PRICE_LEVEL_NOTES.get(p.get("priceLevel") or "", "")
        desc_parts = [part for part in (summary, f"Kisaran harga: {price_note}" if price_note else "") if part]
        out.append({
            "place_id": p.get("id"),
            "name": name,
            "category": infer_category(name, hints),
            "address": p.get("formattedAddress") or "",
            "lat": float(plat),
            "lng": float(plng),
            "description": " · ".join(desc_parts) if desc_parts else "Diambil langsung dari Google Maps.",
            "hours": _format_google_hours(p),
            "maps_uri": p.get("googleMapsUri") or "",
            "google_rating": p.get("rating"),
            "google_count": int(p.get("userRatingCount") or 0),
            "source_url": p.get("googleMapsUri") or "",
            "source_note": "Google Maps (Live)",
            "data_source": "google",
            "raw_place": p,
        })
    return out


# ------------------------------------------------------------------ OpenStreetMap (Nominatim + Overpass)
def _osm_address(tags):
    street = tags.get("addr:street") or tags.get("road") or ""
    num = tags.get("addr:housenumber") or tags.get("house_number") or ""
    suburb = tags.get("addr:suburb") or tags.get("suburb") or tags.get("addr:village") or tags.get("village") or ""
    city = tags.get("addr:city") or tags.get("city") or tags.get("town") or ""
    line1 = " ".join(x for x in (street, num) if x).strip()
    return ", ".join(x for x in (line1, suburb, city) if x)


def _nominatim_viewbox(lat, lng, radius_km):
    dlat = max(0.01, float(radius_km or 3.0) / 111.0)
    dlng = max(0.01, float(radius_km or 3.0) / (111.0 * max(0.2, math.cos(math.radians(lat)))))
    return f"{lng - dlng:.5f},{lat + dlat:.5f},{lng + dlng:.5f},{lat - dlat:.5f}"


def _fetch_nominatim_places(lat, lng, radius_km, query=None, get=None):
    get = get or requests.get
    r_km = max(0.3, min(float(radius_km or 3.0), 25.0))
    resp = get(
        NOMINATIM_SEARCH_URL,
        params={
            "format": "jsonv2",
            "q": (query or "").strip() or "restaurant",
            "bounded": 1,
            "viewbox": _nominatim_viewbox(lat, lng, r_km),
            "limit": 40,
            "extratags": 1,
            "addressdetails": 1,
        },
        headers=OSM_HEADERS,
        timeout=10,
    )
    if resp.status_code != 200:
        raise LiveFetchError(f"Nominatim HTTP {resp.status_code}")
    out = []
    seen_ids = set()
    for el in resp.json():
        if el.get("category") != "amenity" and el.get("addresstype") != "amenity":
            continue
        name = (el.get("name") or "").strip()
        if not name:
            continue
        try:
            plat, plng = float(el["lat"]), float(el["lon"])
        except (KeyError, TypeError, ValueError):
            continue
        if _haversine_km(lat, lng, plat, plng) > r_km:
            continue
        otype = el.get("osm_type", "node")
        oid = el.get("osm_id")
        pid = f"osm:{otype}/{oid}"
        if pid in seen_ids:
            continue
        seen_ids.add(pid)
        extra = el.get("extratags") or {}
        cuisine = (extra.get("cuisine") or "").replace(";", ", ").replace("_", " ")
        amenity = (el.get("type") or "").replace("_", " ")
        desc_bits = [b for b in (cuisine.title() if cuisine else "", amenity.title() if amenity else "") if b]
        out.append({
            "place_id": pid,
            "name": name,
            "category": infer_category(name, [cuisine, amenity]),
            "address": _osm_address(el.get("address") or {}) or el.get("display_name", ""),
            "lat": plat,
            "lng": plng,
            "description": " · ".join(desc_bits + ["Diambil langsung dari OpenStreetMap."]),
            "hours": extra.get("opening_hours") or "",
            "maps_uri": f"https://www.google.com/maps/search/?api=1&query={plat},{plng}",
            "google_rating": None,
            "google_count": 0,
            "source_url": f"https://www.openstreetmap.org/{otype}/{oid}",
            "source_note": "OpenStreetMap (Live)",
            "data_source": "osm",
            "raw_place": None,
        })
    return out


def fetch_osm_places(lat, lng, radius_km, query=None, post=None, get=None):
    # Gunakan Nominatim sebagai jalur utama OSM karena jauh lebih cepat & tahan rate-limit dibanding Overpass publik.
    if post is None:
        try:
            return _fetch_nominatim_places(lat, lng, radius_km, query=query, get=get)
        except Exception:
            pass

    post = post or requests.post
    radius_m = int(max(300, min(float(radius_km or 3.0) * 1000, 15000)))
    overpass_ql = (
        f"[out:json][timeout:8];"
        f'(nwr(around:{radius_m},{lat},{lng})["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream|bakery)$"]["name"];);'
        f"out center tags 40;"
    )
    last_err = None
    data = None
    for endpoint in OVERPASS_URLS:
        try:
            resp = post(endpoint, data={"data": overpass_ql}, headers=OSM_HEADERS, timeout=9)
            if resp.status_code == 200:
                data = resp.json()
                break
            last_err = f"HTTP {resp.status_code}"
        except Exception as err:
            last_err = str(err)
    if data is None:
        raise LiveFetchError(f"Koneksi ke OpenStreetMap gagal: {last_err}")

    q_lower = (query or "").strip().lower()
    out = []
    seen_ids = set()
    for el in data.get("elements", []):
        tags = el.get("tags") or {}
        name = (tags.get("name") or "").strip()
        if not name:
            continue
        plat = el.get("lat") if el.get("lat") is not None else (el.get("center") or {}).get("lat")
        plng = el.get("lon") if el.get("lon") is not None else (el.get("center") or {}).get("lon")
        if plat is None or plng is None:
            continue
        cuisine = (tags.get("cuisine") or "").replace(";", ", ").replace("_", " ")
        amenity = (tags.get("amenity") or "").replace("_", " ")
        if q_lower and q_lower not in f"{name} {cuisine} {amenity}".lower():
            continue
        pid = f"osm:{el.get('type', 'node')}/{el.get('id')}"
        if pid in seen_ids:
            continue
        seen_ids.add(pid)
        desc_bits = [b for b in (cuisine.title() if cuisine else "", amenity.title() if amenity else "") if b]
        osm_url = f"https://www.openstreetmap.org/{el.get('type', 'node')}/{el.get('id')}"
        out.append({
            "place_id": pid,
            "name": name,
            "category": infer_category(name, [cuisine, amenity]),
            "address": _osm_address(tags),
            "lat": float(plat),
            "lng": float(plng),
            "description": " · ".join(desc_bits + ["Diambil langsung dari OpenStreetMap."]),
            "hours": tags.get("opening_hours") or "",
            "maps_uri": f"https://www.google.com/maps/search/?api=1&query={plat},{plng}",
            "google_rating": None,
            "google_count": 0,
            "source_url": osm_url,
            "source_note": "OpenStreetMap (Live)",
            "data_source": "osm",
            "raw_place": None,
        })
    return out


# ------------------------------------------------------------------ Hybrid Sync & Cache
def _cache_key(source, lat, lng, radius_km, query):
    return f"{source}:{round(lat, 3)}:{round(lng, 3)}:{round(float(radius_km or 3.0), 1)}:{(query or '').strip().lower()}"


def is_cache_fresh(db, key, ttl_minutes=CACHE_TTL_MINUTES):
    row = db.execute("SELECT fetched_at FROM live_cache WHERE cache_key = ?", (key,)).fetchone()
    if not row:
        return False
    try:
        fetched = datetime.strptime(row[0], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except ValueError:
        return False
    return datetime.now(timezone.utc) - fetched < timedelta(minutes=ttl_minutes)


def _find_matching_curated(db, p):
    curated = db.execute(
        "SELECT id, name, lat, lng FROM restaurants WHERE data_source = 'kurasi' AND place_id IS NULL"
    ).fetchall()
    for cid, cname, clat, clng in curated:
        if clat is not None and clng is not None:
            if _haversine_km(clat, clng, p["lat"], p["lng"]) > 0.5:
                continue
        if name_score(cname, p["name"]) >= 0.75:
            return cid
    return None


def upsert_live_places(db, places):
    now = iso_now()
    created_at = (datetime.now(timezone.utc) - timedelta(days=DEFAULT_AGE_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    added = 0
    updated = 0
    for p in places:
        pid = p["place_id"]
        existing = db.execute("SELECT id, data_source FROM restaurants WHERE place_id = ?", (pid,)).fetchone()
        if existing:
            rid, dsrc = existing[0], existing[1]
            if dsrc == "kurasi":
                db.execute(
                    "UPDATE restaurants SET lat = ?, lng = ?, maps_uri = COALESCE(NULLIF(?, ''), maps_uri), "
                    "google_rating = COALESCE(?, google_rating), "
                    "google_count = CASE WHEN ? > 0 THEN ? ELSE google_count END, "
                    "hours = COALESCE(NULLIF(hours, ''), ?), fetched_at = ? WHERE id = ?",
                    (p["lat"], p["lng"], p["maps_uri"], p["google_rating"], p["google_count"], p["google_count"], p["hours"], now, rid),
                )
            else:
                db.execute(
                    "UPDATE restaurants SET name = ?, category = ?, address = COALESCE(NULLIF(?, ''), address), "
                    "lat = ?, lng = ?, description = ?, hours = COALESCE(NULLIF(?, ''), hours), "
                    "maps_uri = ?, google_rating = ?, google_count = ?, fetched_at = ?, data_source = ?, "
                    "source_url = ?, source_note = ? WHERE id = ?",
                    (
                        p["name"], p["category"], p["address"], p["lat"], p["lng"],
                        p["description"], p["hours"], p["maps_uri"], p["google_rating"],
                        p["google_count"], now, p["data_source"], p["source_url"], p["source_note"], rid,
                    ),
                )
            updated += 1
        else:
            curated_id = _find_matching_curated(db, p)
            if curated_id is not None:
                db.execute(
                    "UPDATE restaurants SET place_id = ?, lat = ?, lng = ?, maps_uri = COALESCE(NULLIF(?, ''), maps_uri), "
                    "google_rating = COALESCE(?, google_rating), "
                    "google_count = CASE WHEN ? > 0 THEN ? ELSE google_count END, "
                    "hours = COALESCE(NULLIF(hours, ''), ?), fetched_at = ? WHERE id = ?",
                    (pid, p["lat"], p["lng"], p["maps_uri"], p["google_rating"], p["google_count"], p["google_count"], p["hours"], now, curated_id),
                )
                rid = curated_id
                updated += 1
            else:
                cur = db.execute(
                    "INSERT INTO restaurants (name, category, address, lat, lng, description, hours, created_at, "
                    "search_query, source_url, source_note, place_id, maps_uri, google_rating, google_count, fetched_at, data_source) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        p["name"], p["category"], p["address"], p["lat"], p["lng"],
                        p["description"], p["hours"], created_at, p["name"],
                        p["source_url"], p["source_note"], pid, p["maps_uri"],
                        p["google_rating"], p["google_count"], now, p["data_source"],
                    ),
                )
                rid = cur.lastrowid
                added += 1

        if p.get("raw_place") and p["data_source"] == "google":
            store_reviews(db, rid, p["raw_place"])

    db.commit()
    return added, updated


def sync_live_area(db, lat, lng, radius_km=3.0, query=None, force=False, post=None, get=None):
    source = active_live_source()
    key = _cache_key(source, lat, lng, radius_km, query)
    if not force and is_cache_fresh(db, key):
        return {"source": source, "cached": True, "added": 0, "updated": 0, "total_found": 0}

    warning = None
    if source == "google":
        try:
            places = fetch_google_places(lat, lng, radius_km, query=query, post=post)
        except LiveFetchError as err:
            warning = f"{err} — beralih ke OpenStreetMap."
            source = "osm"
            places = fetch_osm_places(lat, lng, radius_km, query=query, post=post, get=get)
    else:
        places = fetch_osm_places(lat, lng, radius_km, query=query, post=post, get=get)

    added, updated = upsert_live_places(db, places)
    db.execute(
        "INSERT OR REPLACE INTO live_cache (cache_key, source, fetched_at, added_count, total_found) "
        "VALUES (?, ?, ?, ?, ?)",
        (key, source, iso_now(), added, len(places)),
    )
    db.commit()
    return {
        "source": source,
        "cached": False,
        "added": added,
        "updated": updated,
        "total_found": len(places),
        "warning": warning,
    }
