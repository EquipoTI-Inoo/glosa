-- LexIA: perfil del usuario (cargo) y verificación en dos pasos (TOTP + códigos de recuperación).
-- Solo aditiva e idempotente: se puede ejecutar varias veces sin error y no borra datos.

-- Cargo visible en el perfil (no confundir con el rol de permisos).
ALTER TABLE users ADD COLUMN IF NOT EXISTS job_title TEXT;

-- TOTP: el secreto se guarda cifrado con AES-256-GCM (nunca en claro).
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled_at TIMESTAMPTZ;
-- Último paso de 30 s aceptado: impide reutilizar el mismo código dentro de su ventana.
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_last_step BIGINT;
-- Secreto pendiente mientras el usuario escanea el QR y confirma el primer código.
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_pending_secret_enc TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_pending_created_at TIMESTAMPTZ;

-- Códigos de recuperación de un solo uso (solo el HMAC del código).
CREATE TABLE IF NOT EXISTS user_recovery_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_recovery_codes_user_hash ON user_recovery_codes (user_id, code_hash);

-- Desafíos del segundo paso del login: tras validar la contraseña se emite uno de corta duración.
CREATE TABLE IF NOT EXISTS login_challenges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_login_challenges_user ON login_challenges (user_id);
CREATE INDEX IF NOT EXISTS idx_login_challenges_expires ON login_challenges (expires_at);
