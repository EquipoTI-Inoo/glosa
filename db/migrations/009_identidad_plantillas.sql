-- LexIA: identidad del estudio (logo y datos de membrete), logo por cliente y
-- biblioteca de plantillas / hojas membretadas.
-- Solo aditiva e idempotente: se puede ejecutar varias veces sin error y no borra datos.

-- Archivos de identidad (logos y plantillas). El archivo vive en STORAGE_DIR;
-- aquí solo el nombre interno, el formato real detectado y el tamaño.
CREATE TABLE IF NOT EXISTS brand_assets (
  id TEXT PRIMARY KEY,
  firm_id TEXT NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('logo_estudio', 'logo_cliente', 'plantilla')),
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('png', 'jpeg', 'svg', 'docx', 'pdf')),
  mime TEXT NOT NULL,
  size INTEGER NOT NULL CHECK (size >= 0),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_brand_assets_firm ON brand_assets (firm_id);

-- Datos de membrete del estudio (uno por estudio).
CREATE TABLE IF NOT EXISTS firm_identity (
  firm_id TEXT PRIMARY KEY REFERENCES firms(id) ON DELETE CASCADE,
  legal_name TEXT NOT NULL DEFAULT '',
  ruc TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  logo_asset_id TEXT REFERENCES brand_assets(id) ON DELETE SET NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Logo del cliente (sin logo = iniciales en la interfaz).
ALTER TABLE clients ADD COLUMN IF NOT EXISTS logo_asset_id TEXT REFERENCES brand_assets(id) ON DELETE SET NULL;

-- Plantillas y hojas membretadas (.docx, o PDF como referencia visual).
CREATE TABLE IF NOT EXISTS doc_templates (
  id TEXT PRIMARY KEY,
  firm_id TEXT NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('membrete', 'oficio', 'escrito', 'contrato', 'carta', 'otro')),
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  asset_id TEXT NOT NULL REFERENCES brand_assets(id),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_doc_templates_firm ON doc_templates (firm_id, kind);
CREATE INDEX IF NOT EXISTS idx_doc_templates_client ON doc_templates (client_id);
-- Una sola predeterminada por estudio, tipo y cliente (o sin cliente).
CREATE UNIQUE INDEX IF NOT EXISTS idx_doc_templates_default
  ON doc_templates (firm_id, kind, COALESCE(client_id, ''))
  WHERE is_default;
