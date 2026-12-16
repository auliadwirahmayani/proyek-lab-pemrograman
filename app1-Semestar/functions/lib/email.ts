// Email transaksional Semestar (Milestone 12).
//
// Ibarat kurir: setelah kasir (webhook Sumopod) menerima uang, kurir mengantar
// "kunci loker" (link /unduh/<token>) ke kotak surat pembeli. Kurirnya bisa
// ditukar, seperti modul pembayaran:
//
//   EMAIL_PROVIDER kosong / brevo : Brevo (API transaksional), bawaan. Butuh
//                                   BREVO_API_KEY dan EMAIL_PENGIRIM (alamat
//                                   pengirim yang sudah diverifikasi di Brevo).
//   EMAIL_PROVIDER=tiruan         : tidak mengirim apa pun, hanya menulis
//                                   isi email ke terminal wrangler. Hanya di
//                                   laptop (ditolak di situs online).
//
// Kenapa Brevo (docs/keputusan-teknis.md poin 9): Semestar belum punya domain
// sendiri. Resend tanpa domain hanya bisa mengirim ke email pemilik akun,
// sedangkan Brevo bisa mengirim ke siapa saja dengan pengirim Gmail yang
// sudah diverifikasi (alamat pengirimnya ditulis ulang oleh Brevo, jadi email
// lebih mungkin masuk spam sampai ada domain).
//
// Semua rahasia (BREVO_API_KEY) ada di .dev.vars dan secret Cloudflare.

import { BATAS_LAPOR_HARI } from "../../src/data/toko";

export interface EnvEmail {
  EMAIL_PROVIDER?: string;
  BREVO_API_KEY?: string;
  EMAIL_PENGIRIM?: string;
}

export interface Surat {
  ke: { email: string; nama: string };
  subjek: string;
  html: string;
  teks: string;
}

export interface PengirimEmail {
  nama: string;
  /** Melempar galat bila email tidak diterima penyedia. */
  kirim(surat: Surat): Promise<void>;
}

const LAPTOP = new Set(["localhost", "127.0.0.1", "[::1]"]);
const BATAS_WAKTU_MS = 8_000;

export function pilihPengirimEmail(
  env: EnvEmail,
  alamatSitus: URL,
): PengirimEmail {
  const pilihan = env.EMAIL_PROVIDER?.trim() || "brevo";
  if (pilihan === "tiruan") {
    if (!LAPTOP.has(alamatSitus.hostname)) {
      throw new Error(
        `Email tiruan ditolak di ${alamatSitus.hostname}; hanya untuk laptop`,
      );
    }
    return {
      nama: "tiruan",
      async kirim(surat) {
        console.log(
          `[email tiruan] ke ${surat.ke.email} | ${surat.subjek}\n${surat.teks}`,
        );
      },
    };
  }
  if (pilihan === "brevo") return buatBrevo(env);
  throw new Error(`EMAIL_PROVIDER tidak dikenal: ${pilihan}`);
}

