-- CLINED Goes to Co-Ass · Dynamic Access Mode (Admin Control) + Stase Component Grades & Exam Countdown (v407)
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_settings (key, value)
VALUES ('coass_access_mode', 'admin')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE coass_rotations
  ADD COLUMN IF NOT EXISTS component_grades JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS exam_title VARCHAR(100),
  ADD COLUMN IF NOT EXISTS target_grade VARCHAR(4) DEFAULT 'A';
