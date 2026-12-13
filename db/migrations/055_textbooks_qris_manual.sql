-- CLINED: Dukungan pembayaran QRIS Manual (upload bukti + verifikasi 1-klik Admin)
ALTER TABLE textbook_orders
  ADD COLUMN IF NOT EXISTS proof_storage_key TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS proof_mime VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS proof_note VARCHAR(200) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS proof_uploaded_at TIMESTAMPTZ;

ALTER TABLE textbook_entitlements
  DROP CONSTRAINT IF EXISTS textbook_entitlements_source_check;

ALTER TABLE textbook_entitlements
  ADD CONSTRAINT textbook_entitlements_source_check
  CHECK (source IN ('qris_manual', 'mayar', 'midtrans', 'admin_grant'));