function buatBrevo(env: EnvEmail): PengirimEmail {
  const kunci = env.BREVO_API_KEY?.trim();
  const pengirim = env.EMAIL_PENGIRIM?.trim();
  if (!kunci || !pengirim) {
    throw new Error("BREVO_API_KEY atau EMAIL_PENGIRIM belum diatur");
  }
  return {
    nama: "brevo",
    async kirim(surat) {
      // Dokumentasi: https://developers.brevo.com/reference/sendtransacemail
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": kunci,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Semestar", email: pengirim },
          replyTo: { name: "Semestar", email: pengirim },
          to: [{ email: surat.ke.email, name: surat.ke.nama }],
          subject: surat.subjek,
          htmlContent: surat.html,
          textContent: surat.teks,
          tags: ["unduhan"],
        }),
        signal: AbortSignal.timeout(BATAS_WAKTU_MS),
      });
      if (!res.ok) {
        // Isi balasan galat Brevo berisi kode dan pesan, tanpa rahasia.
        const isi = (await res.text().catch(() => "")).slice(0, 300);
        throw new Error(`Brevo menolak (${res.status}): ${isi}`);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Isi email link unduhan

/** Mencegah nama pembeli dibaca sebagai HTML di dalam email. */
function aman(teks: string): string {
  return teks
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatWaktuWib(iso: string): string {
  return (
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(iso)) + " WIB"
  );
}

interface IsiSuratUnduhan {
  namaPembeli: string;
  nomor: string;
  item: { nama: string; link: string }[];
  berlakuSampai: string;
  batasUnduhan: number;
  halamanPesanan: string;
  kirimUlang: boolean;
}

export function suratUnduhan(d: IsiSuratUnduhan): Omit<Surat, "ke"> {
  const sampai = formatWaktuWib(d.berlakuSampai);
  const subjek = d.kirimUlang
    ? `Link unduhan baru untuk pesanan ${d.nomor}`
    : `Pembayaran berhasil: file Semestar kamu (${d.nomor})`;
  const pembuka = d.kirimUlang
    ? "Ini link unduhan baru untuk pesananmu. Link di email sebelumnya sudah tidak berlaku."
    : "Terima kasih, pembayaranmu sudah kami terima. File template kamu bisa diunduh lewat tombol di bawah.";

  const teks = [
    `Halo ${d.namaPembeli},`,
    "",
    pembuka,
    "",
    ...d.item.map((i) => `- ${i.nama}: ${i.link}`),
    "",
    `Setiap link berlaku sampai ${sampai} dan bisa dipakai maksimal ${d.batasUnduhan} kali unduhan. Jangan bagikan link ini ke orang lain.`,
    "",
    `Nomor pesanan: ${d.nomor}`,
    `Status pesanan: ${d.halamanPesanan}`,
    "",
    `File rusak atau tidak bisa dibuka? Balas email ini paling lambat ${BATAS_LAPOR_HARI} hari setelah pembayaran, sebut nomor pesananmu.`,
    "",
    "Kalau kamu tidak merasa memesan di Semestar, abaikan email ini.",
    "",
    "Salam,",
    "Semestar",
  ].join("\n");

  const tombol = d.item
    .map(
      (i) => `
      <tr><td style="padding:6px 0">
        <a href="${aman(i.link)}" style="display:inline-block;background:#ffcd1c;color:#111111;border:2px solid #111111;border-radius:8px;padding:12px 20px;font-weight:700;text-decoration:none">Unduh ${aman(i.nama)}</a>
      </td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="id"><body style="margin:0;background:#eef2ff;font-family:Arial,Helvetica,sans-serif;color:#111111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2ff;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #111111;border-radius:12px">
<tr><td style="background:#1e3fc7;color:#ffffff;padding:18px 24px;border-radius:10px 10px 0 0;font-size:22px;font-weight:700">Semestar</td></tr>
<tr><td style="padding:24px">
  <p style="margin:0 0 12px;font-size:16px">Halo ${aman(d.namaPembeli)},</p>
  <p style="margin:0 0 16px;font-size:16px;line-height:1.5">${aman(pembuka)}</p>
  <table role="presentation" cellpadding="0" cellspacing="0">${tombol}</table>
  <p style="margin:16px 0 0;font-size:14px;line-height:1.5;color:#3f3f46">Setiap link berlaku sampai <b>${aman(sampai)}</b> dan bisa dipakai maksimal ${d.batasUnduhan} kali unduhan. Jangan bagikan link ini ke orang lain.</p>
  <p style="margin:16px 0 0;font-size:14px;line-height:1.5;color:#3f3f46">Nomor pesanan: <b>${aman(d.nomor)}</b><br>
  <a href="${aman(d.halamanPesanan)}" style="color:#1e3fc7">Lihat status pesanan</a></p>
  <p style="margin:16px 0 0;font-size:14px;line-height:1.5;color:#3f3f46">File rusak atau tidak bisa dibuka? Balas email ini paling lambat ${BATAS_LAPOR_HARI} hari setelah pembayaran, sebut nomor pesananmu.</p>
  <p style="margin:20px 0 0;font-size:13px;color:#52525b">Kalau kamu tidak merasa memesan di Semestar, abaikan email ini.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  return { subjek, html, teks };
}

/** Menyamarkan email untuk ditampilkan: mayra@gmail.com → m***a@gmail.com */
export function samarkanEmail(email: string): string {
  const [nama, domain] = email.split("@");
  if (!nama || !domain) return "***";
  const samar =
    nama.length <= 2 ? `${nama[0]}***` : `${nama[0]}***${nama.at(-1)}`;
  return `${samar}@${domain}`;
}
