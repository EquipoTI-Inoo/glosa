-- LexIA: endurecimiento de QA (usuarios activos, índice lower(email), expiración de tokens, citas en revisor y FKs de agentes).
-- Idempotente: se puede ejecutar varias veces sin error.

ALTER TABLE users ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

-- Si hay correos que solo difieren en mayúsculas, se detiene con un mensaje claro: decidir cuál conservar es del estudio.
DO $$
DECLARE duplicados TEXT;
BEGIN
  SELECT string_agg(correo, ', ') INTO duplicados
    FROM (SELECT lower(email) AS correo FROM users GROUP BY lower(email) HAVING count(*) > 1) d;
  IF duplicados IS NOT NULL THEN
    RAISE EXCEPTION 'Hay usuarios con el mismo correo (distintas mayúsculas): %. Corrija los duplicados y vuelva a ejecutar la migración.', duplicados;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (lower(email));

ALTER TABLE extension_tokens ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

ALTER TABLE review_findings ADD COLUMN IF NOT EXISTS citation_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE review_findings ADD COLUMN IF NOT EXISTS action TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agents_owner_id_fkey') THEN
    UPDATE agents a
      SET owner_id = NULL
      WHERE owner_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = a.owner_id);
    ALTER TABLE agents
      ADD CONSTRAINT agents_owner_id_fkey
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agent_sources_firm_id_fkey') THEN
    ALTER TABLE agent_sources
      ADD CONSTRAINT agent_sources_firm_id_fkey
      FOREIGN KEY (firm_id) REFERENCES firms(id) ON DELETE CASCADE;
  END IF;
END $$;
