-- LexIA: aislamiento por estudio y por dueño (auditoría C5, M3, M4, M6).
-- Idempotente: se puede ejecutar sobre una base ya migrada con 001–003.

-- Hilos de chat: estudio dueño. Se rellena desde el usuario y, si no hay, desde el caso.
ALTER TABLE chat_threads ADD COLUMN IF NOT EXISTS firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE;

UPDATE chat_threads t SET firm_id = u.firm_id
  FROM users u
  WHERE t.firm_id IS NULL AND t.user_id = u.id;

UPDATE chat_threads t SET firm_id = c.firm_id
  FROM cases c
  WHERE t.firm_id IS NULL AND t.case_id = c.id;

-- Política para registros antiguos: los hilos sin user_id solo los ven admin y socio
-- de su estudio; los hilos sin firm_id (sin usuario ni caso) quedan inaccesibles.
CREATE INDEX IF NOT EXISTS idx_chat_threads_firm_user ON chat_threads(firm_id, user_id, updated_at DESC);

-- Revisor: cada revisión tiene su propio id y queda ligada al estudio.
ALTER TABLE review_findings ADD COLUMN IF NOT EXISTS firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE;
ALTER TABLE review_findings ADD COLUMN IF NOT EXISTS review_id TEXT;
ALTER TABLE review_findings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE review_findings f SET firm_id = c.firm_id
  FROM cases c
  WHERE f.firm_id IS NULL AND f.case_id = c.id;

UPDATE review_findings SET review_id = 'legado-' || id WHERE review_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_review_findings_review ON review_findings(firm_id, review_id);

-- Propuestas: nuevo estado "failed" cuando la acción aprobada no pudo aplicarse.
ALTER TABLE agent_proposals DROP CONSTRAINT IF EXISTS agent_proposals_status_check;
ALTER TABLE agent_proposals ADD CONSTRAINT agent_proposals_status_check
  CHECK (status IN ('pending', 'approved', 'rejected', 'executed', 'failed'));

CREATE INDEX IF NOT EXISTS idx_agent_proposals_firm ON agent_proposals(firm_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_runs_firm ON agent_runs(firm_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_meetings_firm_owner ON meetings(firm_id, created_by, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_case_deadlines_case ON case_deadlines(case_id, due_date);
CREATE INDEX IF NOT EXISTS idx_case_notes_case ON case_notes(case_id, created_at DESC);
