-- CLINED: Perpustakaan Textbook Berbayar + Integrasi Midtrans + Akses Manual Admin
CREATE TABLE IF NOT EXISTS textbooks (
  id TEXT PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  author VARCHAR(120) NOT NULL DEFAULT '',
  edition VARCHAR(40) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL DEFAULT 'kedokteran_dasar',
  description VARCHAR(500) NOT NULL DEFAULT '',
  price_idr INT NOT NULL DEFAULT 0 CHECK (price_idr >= 0),
  page_count INT NOT NULL DEFAULT 0 CHECK (page_count >= 0),
  pdf_storage_key TEXT NOT NULL DEFAULT '',
  pdf_size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (pdf_size_bytes >= 0),
  cover_storage_key TEXT NOT NULL DEFAULT '',
  cover_mime VARCHAR(40) NOT NULL DEFAULT '',
  badge VARCHAR(32) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  views INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_textbooks_active_order
  ON textbooks (active, sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS textbook_plans (
  id TEXT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  subtitle VARCHAR(180) NOT NULL DEFAULT '',
  duration_days INT NOT NULL DEFAULT 30 CHECK (duration_days >= 0),
  price_idr INT NOT NULL DEFAULT 39000 CHECK (price_idr > 0),
  badge VARCHAR(32) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO textbook_plans (id, name, subtitle, duration_days, price_idr, badge, sort_order, active)
VALUES
  ('plan_1m', 'Akses 1 Bulan', 'Baca seluruh koleksi textbook kedokteran di web selama 30 hari', 30, 39000, '', 1, true),
  ('plan_6m', 'Akses 1 Semester', 'Hemat untuk 1 semester penuh (180 hari) · Semua textbook terbuka', 180, 149000, 'Paling Hemat', 2, true),
  ('plan_life', 'Akses Seumur Hidup', 'Bayar sekali, akses seluruh textbook sekarang & koleksi baru selamanya', 0, 299000, 'Best Value', 3, true)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS textbook_orders (
  order_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type VARCHAR(16) NOT NULL CHECK (item_type IN ('plan', 'book')),
  plan_id TEXT REFERENCES textbook_plans(id) ON DELETE SET NULL,
  textbook_id TEXT REFERENCES textbooks(id) ON DELETE SET NULL,
  item_title VARCHAR(140) NOT NULL,
  duration_days INT NOT NULL DEFAULT 0,
  gross_amount INT NOT NULL CHECK (gross_amount > 0),
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed', 'cancelled', 'refunded')),
  payment_type VARCHAR(40) NOT NULL DEFAULT '',
  midtrans_token TEXT NOT NULL DEFAULT '',
  midtrans_redirect_url TEXT NOT NULL DEFAULT '',
  midtrans_transaction_id TEXT NOT NULL DEFAULT '',
  raw_notification JSONB,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_textbook_orders_user
  ON textbook_orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_textbook_orders_status
  ON textbook_orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS textbook_entitlements (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope VARCHAR(16) NOT NULL CHECK (scope IN ('all', 'book')),
  textbook_id TEXT REFERENCES textbooks(id) ON DELETE CASCADE,
  source VARCHAR(24) NOT NULL DEFAULT 'midtrans' CHECK (source IN ('midtrans', 'admin_grant')),
  order_id TEXT REFERENCES textbook_orders(order_id) ON DELETE SET NULL,
  note VARCHAR(180) NOT NULL DEFAULT '',
  granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_textbook_entitlements_user_active
  ON textbook_entitlements (user_id, revoked_at, expires_at);

CREATE INDEX IF NOT EXISTS idx_textbook_entitlements_order
  ON textbook_entitlements (order_id);
