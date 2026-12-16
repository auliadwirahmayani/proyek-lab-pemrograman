// Pemeriksaan Cloudflare Turnstile di server (Milestone 8, dipindah ke sini
// di Milestone 12 supaya dipakai juga oleh /api/orders/lookup).
//
// Token dari browser dikirim ke Cloudflare bersama kunci rahasia
// TURNSTILE_SECRET_KEY (lokal: .dev.vars, online: secret Cloudflare).
// Gagal menghubungi Cloudflare = dianggap tidak lolos (gagal tertutup).

export async function periksaTurnstile(
  token: string,
  rahasia: string,
  ip: string | null,
): Promise<boolean> {
  const data = new FormData();
  data.append("secret", rahasia);
  data.append("response", token);
  if (ip) data.append("remoteip", ip);
  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: data },
    );
    const hasil = (await res.json()) as { success?: boolean };
    return hasil.success === true;
  } catch {
    return false;
  }
}
