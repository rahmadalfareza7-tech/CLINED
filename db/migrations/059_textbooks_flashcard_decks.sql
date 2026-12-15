-- CLINED · Paid Flashcard Deck per BLOK (Anki TSV / JSON deck storage & preview count)
ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_storage_key TEXT NOT NULL DEFAULT '';
ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_card_count INT NOT NULL DEFAULT 0;
ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_preview_count INT NOT NULL DEFAULT 5;
