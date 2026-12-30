-- LexIA: recorridos guiados de Alexia vistos por cada usuario (bienvenida y consejos por módulo).
-- Solo aditiva e idempotente: se puede ejecutar varias veces sin error y no borra datos.
-- Formato: {"welcome":"completed"|"skipped","modules":{"revisor":"completed", ...}}

ALTER TABLE users ADD COLUMN IF NOT EXISTS tour_state JSONB NOT NULL DEFAULT '{}'::jsonb;
