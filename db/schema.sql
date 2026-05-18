-- IT Assets Dashboard — PostgreSQL Schema for Neon
-- Run this once in your Neon SQL Editor after creating the project

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Stores
CREATE TABLE IF NOT EXISTS stores (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  code        TEXT NOT NULL UNIQUE,
  location    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Users
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','manager','oe')),
  store_id      UUID REFERENCES stores(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Asset Categories
CREATE TABLE IF NOT EXISTS asset_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  icon        TEXT NOT NULL DEFAULT 'package',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Assets
CREATE TABLE IF NOT EXISTS assets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  serial_number TEXT NOT NULL UNIQUE,
  name          TEXT,
  category_id   UUID NOT NULL REFERENCES asset_categories(id),
  store_id      UUID NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  status        TEXT NOT NULL DEFAULT 'working'
                  CHECK (status IN ('working','damaged','under_repair','retired')),
  added_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  notes         TEXT,
  purchase_date DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER assets_updated_at
  BEFORE UPDATE ON assets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Audits
CREATE TABLE IF NOT EXISTS audits (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id      UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  conducted_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  week_start    DATE NOT NULL,
  week_end      DATE NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','in_progress','completed')),
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at  TIMESTAMPTZ
);

-- Audit Items
CREATE TABLE IF NOT EXISTS audit_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id    UUID NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
  asset_id    UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  condition   TEXT NOT NULL CHECK (condition IN ('working','damaged','missing','under_repair')),
  notes       TEXT,
  checked_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  checked_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (audit_id, asset_id)
);
