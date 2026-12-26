-- CLINED Goes to Co-Ass — Rotation Suite Extension (Migration 066)
-- Adds:
-- 1. Buku Aplusan RS & Profil DPJP (aplus_guides, aplus_dpjp_profiles)
-- 2. Arsip Stase 9 Kategori + Filter DPJP + Warning Tag + Link Eksternal (extends referat_files)
-- 3. LAPJAG Kolaboratif + Template Status Klinis per Stase (lapjag_entries)
-- 4. Task & Milestone Tracker Minggu 1-4 + PR Penguji (stase_tasks)
-- 5. Matriks Jadwal Poli & Bangsal Senin-Sabtu + Kuota (poli_bangsal_roster)

-- Seed RSJI Klender & RSIJ Cempaka Putih & RSUD Koja into hospitals master
INSERT INTO hospitals (name, code, city) VALUES
  ('RS Jiwa Islam Klender', 'RSJI-KLENDER', 'Jakarta Timur'),
  ('RSI Jakarta Cempaka Putih', 'RSIJ-CP', 'Jakarta Pusat'),
  ('RSUD Koja', 'RSUD-KOJA', 'Jakarta Utara')
ON CONFLICT (code) DO NOTHING;

-- 1. EXTEND REFERAT_FILES -> ARSIP STASE 9 KATEGORI + DPJP + WARNING TAG
ALTER TABLE referat_files
  ADD COLUMN IF NOT EXISTS doc_category VARCHAR(40) NOT NULL DEFAULT 'referat',
  ADD COLUMN IF NOT EXISTS dpjp_name VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS period_label VARCHAR(60) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS warning_tag VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS kating_note TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS external_url TEXT NOT NULL DEFAULT '';

ALTER TABLE referat_files DROP CONSTRAINT IF EXISTS referat_files_file_size_mb_check;
ALTER TABLE referat_files ADD CONSTRAINT referat_files_file_size_mb_check
  CHECK (file_size_mb >= 0 AND file_size_mb <= 15.00);

CREATE INDEX IF NOT EXISTS idx_referat_cat_dpjp
  ON referat_files (hospital_id, department, doc_category)
  WHERE deleted_at IS NULL;

-- 2. BUKU APLUSAN RS (DAY-1, LOGISTIK, PJJ)
CREATE TABLE IF NOT EXISTS aplus_guides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id INT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  day1_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  logistics_notes TEXT NOT NULL DEFAULT '',
  pjj_notes TEXT NOT NULL DEFAULT '',
  updated_period VARCHAR(60) NOT NULL DEFAULT '',
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (hospital_id, department)
);

-- 3. PROFIL PEMBIMBING & PENGUJI (DPJP) PER RS X STASE
CREATE TABLE IF NOT EXISTS aplus_dpjp_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id INT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  doctor_name VARCHAR(140) NOT NULL,
  role_type VARCHAR(30) NOT NULL DEFAULT 'keduanya'
    CHECK (role_type IN ('pembimbing', 'penguji', 'keduanya', 'pjj')),
  poli_schedule TEXT NOT NULL DEFAULT '',
  poli_quota INT NOT NULL DEFAULT 2 CHECK (poli_quota >= 0 AND poli_quota <= 30),
  guidance_style TEXT NOT NULL DEFAULT '',
  required_tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  submission_format VARCHAR(120) NOT NULL DEFAULT '',
  exam_mechanism TEXT NOT NULL DEFAULT '',
  exam_location VARCHAR(140) NOT NULL DEFAULT '',
  tips TEXT NOT NULL DEFAULT '',
  last_verified_period VARCHAR(60) NOT NULL DEFAULT '',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aplus_dpjp_hosp_dept
  ON aplus_dpjp_profiles (hospital_id, department);

-- 4. LAPJAG KOLABORATIF + TEMPLATE STATUS KLINIS PER STASE
CREATE TABLE IF NOT EXISTS lapjag_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES stase_rooms(id) ON DELETE SET NULL,
  hospital_id INT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  university_tag VARCHAR(40) NOT NULL DEFAULT 'YARSI',
  period_label VARCHAR(60) NOT NULL DEFAULT '',
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  patient_code VARCHAR(80) NOT NULL,
  template_type VARCHAR(30) NOT NULL DEFAULT 'umum'
    CHECK (template_type IN ('umum', 'psikiatri', 'bedah', 'obgyn', 'anak')),
  subjective_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  objective_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  assessment_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  planning_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ppt_url TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_lapjag_hosp_dept_date
  ON lapjag_entries (hospital_id, department, entry_date DESC)
  WHERE deleted_at IS NULL;

-- 5. TASK & MILESTONE TRACKER STASE (MINGGU 1-4 + PR PENGUJI + CHECKLIST UJIAN)
CREATE TABLE IF NOT EXISTS stase_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id UUID REFERENCES stase_rooms(id) ON DELETE SET NULL,
  department VARCHAR(50) NOT NULL,
  task_type VARCHAR(40) NOT NULL DEFAULT 'referat',
  title VARCHAR(200) NOT NULL,
  dpjp_name VARCHAR(120) NOT NULL DEFAULT '',
  week_target SMALLINT NOT NULL DEFAULT 1 CHECK (week_target >= 1 AND week_target <= 12),
  status VARCHAR(30) NOT NULL DEFAULT 'belum'
    CHECK (status IN ('belum', 'ajukan_judul', 'acc', 'presentasi', 'revisi', 'selesai')),
  due_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stase_tasks_user_dept
  ON stase_tasks (user_id, department, week_target);

-- 6. MATRIKS JADWAL POLI & BANGSAL SENIN-SABTU + REGU MINGGU 1-4
CREATE TABLE IF NOT EXISTS poli_bangsal_roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES stase_rooms(id) ON DELETE CASCADE,
  week_number SMALLINT NOT NULL DEFAULT 0 CHECK (week_number >= 0 AND week_number <= 8),
  day_of_week SMALLINT NOT NULL CHECK (day_of_week >= 1 AND day_of_week <= 6),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  member_name VARCHAR(100) NOT NULL,
  university_tag VARCHAR(40) NOT NULL DEFAULT 'YARSI',
  assignment VARCHAR(20) NOT NULL DEFAULT 'P'
    CHECK (assignment IN ('P', 'B', 'IGD', 'PJJ', 'OFF')),
  poli_dpjp VARCHAR(120) NOT NULL DEFAULT '',
  notes VARCHAR(160) NOT NULL DEFAULT '',
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_poli_roster_room_week
  ON poli_bangsal_roster (room_id, week_number, day_of_week);
