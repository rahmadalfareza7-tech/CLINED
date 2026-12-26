-- CLINED Goes to Co-Ass — Clinical & Learning Suite (Migration 067)
-- Adds:
-- 1. coass_clinical_pearls ("1 Kasus 1 Hari" + Spaced Recall H+3 / H+7 / H+21)
-- 2. coass_rotations (Peta Rotasi 13 Stase / 2-Year Co-Ass Roadmap)

CREATE TABLE IF NOT EXISTS coass_clinical_pearls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL DEFAULT 'IPD',
  dpjp_name VARCHAR(120) NOT NULL DEFAULT '',
  case_topic VARCHAR(160) NOT NULL,
  pearl_text TEXT NOT NULL,
  review_stage SMALLINT NOT NULL DEFAULT 0 CHECK (review_stage >= 0 AND review_stage <= 4),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '3 days'),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coass_pearls_user_due
  ON coass_clinical_pearls (user_id, next_review_at ASC);

CREATE TABLE IF NOT EXISTS coass_rotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming', 'active', 'completed')),
  hospital_name VARCHAR(140) NOT NULL DEFAULT '',
  start_date DATE,
  exam_date DATE,
  grade VARCHAR(20) NOT NULL DEFAULT '',
  reflection TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, department)
);

CREATE INDEX IF NOT EXISTS idx_coass_rotations_user
  ON coass_rotations (user_id, status);
