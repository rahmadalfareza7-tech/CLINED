-- CLINED goes to CoAss — Spesifikasi Teknis v12 FINAL (Add-On Migration 065)
-- Zero auto-delete for clinical/study/hands-on data; Multi-RS RBAC Single Source of Truth;
-- Private Referat Storage; Atomic JagaSync 1-way & 2-way Swap; Offline Idempotency + LWW + Trash 30d.

-- 1. EXTEND EXISTING USERS TABLE
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS mode_preference VARCHAR(20) NOT NULL DEFAULT 'preklinik',
  ADD COLUMN IF NOT EXISTS npm VARCHAR(30),
  ADD COLUMN IF NOT EXISTS angkatan VARCHAR(10),
  ADD COLUMN IF NOT EXISTS is_coass_verified BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_mode_preference_check;
ALTER TABLE users ADD CONSTRAINT users_mode_preference_check
  CHECK (mode_preference IN ('preklinik', 'coass'));

-- 2. KODE VERIFIKASI ANGKATAN (Tanpa Email Kampus)
CREATE TABLE IF NOT EXISTS cohort_codes (
  code VARCHAR(32) PRIMARY KEY,
  angkatan VARCHAR(10) NOT NULL,
  max_uses INT NOT NULL DEFAULT 200 CHECK (max_uses > 0),
  used_count INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cohort_code_redemptions (
  code VARCHAR(32) NOT NULL REFERENCES cohort_codes(code) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (code, user_id)
);

-- 3. MASTER RUMAH SAKIT JEJARING (1 Universitas, Banyak RS)
CREATE TABLE IF NOT EXISTS hospitals (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(30) UNIQUE NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT ''
);

INSERT INTO hospitals (name, code, city) VALUES
  ('RS Pendidikan Utama (RSUP)', 'RSUP-UTAMA', 'Jakarta'),
  ('RSUD Pasar Rebo', 'RSUD-PASARREBO', 'Jakarta Timur'),
  ('RSUD Bekasi', 'RSUD-BEKASI', 'Bekasi'),
  ('RSUD Serang', 'RSUD-SERANG', 'Serang'),
  ('RS Bhayangkara Tk. I Raden Said Sukanto', 'RS-POLRI', 'Jakarta Timur'),
  ('RSJ Dr. Soeharto Heerdjan', 'RSJ-GROGOL', 'Jakarta Barat'),
  ('RSUD Karawang', 'RSUD-KARAWANG', 'Karawang'),
  ('RS Jejaring Lainnya', 'RS-JEJARING', 'Indonesia')
ON CONFLICT (code) DO NOTHING;

INSERT INTO cohort_codes (code, angkatan, max_uses, is_active) VALUES
  ('COASS2023', '2023', 300, TRUE),
  ('COASS2024', '2024', 300, TRUE),
  ('COASS2025', '2025', 300, TRUE),
  ('COASS2026', '2026', 300, TRUE)
ON CONFLICT (code) DO NOTHING;

-- 4. ROOM DINAMIS [STASE + RS JEJARING + PERIODE]
CREATE TABLE IF NOT EXISTS stase_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department VARCHAR(50) NOT NULL,
  hospital_id INT NOT NULL REFERENCES hospitals(id),
  period_label VARCHAR(50) NOT NULL,
  invite_code VARCHAR(16) UNIQUE NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. KEANGGOTAAN ROOM & RBAC (SINGLE SOURCE OF TRUTH)
CREATE TABLE IF NOT EXISTS room_members (
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('chief', 'co_chief', 'member')),
  is_vouched BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_room_single_chief
  ON room_members (room_id)
  WHERE role = 'chief';

-- 6. ARSIP REFERAT (LOCAL PRIVATE PATH) & GROUP ACCESS REQUEST
CREATE TABLE IF NOT EXISTS referat_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  hospital_id INT NOT NULL REFERENCES hospitals(id),
  title VARCHAR(255) NOT NULL,
  storage_path TEXT NOT NULL,
  file_size_mb NUMERIC(4,2) NOT NULL CHECK (file_size_mb > 0 AND file_size_mb <= 15.00),
  author_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
  uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS referat_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referat_id UUID NOT NULL REFERENCES referat_files(id) ON DELETE CASCADE,
  requester_room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (referat_id, requester_room_id)
);

