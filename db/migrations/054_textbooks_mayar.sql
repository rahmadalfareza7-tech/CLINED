-- CLINED: Tambah dukungan provider Mayar.id (dan tetap dukung Midtrans) pada textbook_orders & textbook_entitlements
ALTER TABLE textbook_orders
  ADD COLUMN IF NOT EXISTS provider VARCHAR(24) NOT NULL DEFAULT 'mayar';

ALTER TABLE textbook_entitlements
  DROP CONSTRAINT IF EXISTS textbook_entitlements_source_check;

ALTER TABLE textbook_entitlements
  ADD CONSTRAINT textbook_entitlements_source_check
  CHECK (source IN ('mayar', 'midtrans', 'admin_grant'));

CREATE INDEX IF NOT EXISTS idx_textbook_orders_tx
  ON textbook_orders (midtrans_transaction_id);

CREATE INDEX IF NOT EXISTS idx_textbook_orders_token
  ON textbook_orders (midtrans_token);
