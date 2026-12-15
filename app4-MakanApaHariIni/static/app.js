(() => {
  'use strict';

  const CFG = window.APP_CONFIG || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const AREA_PRESETS = [
    { id: 'gps', label: 'GPS Saya' },
    { id: 'tembalang', label: 'Tembalang (Undip)', lat: -7.0500, lng: 110.4380 },
    { id: 'simpanglima', label: 'Simpang Lima', lat: -6.9904, lng: 110.4229 },
    { id: 'kotalama', label: 'Kota Lama', lat: -6.9735, lng: 110.4210 },
  ];
  const PRICE_PRESETS = [
    { label: 'Semua', min: '', max: '' },
    { label: 'Di bawah Rp15 rb', min: '', max: '15000' },
    { label: 'Rp15 rb – 30 rb', min: '15000', max: '30000' },
    { label: 'Di atas Rp30 rb', min: '30000', max: '' },
  ];
  const TAB_HINTS = {
    hits: 'Resto yang paling ramai diulas dalam 14 hari terakhir.',
    baru: 'Resto yang baru bergabung dalam 30 hari terakhir.',
    populer: 'Resto dengan ulasan terbanyak sepanjang waktu.',
    terdekat: 'Resto terdekat dari lokasimu sekarang.',
  };

  const state = {
    lat: CFG.defaultLat, lng: CFG.defaultLng, accuracy: null, located: false,
    locMode: 'gps', areaId: 'tembalang',
    category: '', q: '', minPrice: '', maxPrice: '', radius: '3', minRating: '',
    tab: 'hits', excluded: [], restos: [], lastFetch: null, openId: null,
  };

  // ------------------------------------------------------------ utilities
  const fmtNum = (n) => String(n).replace('.', ',');
  const fmtDist = (km) => (km == null ? '' : km < 1 ? `${Math.round(km * 1000)} m` : `${fmtNum(km.toFixed(1))} km`);
  const stars = (v) => {
    const full = Math.round(v);
    return `<span class="stars" aria-hidden="true">${'★'.repeat(full)}${'☆'.repeat(5 - full)}</span>`;
  };
  const priceRange = (r) => {
    if (r.price_min == null) return '';
    return r.price_min === r.price_max ? rupiah.format(r.price_min) : `${rupiah.format(r.price_min)} – ${rupiah.format(r.price_max)}`;
  };
  const priceText = (price, note) => {
    if (price == null) return '<span class="price-note">Harga cek di lokasi</span>';
    return `${note ? `<span class="price-note">${esc(note)}</span> ` : ''}${rupiah.format(price)}`;
  };
  const rel = (iso) => {
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (days <= 0) return 'hari ini';
    if (days === 1) return 'kemarin';
    if (days < 30) return `${days} hari lalu`;
    if (days < 365) return `${Math.floor(days / 30)} bulan lalu`;
    return `${Math.floor(days / 365)} tahun lalu`;
  };
  const km = (a, b, c, d) => {
    const R = 6371.0088, rad = Math.PI / 180;
    const x = Math.sin(((c - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  const mapsDir = (r) => `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}&travelmode=driving`;

  async function api(path, options) {
    const res = await fetch(path, options);
    let data = null;
    try { data = await res.json(); } catch (_) { /* respons bukan JSON */ }
    if (!res.ok) throw new Error((data && data.error) || `Permintaan gagal (${res.status})`);
    return data;
  }

  function params(extra = {}) {
    const p = new URLSearchParams({ lat: state.lat, lng: state.lng });
    if (state.radius) p.set('radius', state.radius);
    if (state.category) p.set('category', state.category);
    if (state.q) p.set('q', state.q);
    if (state.minPrice !== '') p.set('min_price', state.minPrice);
    if (state.maxPrice !== '') p.set('max_price', state.maxPrice);
    if (state.minRating) p.set('min_rating', state.minRating);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return p;
  }

  // ------------------------------------------------------------- area & filters
  function buildAreaChips() {
    const box = $('#area-chips');
    box.innerHTML = AREA_PRESETS.map((a) =>
      `<button type="button" class="chip" aria-pressed="${a.id === state.areaId}" data-area="${a.id}">${esc(a.label)}</button>`
    ).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-area]');
      if (!b) return;
      const preset = AREA_PRESETS.find((a) => a.id === b.dataset.area);
      if (!preset) return;
      if (preset.id === 'gps') {
        state.locMode = 'gps';
        state.areaId = 'gps';
        syncAreaChips();
        startLocation();
        return;
      }
      setManualLocation(preset.lat, preset.lng, preset.label, preset.id);
    });
  }

  function syncAreaChips() {
    document.querySelectorAll('#area-chips .chip').forEach((c) => {
      c.setAttribute('aria-pressed', String(c.dataset.area === state.areaId));
    });
  }

  function setManualLocation(lat, lng, label, areaId = '') {
    state.locMode = 'manual';
    state.areaId = areaId;
    state.lat = lat;
    state.lng = lng;
    syncAreaChips();
    setLoc('manual', `Area: ${label} (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
    moveUserMarker();
    loadList();
    syncLivePlaces(false);
  }

  async function refreshCategoryChips() {
    const { categories } = await api('/api/categories');
    const box = $('#category-chips');
    const items = [{ category: '' }, ...categories];
    box.innerHTML = items.map((c) =>
      `<button type="button" class="chip" aria-pressed="${c.category === state.category}" data-cat="${esc(c.category)}">${c.category ? esc(c.category) : 'Semua'}</button>`
    ).join('');
  }

  async function buildFilters() {
    buildAreaChips();

    await refreshCategoryChips();
    const box = $('#category-chips');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      state.category = b.dataset.cat;
      syncCategoryChips();
      filtersChanged();
    });

    const pbox = $('#price-chips');
    pbox.innerHTML = PRICE_PRESETS.map((p, i) =>
      `<button type="button" class="chip" aria-pressed="${i === 0}" data-preset="${i}">${p.label}</button>`
    ).join('');
    pbox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-preset]');
      if (!b) return;
      const p = PRICE_PRESETS[Number(b.dataset.preset)];
      $('#min-price').value = p.min;
      $('#max-price').value = p.max;
      state.minPrice = p.min;
      state.maxPrice = p.max;
      syncPresetChips();
      filtersChanged();
    });

    const onSearch = () => {
      state.q = $('#search-q').value.trim();
      filtersChanged();
    };
    $('#search-q').addEventListener('input', onSearch);

    const onPrice = () => {
      state.minPrice = $('#min-price').value.trim();
      state.maxPrice = $('#max-price').value.trim();
      syncPresetChips();
      filtersChanged();
    };
    $('#min-price').addEventListener('change', onPrice);
    $('#max-price').addEventListener('change', onPrice);
    $('#radius').addEventListener('change', (e) => {
      state.radius = e.target.value;
      moveUserMarker();
      filtersChanged();
      syncLivePlaces(false);
    });
    $('#min-rating').addEventListener('change', (e) => { state.minRating = e.target.value; filtersChanged(); });

    $('#reset-filters').addEventListener('click', () => {
      state.category = '';
      state.q = '';
      state.minPrice = '';
      state.maxPrice = '';
      state.radius = '3';
      state.minRating = '';
      $('#search-q').value = '';
      $('#min-price').value = '';
      $('#max-price').value = '';
      $('#radius').value = '3';
      $('#min-rating').value = '';
      syncCategoryChips();
      syncPresetChips();
      moveUserMarker();
      filtersChanged();
    });
    updateResetBtn();
  }

  function syncCategoryChips() {
    document.querySelectorAll('#category-chips .chip').forEach((c) => {
      c.setAttribute('aria-pressed', String(c.dataset.cat === state.category));
    });
  }

  function syncPresetChips() {
    document.querySelectorAll('#price-chips .chip').forEach((c, i) => {
      const p = PRICE_PRESETS[i];
      c.setAttribute('aria-pressed', String(p.min === state.minPrice && p.max === state.maxPrice));
    });
  }

  function updateResetBtn() {
    const active = Boolean(state.category || state.q || state.minPrice !== '' || state.maxPrice !== '' || state.radius !== '3' || state.minRating);
    $('#reset-filters').hidden = !active;
  }

  let filterTimer;
  function filtersChanged() {
    state.excluded = [];
    updateResetBtn();
    clearTimeout(filterTimer);
    filterTimer = setTimeout(loadList, 160);
  }

  // ------------------------------------------------------------- shuffle
  async function shuffle(reset) {
    const btn = $('#shuffle');
    const out = $('#pick-result');
    if (reset) state.excluded = [];
    btn.disabled = true;
    try {
      const data = await api(`/api/random?${params({ exclude: state.excluded.join(',') })}`);
      if (!data.item) {
        out.innerHTML = `<p class="empty">${esc(data.message)}</p>`;
        return;
      }
      state.excluded.push(data.item.id);
      const r = data.restaurant;
      out.innerHTML = `
        <div class="result">
          <p class="meta">Coba makan ini hari ini</p>
          <p class="dish">${esc(data.item.name)}</p>
          <p><span class="price">${priceText(data.item.price, data.item.price_note)}</span> · ${esc(r.name)}</p>
          <p class="meta">
            <span>${stars(r.avg_rating)} <span class="score">${r.review_count ? fmtNum(r.avg_rating.toFixed(1)) : 'Belum ada rating'}</span></span>
            ${r.distance_km != null ? `<span>${fmtDist(r.distance_km)} dari kamu</span>` : ''}
            <span>${esc(r.category)}</span>
          </p>
          ${data.item.description ? `<p class="meta">${esc(data.item.description)}</p>` : ''}
          <div class="result-actions">
            <button type="button" class="btn" id="reroll">Bukan yang ini</button>
            <button type="button" class="btn primary" id="see-resto" data-id="${r.id}">Lihat resto</button>
          </div>
        </div>`;
      $('#reroll').addEventListener('click', () => shuffle(false));
      $('#see-resto').addEventListener('click', () => openDetail(r.id));
    } catch (err) {
      out.innerHTML = `<p class="empty">${esc(err.message)}</p>`;
    } finally {
      btn.disabled = false;
    }
  }

  // ---------------------------------------------------------------- list
  async function loadList() {
    const list = $('#list');
    $('#tab-hint').textContent = TAB_HINTS[state.tab];
    try {
      const data = await api(`/api/restaurants?${params({ list: state.tab, limit: 50 })}`);
      state.restos = data.restaurants;
      state.lastFetch = { lat: state.lat, lng: state.lng };
      $('#list-count').textContent = `${data.count}`;
      if (!data.restaurants.length) {
        if (state.tab === 'baru') {
          list.innerHTML = '<p class="empty">Belum ada resto baru dalam 30 hari terakhir.</p>';
        } else {
          list.innerHTML = `
            <div class="empty">
              <p style="margin:0">Belum ada resto yang cocok di radius ${state.radius ? `${fmtNum(state.radius)} km` : 'ini'} dari titik pencarianmu.</p>
              <div class="empty-actions">
                <button type="button" class="btn sm" data-quick-area="tembalang">Coba Tembalang</button>
                <button type="button" class="btn sm" data-quick-area="simpanglima">Coba Simpang Lima</button>
                ${state.radius ? '<button type="button" class="btn sm" data-quick-all="1">Tampilkan Semua Radius</button>' : ''}
              </div>
            </div>`;
        }
      } else {
        list.innerHTML = data.restaurants.map(cardHtml).join('');
        if (state.tab === 'hits' && data.restaurants.every((r) => r.recent_count === 0)) {
          $('#tab-hint').textContent = 'Belum ada ulasan baru dalam 14 hari terakhir, jadi daftar diurutkan menurut rating & jarak.';
        }
      }
      drawMarkers();
    } catch (err) {
      list.innerHTML = `<p class="empty">${esc(err.message)}</p>`;
    }
  }

  let syncingLive = false;
  async function syncLivePlaces(force = false) {
    if (syncingLive) return;
    syncingLive = true;
    const bar = $('#live-bar');
    const txt = $('#live-status');
    const btn = $('#live-sync-btn');
    const expected = CFG.liveSource === 'google' ? 'Google Maps' : 'OpenStreetMap';
    bar.classList.add('busy');
    btn.disabled = true;
    txt.textContent = `Mengambil resto sekitar dari ${expected}…`;
    try {
      const res = await api('/api/places/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: state.lat,
          lng: state.lng,
          radius: state.radius ? Number(state.radius) : 5,
          q: state.q,
          force,
        }),
      });
      const label = res.source === 'google' ? 'Google Maps (Live)' : 'OpenStreetMap (Live)';
      if (!res.ok) {
        txt.textContent = `Mode offline/cache · ${res.warning || 'Gagal menyambung ke peta live.'}`;
      } else if (res.cached) {
        txt.textContent = `Sumber: ${label} · data area sudah tersimpan di cache`;
      } else {
        const extra = res.added > 0 ? `+${res.added} resto baru` : `${res.total_found} tempat diperiksa`;
        const hint = res.source === 'osm' && CFG.liveSource !== 'google'
          ? ' · (isi GOOGLE_PLACES_API_KEY di .env untuk Google Maps)'
          : '';
        txt.textContent = `Sumber: ${label} · ${extra}${res.warning ? ` (${res.warning})` : ''}${hint}`;
        if (res.added > 0 || res.updated > 0) {
          await refreshCategoryChips().catch(() => {});
          await loadList();
        }
      }
    } catch (err) {
      txt.textContent = `Mode lokal/cache (${err.message})`;
    } finally {
      bar.classList.remove('busy');
      btn.disabled = false;
      syncingLive = false;
    }
  }

  function cardHtml(r) {
    const badges = [];
    if (state.tab === 'hits' && r.recent_count > 0) badges.push(`${r.recent_count} ulasan baru`);
    if (r.is_new) badges.push('Baru');
    const srcBadge = r.data_source === 'google'
      ? '<span class="badge src">Google Maps</span>'
      : r.data_source === 'osm'
        ? '<span class="badge src">OSM</span>'
        : '';
    return `
      <button type="button" class="resto" data-id="${r.id}">
        <span class="resto-head">
          <span class="resto-name">${esc(r.name)}</span>
          <span>${badges.map((b) => `<span class="badge">${esc(b)}</span>`).join(' ')} ${srcBadge}</span>
        </span>
        <span class="meta">
          <span>${stars(r.avg_rating)} <span class="score">${r.review_count ? fmtNum(r.avg_rating.toFixed(1)) : '–'}</span> (${r.review_count})${r.google_count ? ' · Google' : ''}</span>
          <span>${esc(r.category)}</span>
          ${r.distance_km != null ? `<span>${fmtDist(r.distance_km)}</span>` : ''}
        </span>
        ${r.address ? `<span class="resto-addr">${esc(r.address)}</span>` : ''}
        ${priceRange(r) ? `<span class="meta">${priceRange(r)}</span>` : ''}
      </button>`;
  }

  function bindTabs() {
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      state.tab = b.dataset.tab;
      document.querySelectorAll('#tabs button').forEach((t) => t.setAttribute('aria-selected', String(t === b)));
      loadList();
    });
    $('#list').addEventListener('click', (e) => {
      const qa = e.target.closest('[data-quick-area]');
      if (qa) {
        const preset = AREA_PRESETS.find((a) => a.id === qa.dataset.quickArea);
        if (preset) setManualLocation(preset.lat, preset.lng, preset.label, preset.id);
        return;
      }
      if (e.target.closest('[data-quick-all]')) {
        state.radius = '';
        $('#radius').value = '';
        updateResetBtn();
        moveUserMarker();
        loadList();
        return;
      }
      const b = e.target.closest('[data-id]');
      if (b) openDetail(Number(b.dataset.id));
    });
  }

  // -------------------------------------------------------------- detail
  async function openDetail(id) {
    const dlg = $('#detail');
    const body = $('#detail-body');
    state.openId = id;
    if (!dlg.open) {
      body.innerHTML = '<p class="meta">Memuat…</p>';
      dlg.showModal();
    }
    try {
      const d = await api(`/api/restaurants/${id}?${new URLSearchParams({ lat: state.lat, lng: state.lng })}`);
      renderDetail(d);
    } catch (err) {
      body.innerHTML = `<p class="empty">${esc(err.message)}</p><button type="button" class="btn" id="d-close">Tutup</button>`;
      $('#d-close').addEventListener('click', () => dlg.close());
    }
  }

  function renderDetail({ restaurant: r, menu, reviews, breakdown }) {
    const stored = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;
    const bars = [5, 4, 3, 2, 1].map((n) => `
      <div class="bar"><span>${n}</span><i><b style="width:${Math.round(((breakdown[n] || 0) / stored) * 100)}%"></b></i><span>${breakdown[n] || 0}</span></div>`).join('');
    $('#detail-body').innerHTML = `
      <div class="d-head">
        <div>
          <h2 id="d-name">${esc(r.name)}</h2>
          <p class="meta"><span>${esc(r.category)}</span>${r.distance_km != null ? `<span>${fmtDist(r.distance_km)} dari titik cari</span>` : ''}</p>
        </div>
        <button type="button" class="close" id="d-close" aria-label="Tutup">✕</button>
      </div>
      ${r.description ? `<p>${esc(r.description)}</p>` : ''}
      <p class="meta">${esc(r.address || '')}</p>
      ${r.hours ? `<p class="meta">Jam buka: ${esc(r.hours)}</p>` : ''}
      ${r.has_coords
        ? `<p><a class="btn primary" href="${mapsDir(r)}" target="_blank" rel="noopener">Buka rute di Google Maps</a></p>`
        : `<p><a class="btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name} Semarang`)}" target="_blank" rel="noopener">Cari di Google Maps</a></p>`}
      ${r.source_url ? `<p class="source">Sumber data: <a href="${esc(r.source_url)}" target="_blank" rel="noopener">${esc(r.source_note || 'artikel')}</a></p>` : ''}

      <h3>Rating</h3>
      <div class="summary">
        <div>
          <div class="big-score">${r.review_count ? fmtNum(r.avg_rating.toFixed(1)) : '–'}</div>
          ${stars(r.avg_rating)}
          <div class="meta">${r.review_count} ulasan${r.google_count ? ` (${r.google_count} dari Google Maps)` : ''}</div>
        </div>
        <div class="bars" aria-label="Sebaran rating dari ulasan yang ditampilkan">${bars}<span>Dari ${stored === 1 && !Object.values(breakdown).some(Boolean) ? 0 : stored} ulasan yang ditampilkan</span></div>
      </div>
      ${r.google_count ? '<p class="source">Rating dan ulasan bertanda Google berasal dari Google Maps.</p>' : ''}

      <h3>Menu</h3>
      ${menu.length ? `<ul class="menu">${menu.map((m) => `
        <li><span>${esc(m.name)}${m.description ? `<small>${esc(m.description)}</small>` : ''}</span><strong>${priceText(m.price, m.price_note)}</strong></li>`).join('')}</ul>`
        : '<p class="empty">Menu belum tersedia.</p>'}

      <h3>Ulasan</h3>
      ${reviews.length ? reviews.map((v) => `
        <div class="review">
          <div class="meta"><strong>${v.author_url && /^https:\/\//.test(v.author_url)
            ? `<a href="${esc(v.author_url)}" target="_blank" rel="noopener">${esc(v.author)}</a>` : esc(v.author)}</strong>
            ${stars(v.rating)}<span class="sr-only"> ${v.rating} dari 5</span> · ${rel(v.created_at)}
            ${v.source === 'google' ? '<span class="badge g">Google</span>' : ''}</div>
          ${v.comment ? `<p>${esc(v.comment)}</p>` : ''}
        </div>`).join('') : '<p class="empty">Belum ada ulasan. Jadilah yang pertama.</p>'}

      <h3>Tulis ulasan</h3>
      <form class="review-form" id="review-form" novalidate>
        <fieldset class="rate-pick">
          <legend>Rating</legend>
          ${[1, 2, 3, 4, 5].map((n) => `<input type="radio" name="rating" id="rt${n}" value="${n}"><label for="rt${n}">${n}★</label>`).join('')}
        </fieldset>
        <label class="inline">Namamu (opsional)<input name="author" maxlength="40" autocomplete="nickname"></label>
        <label class="inline">Ulasan<textarea name="comment" maxlength="500" placeholder="Ceritakan pengalamanmu makan di sini"></textarea></label>
        <p class="form-msg" id="form-msg" role="status"></p>
        <button type="submit" class="btn primary">Kirim ulasan</button>
      </form>`;
    $('#d-close').addEventListener('click', () => $('#detail').close());
    $('#review-form').addEventListener('submit', (e) => submitReview(e, r.id));
  }

  async function submitReview(e, id) {
    e.preventDefault();
    const form = e.target;
    const msg = $('#form-msg');
    const rating = form.querySelector('input[name="rating"]:checked');
    msg.className = 'form-msg';
    if (!rating) {
      msg.classList.add('err');
      msg.textContent = 'Pilih rating 1 sampai 5 dulu.';
      return;
    }
    try {
      await api(`/api/restaurants/${id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: Number(rating.value),
          author: form.author.value,
          comment: form.comment.value,
        }),
      });
      await openDetail(id);
      loadList();
    } catch (err) {
      msg.classList.add('err');
      msg.textContent = err.message;
    }
  }

  // ------------------------------------------------------------ location
  function setLoc(kind, text) {
    $('#loc-dot').className = `dot ${kind}`;
    $('#loc-text').textContent = text;
  }

  let watchId = null;
  function startLocation() {
    if (!('geolocation' in navigator)) {
      state.locMode = 'manual';
      state.areaId = 'tembalang';
      syncAreaChips();
      setLoc('off', 'Browser tidak mendukung lokasi. Memakai area Tembalang.');
      if (!state.lastFetch) loadList();
      return;
    }
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    state.locMode = 'gps';
    state.areaId = 'gps';
    syncAreaChips();
    setLoc('', 'Mencari lokasimu…');
    watchId = navigator.geolocation.watchPosition(onPosition, onPositionError, {
      enableHighAccuracy: true, maximumAge: 10000, timeout: 15000,
    });
  }

  function onPosition(pos) {
    if (state.locMode !== 'gps') return;
    const { latitude, longitude, accuracy } = pos.coords;
    const first = !state.located;
    state.lat = latitude;
    state.lng = longitude;
    state.accuracy = accuracy;
    state.located = true;
    setLoc('live', `Lokasi langsung aktif (akurasi ± ${Math.round(accuracy)} m)`);
    moveUserMarker();
    const moved = state.lastFetch ? km(state.lastFetch.lat, state.lastFetch.lng, latitude, longitude) * 1000 : Infinity;
    if (first || moved > 100) {
      loadList();
      if (first || moved > 300) syncLivePlaces(false);
    }
  }

  function onPositionError(err) {
    if (state.locMode !== 'gps') return;
    const reason = {
      1: 'Izin lokasi ditolak. Memakai area Tembalang.',
      2: 'Lokasi tidak tersedia. Memakai area Tembalang.',
      3: 'Pencarian lokasi terlalu lama. Memakai area Tembalang.',
    }[err.code] || 'Lokasi gagal dibaca. Memakai area Tembalang.';
    state.areaId = 'tembalang';
    syncAreaChips();
    setLoc('off', reason);
    if (!state.located && !state.lastFetch) {
      loadList();
      syncLivePlaces(false);
    }
  }

  // ---------------------------------------------------------------- maps (Google Maps OR Leaflet/OSM)
  let mapEngine = null; // 'google' | 'leaflet'
  let map = null, userMarker = null, radiusCircle = null, markers = [];

  function loadMaps() {
    if (CFG.mapsKey) {
      window.gm_authFailure = () => initLeafletFallback();
      window.initMap = () => {
        mapEngine = 'google';
        $('#map-card').hidden = false;
        $('#map-hint').textContent = 'Google Maps aktif';
        map = new google.maps.Map($('#map'), {
          center: { lat: state.lat, lng: state.lng }, zoom: 14,
          mapTypeControl: false, streetViewControl: false, fullscreenControl: true,
        });
        moveUserMarker();
        drawMarkers();
      };
      const s = document.createElement('script');
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(CFG.mapsKey)}&callback=initMap&loading=async`;
      s.async = true;
      s.onerror = () => initLeafletFallback();
      document.head.appendChild(s);
      return;
    }
    initLeaflet();
  }

  function initLeafletFallback() {
    if (window.L) { initLeaflet(); return; }
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = initLeaflet;
    js.onerror = () => { $('#map-card').hidden = true; };
    document.head.appendChild(js);
  }

  function initLeaflet() {
    if (!window.L) {
      $('#map-card').hidden = true;
      return;
    }
    mapEngine = 'leaflet';
    $('#map-card').hidden = false;
    map = L.map('map').setView([state.lat, state.lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.on('click', (e) => {
      setManualLocation(e.latlng.lat, e.latlng.lng, 'Titik peta');
    });
    moveUserMarker();
    drawMarkers();
  }

  function moveUserMarker() {
    if (!map) return;
    if (mapEngine === 'google') {
      const pos = { lat: state.lat, lng: state.lng };
      if (!userMarker) {
        userMarker = new google.maps.Marker({
          map, position: pos, title: 'Lokasimu', zIndex: 999,
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: '#1a73e8', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
        });
      } else {
        userMarker.setPosition(pos);
      }
      return;
    }
    if (mapEngine === 'leaflet') {
      const pos = [state.lat, state.lng];
      if (!userMarker) {
        userMarker = L.circleMarker(pos, {
          radius: 8, color: '#ffffff', weight: 2.5, fillColor: '#1a73e8', fillOpacity: 1,
        }).addTo(map).bindTooltip('Titik pencarianmu');
      } else {
        userMarker.setLatLng(pos);
      }
      if (radiusCircle) {
        radiusCircle.remove();
        radiusCircle = null;
      }
      if (state.radius) {
        radiusCircle = L.circle(pos, {
          radius: Number(state.radius) * 1000,
          color: '#1a73e8', weight: 1.5, opacity: 0.45,
          fillColor: '#1a73e8', fillOpacity: 0.08, interactive: false,
        }).addTo(map);
      }
    }
  }

  function drawMarkers() {
    if (!map) return;
    if (mapEngine === 'google') {
      markers.forEach((m) => m.setMap(null));
      markers = [];
      const bounds = new google.maps.LatLngBounds({ lat: state.lat, lng: state.lng });
      state.restos.filter((r) => r.has_coords).forEach((r) => {
        const m = new google.maps.Marker({ map, position: { lat: r.lat, lng: r.lng }, title: r.name });
        m.addListener('click', () => openDetail(r.id));
        markers.push(m);
        bounds.extend(m.getPosition());
      });
      if (markers.length) map.fitBounds(bounds, 40);
      else map.setCenter({ lat: state.lat, lng: state.lng });
      return;
    }
    if (mapEngine === 'leaflet') {
      markers.forEach((m) => m.remove());
      markers = [];
      const pts = [[state.lat, state.lng]];
      state.restos.filter((r) => r.has_coords).forEach((r) => {
        const marker = L.circleMarker([r.lat, r.lng], {
          radius: 8, color: '#ffffff', weight: 2, fillColor: '#d9541e', fillOpacity: 0.95,
        }).addTo(map);
        const dist = r.distance_km != null ? ` · ${fmtDist(r.distance_km)}` : '';
        const price = priceRange(r) ? `<br>${esc(priceRange(r))}` : '';
        marker.bindPopup(`
          <div class="map-pop-title">${esc(r.name)}</div>
          <div class="map-pop-meta">${esc(r.category)}${dist}${price}</div>
          <button type="button" class="map-pop-btn" data-open-id="${r.id}">Lihat detail</button>
        `);
        marker.on('popupopen', () => {
          const btn = document.querySelector(`.map-pop-btn[data-open-id="${r.id}"]`);
          if (btn) btn.addEventListener('click', () => openDetail(r.id), { once: true });
        });
        markers.push(marker);
        pts.push([r.lat, r.lng]);
      });
      if (pts.length > 1) {
        map.fitBounds(pts, { padding: [36, 36], maxZoom: 15 });
      } else {
        map.setView([state.lat, state.lng], 14);
      }
    }
  }

  // ---------------------------------------------------------------- init
  async function init() {
    $('#shuffle').addEventListener('click', () => shuffle(true));
    $('#loc-retry').addEventListener('click', startLocation);
    $('#live-sync-btn').addEventListener('click', () => syncLivePlaces(true));
    bindTabs();
    $('#tab-hint').textContent = TAB_HINTS[state.tab];
    try {
      await buildFilters();
    } catch (err) {
      $('#category-chips').innerHTML = `<span class="meta">${esc(err.message)}</span>`;
    }
    api('/api/status').then((s) => {
      if (!s.no_coords) return;
      const box = $('#notice');
      box.innerHTML = `${s.no_coords} dari ${s.total} resto belum punya koordinat, jadi tidak muncul saat radius dipakai dan jaraknya belum bisa dihitung. `
        + 'Jalankan <code>python import_places.py</code> (lihat README), atau pilih radius "Semua".';
      box.hidden = false;
    }).catch(() => {});
    loadMaps();
    startLocation();
    // Bila lokasi tidak kunjung datang, tetap tampilkan daftar dari lokasi awal.
    setTimeout(() => {
      if (!state.lastFetch) {
        loadList();
        syncLivePlaces(false);
      }
    }, 1200);
  }

  init();
})();