-- 6b. APPRAISEKIT WORKSPACE & BANK PERTANYAAN PENGUJI (MOD-07)
CREATE TABLE IF NOT EXISTS appraise_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_mutation_id UUID UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id UUID REFERENCES stase_rooms(id) ON DELETE SET NULL,
  hospital_id INT REFERENCES hospitals(id),
  department VARCHAR(50) NOT NULL DEFAULT '',
  title VARCHAR(200) NOT NULL,
  study_design VARCHAR(60) NOT NULL DEFAULT 'RCT',
  pico_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  via_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS examiner_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id INT NOT NULL REFERENCES hospitals(id),
  department VARCHAR(50) NOT NULL,
  study_design VARCHAR(60) NOT NULL DEFAULT 'Umum',
  question_text TEXT NOT NULL,
  suggested_answer TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 7. SKDI LOGBOOK & HANDS-ON HISTORY TRACKER (ZERO AUTO-DELETE + IDEMPOTENCY + LWW)
CREATE TABLE IF NOT EXISTS skdi_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_mutation_id UUID UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  hospital_id INT REFERENCES hospitals(id),
  unit_location VARCHAR(40),
  skdi_code VARCHAR(30) NOT NULL,
  entry_type VARCHAR(15) NOT NULL CHECK (entry_type IN ('case', 'skill')),
  participation_level VARCHAR(20) NOT NULL DEFAULT 'observe' CHECK (participation_level IN ('observe', 'assist', 'hands_on')),
  technical_notes TEXT,
  reflection TEXT,
  supervisor_initial VARCHAR(20),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 7b. RADAR OPER PELUANG KASUS / TINDAKAN LANGKA PER RS (MOD-08 MODE KELOMPOK)
CREATE TABLE IF NOT EXISTS case_radar_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  hospital_id INT NOT NULL REFERENCES hospitals(id),
  department VARCHAR(50) NOT NULL,
  unit_location VARCHAR(40) NOT NULL DEFAULT 'IGD',
  skdi_code VARCHAR(30) NOT NULL DEFAULT '',
  case_label VARCHAR(140) NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'closed')),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  claimed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7c. HANDOVER NOTES (MOD-06 — LIFECYCLE ACTIVE -> RESOLVED -> ARCHIVED, NO AUTO-DELETE)
CREATE TABLE IF NOT EXISTS handover_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_mutation_id UUID UNIQUE,
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  bed_label VARCHAR(40) NOT NULL,
  summary_text TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'archived')),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 7d. SHARED PROTAP RS (MOD-09) + ANTI-DUPLICATE VOTE TABLE
CREATE TABLE IF NOT EXISTS shared_protap_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id INT NOT NULL REFERENCES hospitals(id),
  department VARCHAR(50) NOT NULL,
  topic_slug VARCHAR(120) NOT NULL,
  content TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  updated_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pinned', 'archived')),
  valid_votes INT NOT NULL DEFAULT 0,
  outdated_flags INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS protap_votes (
  protap_id UUID NOT NULL REFERENCES shared_protap_notes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote VARCHAR(16) NOT NULL CHECK (vote IN ('valid', 'outdated')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (protap_id, user_id)
);

-- 8. JAGASYNC (SUPPORT OPER 1-ARAH & TUKAR 2-ARAH)
CREATE TABLE IF NOT EXISTS jaga_holidays (
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  holiday_date DATE NOT NULL,
  label VARCHAR(100) NOT NULL DEFAULT '',
  PRIMARY KEY (room_id, holiday_date)
);

CREATE TABLE IF NOT EXISTS jaga_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  post_name VARCHAR(50) NOT NULL DEFAULT 'Jaga Malam',
  assigned_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS jaga_swap_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES jaga_schedules(id) ON DELETE CASCADE,
  target_schedule_id UUID REFERENCES jaga_schedules(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_handover_room_status ON handover_notes (room_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_referat_dept_hosp ON referat_files (department, hospital_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_skdi_user_dept ON skdi_logs (user_id, department) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_skdi_user_code_time ON skdi_logs (user_id, skdi_code, logged_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_jaga_room_date ON jaga_schedules (room_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_protap_hosp_dept ON shared_protap_notes (hospital_id, department, status);
CREATE INDEX IF NOT EXISTS idx_radar_hosp_status ON case_radar_posts (hospital_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_appraise_user ON appraise_notes (user_id, updated_at DESC) WHERE deleted_at IS NULL;
