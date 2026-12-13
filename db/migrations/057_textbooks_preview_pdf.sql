-- CLINED · File PDF Preview terpisah (mis. 3 halaman sampel) sebelum membeli ebook/textbook
ALTER TABLE textbooks
  ADD COLUMN IF NOT EXISTS preview_storage_key TEXT NOT NULL DEFAULT '';

ALTER TABLE textbooks
  ADD COLUMN IF NOT EXISTS preview_size_bytes BIGINT NOT NULL DEFAULT 0;
