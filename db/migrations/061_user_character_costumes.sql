-- CLINED · Per-User Modular 2D Flat-Vector Character & Costume System
-- Stores active character config, Diamond-purchased items, and Admin-granted exclusive costumes.

CREATE TABLE IF NOT EXISTS user_characters (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  owned_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  granted_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_characters_updated_at ON user_characters (updated_at DESC);
