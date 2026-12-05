CREATE TABLE IF NOT EXISTS affiliate_products (
  id TEXT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  subtitle VARCHAR(180) NOT NULL DEFAULT '',
  category VARCHAR(32) NOT NULL DEFAULT 'alat',
  platform VARCHAR(20) NOT NULL DEFAULT 'shopee',
  price_label VARCHAR(40) NOT NULL DEFAULT '',
  badge VARCHAR(32) NOT NULL DEFAULT '',
  icon VARCHAR(12) NOT NULL DEFAULT '🩺',
  image_url TEXT NOT NULL DEFAULT '',
  affiliate_url TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  clicks INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_affiliate_products_active_order
  ON affiliate_products (active, sort_order, created_at DESC);
