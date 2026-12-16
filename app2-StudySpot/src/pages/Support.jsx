// Setelah QRIS resmi tersedia, simpan di public/qris-studyspot.png lalu ubah menjadi '/qris-studyspot.png'.
const qrisImage = null
const recipientName = null

const supportUses = [
  'Pengembangan dan pemeliharaan website.',
  'Pengumpulan dan pembaruan informasi tempat belajar.',
  'Pengembangan fitur StudySpot secara bertahap.',
  'Menjaga direktori tetap dapat diakses pengguna.',
]

const supportSteps = [
  'Buka aplikasi pembayaran yang mendukung QRIS.',
  'Pindai kode QRIS StudySpot.',
  'Masukkan nominal dukungan sesuai keinginan.',
  'Konfirmasi pembayaran pada aplikasi masing-masing.',
]

function Support() {
  function scrollToQris() {
    document.getElementById('qris')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="support-page">
      <section className="support-hero">
        <div className="support-hero__copy">
          <p className="eyebrow"><span className="eyebrow__dot" /> Dukungan sukarela, dari hati</p>
          <h1>Tempat baik tumbuh dari <em>dukungan kecil.</em></h1>
          <p className="support-hero__intro">
            StudySpot hadir untuk membantu pelajar dan mahasiswa menemukan ruang
            yang tepat untuk belajar. Dukunganmu membantu kami menjaga dan
            mengembangkan direktori ini agar tetap bermanfaat.
          </p>
          <p className="support-hero__voluntary">Sepenuhnya sukarela. Dukungan bukan syarat untuk menggunakan StudySpot.</p>
          <button className="button button--sage" type="button" onClick={scrollToQris}>
            Dukung Sekarang <span aria-hidden="true">↓</span>
          </button>
        </div>
        <div className="support-hero__art" aria-label="Ilustrasi dekoratif tentang dukungan dan pertumbuhan">
          <div className="support-hero__sun" aria-hidden="true">☼</div>
          <div className="support-hero__plant" aria-hidden="true">
            <span className="support-hero__leaf support-hero__leaf--one" />
            <span className="support-hero__leaf support-hero__leaf--two" />
            <span className="support-hero__stem" />
            <span className="support-hero__pot" />
          </div>
          <p className="support-hero__art-note">small acts<br />help us grow</p>
          <span className="support-hero__art-caption">ilustrasi · semangat tumbuh bersama</span>
        </div>
      </section>

      <section className="support-why">
        <div className="support-why__intro">
          <p className="section-kicker">01 / tumbuh bersama</p>
          <h2>Mengapa mendukung <em>StudySpot?</em></h2>
          <p>Setiap dukungan membantu kami merawat hal-hal kecil yang membuat direktori ini berguna.</p>
        </div>
        <ul className="support-use-list">
          {supportUses.map((item, index) => (
            <li key={item}>
              <span>0{index + 1}</span>
              <p>{item}</p>
              <span aria-hidden="true">↗</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="support-qris-section" id="qris" aria-labelledby="qris-title">
        <div className="support-qris-copy">
          <p className="section-kicker">02 / jika berkenan</p>
          <h2 id="qris-title">Satu scan kecil,<br /><em>banyak arti.</em></h2>
          <p>Dukungan diberikan langsung melalui QRIS. Pilih nominal yang terasa nyaman untukmu—tidak ada jumlah minimum yang ditetapkan StudySpot.</p>
          <p className="support-qris-copy__note">Pembayaran diproses melalui aplikasi pilihanmu. StudySpot tidak memproses atau menyimpan informasi pembayaran.</p>
        </div>
        <div className={`qris-frame${qrisImage ? ' qris-frame--ready' : ''}`}>
          <div className="qris-frame__paper">
            {qrisImage ? (
              <img className="qris-frame__image" src={qrisImage} alt="Kode QRIS resmi StudySpot" />
            ) : (
              <div className="qris-placeholder" role="status">
                <span className="qris-placeholder__ornament" aria-hidden="true">✳</span>
                <span className="qris-placeholder__rule" aria-hidden="true" />
                <strong>QRIS akan<br />segera tersedia</strong>
                <span className="qris-placeholder__caption">ruang untuk kode resmi</span>
              </div>
            )}
            {recipientName && <p className="qris-frame__recipient">{recipientName}</p>}
          </div>
          <span className="qris-frame__index">STUDYSPOT / QRIS</span>
        </div>
      </section>

      <section className="support-how">
        <div>
          <p className="section-kicker">03 / cara memberi dukungan</p>
          <h2>Sesederhana itu.</h2>
          <p>Setelah QRIS resmi tersedia, kamu bisa mengikuti langkah berikut melalui aplikasi pembayaranmu.</p>
        </div>
        <ol className="support-steps">
          {supportSteps.map((step, index) => (
            <li key={step}>
              <span>0{index + 1}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
        <p className="support-how__note">Nominal dukungan sepenuhnya sukarela. Pastikan nama penerima sesuai sebelum mengonfirmasi pembayaran.</p>
      </section>

      <section className="support-thanks">
        <span className="support-thanks__mark" aria-hidden="true">♡</span>
        <p className="section-kicker">04 / terima kasih</p>
        <h2>Terima kasih sudah menjadi bagian dari perjalanan kecil <em>StudySpot.</em></h2>
        <a href="#/explore">Kembali menjelajahi tempat <span aria-hidden="true">↗</span></a>
      </section>
    </main>
  )
}

export default Support
