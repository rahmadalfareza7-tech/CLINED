-- CLINED · Integrasi Ebook Catatan Blok dengan halaman pilihan BLOK UAB
ALTER TABLE textbooks
  ADD COLUMN IF NOT EXISTS block_code VARCHAR(32) NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_textbooks_block_code
  ON textbooks (block_code)
  WHERE active = TRUE AND block_code <> '';
