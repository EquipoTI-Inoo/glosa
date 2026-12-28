-- LexIA: solicitudes de demostración de la web pública (POST /api/demo).
-- Idempotente: se puede ejecutar varias veces sin error ni duplicados.

CREATE TABLE IF NOT EXISTS demo_requests (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  firm TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  team_size TEXT,
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'web',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE demo_requests ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE demo_requests ADD COLUMN IF NOT EXISTS team_size TEXT;
ALTER TABLE demo_requests ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'web';

CREATE INDEX IF NOT EXISTS demo_requests_created_at_idx ON demo_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS demo_requests_email_idx ON demo_requests (lower(email));
CREATE INDEX IF NOT EXISTS demo_requests_source_idx ON demo_requests (source);
