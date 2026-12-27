-- 069_coass_card_identity_fields.sql
-- Dedicated First Name, Last Name, Gender, and Drawn Signature image for Kartu Tanda Dokter Muda

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS coass_first_name VARCHAR(60),
  ADD COLUMN IF NOT EXISTS coass_last_name VARCHAR(60),
  ADD COLUMN IF NOT EXISTS coass_gender VARCHAR(10),
  ADD COLUMN IF NOT EXISTS coass_signature_img TEXT;
