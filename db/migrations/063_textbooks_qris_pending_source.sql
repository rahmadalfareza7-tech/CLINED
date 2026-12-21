-- Izinkan source 'qris_pending' pada textbook_entitlements untuk akses instan
-- sementara saat user mengirim bukti bayar QRIS sebelum admin crosscheck.

ALTER TABLE textbook_entitlements
  DROP CONSTRAINT IF EXISTS textbook_entitlements_source_check;

ALTER TABLE textbook_entitlements
  ADD CONSTRAINT textbook_entitlements_source_check
  CHECK (source IN ('qris_pending', 'qris_manual', 'mayar', 'midtrans', 'admin_grant'));
