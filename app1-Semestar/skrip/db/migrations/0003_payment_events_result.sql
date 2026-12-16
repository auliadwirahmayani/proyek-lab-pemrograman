-- Milestone 11: hasil penanganan setiap webhook di payment_events.
--
-- Tanpa kolom ini, catatan hanya berisi isi webhook dan apakah tokennya asli
-- (verified). Kolom result menulis apa yang dilakukan server, supaya pesanan
-- yang "tertahan" bisa ditelusuri tanpa membaca kode (roadmap risiko 4).
-- Nilai yang ditulis functions/api/webhooks/sumopod.ts: lunas-token-<n>,
-- sudah-lunas, gagal, kedaluwarsa, diabaikan-status-<status>,
-- diabaikan-jenis-lain, diabaikan-pesanan-tidak-dikenal, ditolak-token,
-- ditolak-isi, ditolak-nominal, ditolak-payment-id.
ALTER TABLE payment_events ADD COLUMN result TEXT;
