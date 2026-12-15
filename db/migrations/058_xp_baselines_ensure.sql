-- Ensure xp_baselines table exists for fresh installations (already exists on production DB).
CREATE TABLE IF NOT EXISTS xp_baselines (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  base_xp     BIGINT NOT NULL DEFAULT 0,
  baseline_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
