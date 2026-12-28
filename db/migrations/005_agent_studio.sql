-- LexIA: estudio de agentes (constructor de 7 pasos portado de Nortia ERP).
-- Idempotente: se puede ejecutar más de una vez sobre una base ya migrada con 001–004.
--
-- look:        cara del agente {color, shape, eyes} (índices de la paleta de AgentAvatar.tsx).
-- tone:        cercano | formal | directo | didactico | '' (sin preferencia).
-- rules:       [{kind: 'must' | 'never', text}] — reglas «Siempre» y «Nunca».
-- prompt:      instrucciones escritas a mano (modo Avanzado). Vacío = modo Guiado.
-- owner_id:    si no es NULL, agente personal: solo lo ve y usa esa persona.
-- team_id:     reservado para agentes de equipo (LexIA aún no tiene equipos).
-- archived_at: agente archivado; no se lista ni se ejecuta, pero conserva su historial.

ALTER TABLE agents
  ADD COLUMN IF NOT EXISTS look JSONB,
  ADD COLUMN IF NOT EXISTS tone TEXT,
  ADD COLUMN IF NOT EXISTS rules JSONB,
  ADD COLUMN IF NOT EXISTS prompt TEXT,
  ADD COLUMN IF NOT EXISTS owner_id TEXT,
  ADD COLUMN IF NOT EXISTS team_id TEXT,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Valores por defecto para los agentes que se creen sin pasar por el estudio (seed, bootstrap).
ALTER TABLE agents ALTER COLUMN rules SET DEFAULT '[]'::jsonb;
ALTER TABLE agents ALTER COLUMN prompt SET DEFAULT '';

-- Compatibilidad con los 5 agentes existentes: cara fija por agente, trato formal,
-- sin reglas propias y modo Guiado. Solo se rellenan columnas que siguen en NULL.
UPDATE agents SET look = CASE slug
    WHEN 'vigilante-plazos' THEN '{"color": 0, "shape": 6, "eyes": 1}'::jsonb
    WHEN 'monitor-casos' THEN '{"color": 4, "shape": 1, "eyes": 0}'::jsonb
    WHEN 'analista-documental' THEN '{"color": 5, "shape": 5, "eyes": 3}'::jsonb
    WHEN 'secretario-minutas' THEN '{"color": 2, "shape": 2, "eyes": 2}'::jsonb
    WHEN 'coordinador-clientes' THEN '{"color": 3, "shape": 0, "eyes": 5}'::jsonb
  END
  WHERE look IS NULL
    AND slug IN ('vigilante-plazos', 'monitor-casos', 'analista-documental', 'secretario-minutas', 'coordinador-clientes');
UPDATE agents SET tone = 'formal' WHERE tone IS NULL;
UPDATE agents SET rules = '[]'::jsonb WHERE rules IS NULL;
UPDATE agents SET prompt = '' WHERE prompt IS NULL;

-- El Secretario de Minutas lee reuniones: en el estudio eso se ve como la consulta «list_meetings».
UPDATE agents SET allowed_tools = '["list_meetings"]'::jsonb || allowed_tools
  WHERE slug = 'secretario-minutas' AND NOT (allowed_tools ? 'list_meetings');

-- Conocimiento propio de cada agente: documentos subidos y políticas escritas a mano.
-- Se guarda el texto, no el archivo.
CREATE TABLE IF NOT EXISTS agent_sources (
  id TEXT PRIMARY KEY,
  firm_id TEXT NOT NULL,
  agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_sources_firm ON agent_sources(firm_id);
CREATE INDEX IF NOT EXISTS idx_agent_sources_agent ON agent_sources(agent_id, created_at);
CREATE INDEX IF NOT EXISTS idx_agents_firm_active ON agents(firm_id) WHERE archived_at IS NULL;
