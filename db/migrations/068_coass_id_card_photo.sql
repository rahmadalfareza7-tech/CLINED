-- 068_coass_id_card_photo.sql
-- Custom Pas Foto, DMV Print Filter Preset, and Cursive Signature for Kartu Tanda Dokter Muda (Co-Ass License Card)

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS coass_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS coass_photo_filter VARCHAR(20) NOT NULL DEFAULT 'dmv',
  ADD COLUMN IF NOT EXISTS coass_signature VARCHAR(60);
