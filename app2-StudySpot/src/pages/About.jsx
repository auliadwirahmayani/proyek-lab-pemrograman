const values = [
  {
    number: '01',
    title: 'Accessibility',
    description: 'Membuat informasi tempat belajar lebih mudah ditemukan dalam satu platform.',
    note: 'lebih mudah dijangkau',
  },
  {
    number: '02',
    title: 'Discovery',
    description: 'Membuka kemungkinan menemukan tempat baru yang mungkin belum pernah kamu ketahui.',
    note: 'selalu ada sudut baru',
  },
  {
    number: '03',
    title: 'Transparency',
    description: 'Menyajikan informasi dengan jelas, dan tidak mengarang data yang belum diketahui.',
    note: 'jelas, apa adanya',
  },
  {
    number: '04',
    title: 'Flexibility',
    description: 'Memahami bahwa setiap orang punya kebutuhan dan preferensi belajar yang berbeda.',
    note: 'caramu, ruangmu',
  },
]

const audiences = [
  {
    name: 'Pelajar',
    detail: 'Tempat untuk membaca, belajar, dan mengerjakan tugas sekolah.',
    marker: 'catatan kecil',
  },
  {
    name: 'Mahasiswa',
    detail: 'Ruang untuk tugas, diskusi kelompok, atau belajar mandiri.',
    marker: 'ide bertemu',
  },
  {
    name: 'Independent Learners',
    detail: 'Sudut nyaman untuk membaca, bekerja, dan mengembangkan ide.',
    marker: 'terus bertumbuh',
  },
]

function About() {
  return (
    <main className="about-page">
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-hero__copy">
          <p className="eyebrow"><span className="eyebrow__dot" /> sebuah direktori kecil dari Semarang</p>
          <h1 id="about-title">Setiap ide membutuhkan <em>ruang untuk tumbuh.</em></h1>
          <p>
            StudySpot lahir dari keinginan sederhana untuk membantu setiap orang
            menemukan ruang yang tepat untuk belajar, berpikir, dan menciptakan sesuatu.
          </p>
        </div>
        <div className="about-hero__visual" aria-hidden="true">
          <span className="about-hero__sun">☼</span>
          <span className="about-hero__orbit about-hero__orbit--one" />
          <span className="about-hero__orbit about-hero__orbit--two" />
          <span className="about-hero__desk" />
          <span className="about-hero__book about-hero__book--one" />
          <span className="about-hero__book about-hero__book--two" />
          <span className="about-hero__visual-note">make room<br />for ideas</span>
          <span className="about-hero__caption">ruang untuk belajar · Semarang</span>
        </div>
      </section>

      <section className="about-story" aria-labelledby="about-story-title">
        <div className="about-story__label">
          <p className="section-kicker">01 / cerita di balik StudySpot</p>
          <span aria-hidden="true">↘</span>
        </div>
        <div className="about-story__body">
          <h2 id="about-story-title">Berawal dari kebutuhan <em>sederhana.</em></h2>
          <p>
            Menentukan tempat untuk belajar terkadang tidak sesederhana kelihatannya.
            Ada yang mencari suasana tenang, ada yang membutuhkan Wi-Fi dan stopkontak,
            ada pula yang ingin mencari tempat nyaman untuk berdiskusi bersama teman.
          </p>
          <p>Namun, informasi mengenai tempat-tempat tersebut sering tersebar di berbagai platform.</p>
          <p>
            Dari situ, StudySpot hadir sebagai ruang untuk mengumpulkan informasi
            mengenai berbagai tempat belajar di Kota Semarang agar lebih mudah
            ditemukan dan dibandingkan.
          </p>
        </div>
      </section>

      <section className="about-directory" aria-labelledby="about-directory-title">
        <div className="about-directory__heading">
          <p className="section-kicker">02 / apa itu StudySpot?</p>
          <h2 id="about-directory-title">Direktori digital untuk menemukan <em>ruang yang pas.</em></h2>
        </div>
        <div className="about-directory__body">
          <p>
            StudySpot mengumpulkan berbagai pilihan tempat belajar di Semarang,
            supaya kamu bisa melihat informasi dasar dan mempertimbangkan tempat
            yang sesuai dengan kegiatanmu.
          </p>
          <ul>
            <li>Temukan tempat belajar dari berbagai kategori.</li>
            <li>Bandingkan lokasi dan informasi tempat.</li>
            <li>Cari berdasarkan kategori dan kecamatan.</li>
            <li>Lihat fasilitas dan kisaran harga jika tersedia.</li>
          </ul>
          <p className="about-directory__note">
            Cafe, coworking space, perpustakaan, book cafe, creative space,
            ruang publik, dan tempat alternatif lainnya.
          </p>
        </div>
      </section>

      <section className="about-values" aria-labelledby="about-values-title">
        <div className="about-values__intro">
          <p className="section-kicker">03 / yang kami jaga</p>
          <h2 id="about-values-title">Arah kecil,<br /><em>makna besar.</em></h2>
          <p>Nilai-nilai ini menjadi pengingat tentang direktori seperti apa yang ingin kami bangun.</p>
        </div>
        <div className="about-values__grid">
          {values.map((value) => (
            <article className={`about-value about-value--${value.number}`} key={value.number}>
              <span className="about-value__number">{value.number}</span>
              <h3>{value.title}</h3>
              <p>{value.description}</p>
              <span className="about-value__note">{value.note}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="about-audience" aria-labelledby="about-audience-title">
        <div className="about-audience__heading">
          <p className="section-kicker">04 / untuk siapa?</p>
          <h2 id="about-audience-title">Untuk siapa pun yang sedang <em>mencari ruang.</em></h2>
        </div>
        <div className="about-audience__list">
          {audiences.map((audience, index) => (
            <article className="about-audience__item" key={audience.name}>
              <span className="about-audience__number">0{index + 1}</span>
              <div>
                <h3>{audience.name}</h3>
                <p>{audience.detail}</p>
              </div>
              <span className="about-audience__marker">{audience.marker}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="about-closing">
        <p className="section-kicker">ruang berikutnya menunggumu</p>
        <h2>Temukan tempatmu.<br /><em>Temukan fokusmu.</em></h2>
        <p>Setiap orang memiliki cara belajar yang berbeda. Mulailah menemukan ruang yang terasa tepat untukmu bersama StudySpot.</p>
        <div className="about-closing__actions">
          <a className="button button--cream" href="#/explore">Jelajahi Tempat <span aria-hidden="true">↗</span></a>
          <a className="about-closing__support" href="#/support">Dukung StudySpot <span aria-hidden="true">↗</span></a>
        </div>
        <span className="about-closing__doodle" aria-hidden="true">✳</span>
      </section>
    </main>
  )
}

export default About
