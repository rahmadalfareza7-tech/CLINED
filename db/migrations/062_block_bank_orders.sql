-- CLINED · Global per-block bank soal ordering controlled by Admin
CREATE TABLE IF NOT EXISTS block_bank_orders (
  block TEXT PRIMARY KEY,
  bank_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
