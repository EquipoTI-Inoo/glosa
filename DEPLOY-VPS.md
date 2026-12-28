# Despliegue de Glosa en un VPS de pruebas

Guía breve para publicar LexIA en un VPS. El corpus jurídico sigue siendo de ejemplo. El acceso ya no usa cuentas demo: el administrador se crea con `npm run db:bootstrap`.

## Requisitos

- Ubuntu 22.04 o similar
- Node.js LTS (20 o 22) y npm
- Git
- Nginx, si el sitio se publicará en un dominio o subdominio

Compruebe las versiones:

```bash
node -v
npm -v
```

## Instalación

```bash
git clone https://github.com/EquipoTI-Inoo/glosa.git
cd glosa
npm ci
npm run build
```

## Variables de entorno

Las llaves no se guardan en el repositorio. Si el VPS debe usar un modelo remoto, créelas solo en el servidor, por ejemplo en `/etc/glosa.env` o en el archivo de entorno del proceso:

```bash
NODE_ENV=production
DATABASE_URL=postgres://usuario:clave@127.0.0.1:5432/lexia
DATABASE_SSL=           # true si su PostgreSQL exige TLS
AUTH_SECRET=            # openssl rand -hex 32  (mínimo 32 caracteres)
CRON_SECRET=            # openssl rand -hex 32
LLM_PROVIDER=auto
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-opus-5-6
ANTHROPIC_SONNET_MODEL=claude-sonnet-4-5
ANTHROPIC_HAIKU_MODEL=claude-haiku-4-5
# Déjelas vacías en producción:
LEXIA_DEMO_MODE=
LEXIA_ALLOW_MEMORY_MODE=
```

- **`DATABASE_URL` y `AUTH_SECRET` son obligatorias en producción.** Si faltan (o `AUTH_SECRET` tiene
  menos de 32 caracteres o es el valor de desarrollo), el servidor no arranca y lo indica en el log.
  `npm run build` no las necesita.
- `LEXIA_ALLOW_MEMORY_MODE=true` permite arrancar sin base de datos (los datos se pierden al reiniciar). No lo use en producción.
- `LEXIA_DEMO_MODE` no tiene efecto con `NODE_ENV=production`: el login nunca muestra cuentas demo.
- `LLM_PROVIDER` puede ser `auto`, `mock`, `openai` o `anthropic`.
- `OPENAI_API_KEY` y `ANTHROPIC_API_KEY` son opcionales. Si están vacías, LexIA usa el motor de demostración.
- No copie un `.env` real al repositorio ni lo deje en un directorio público.

## Base de datos y administrador inicial

```bash
npm run db:migrate
ADMIN_EMAIL=admin@estudio.pe ADMIN_PASSWORD='clave-larga-y-unica' FIRM_NAME='Nombre del Estudio' \
  ADMIN_NAME='Nombre del Admin' npm run db:bootstrap
```

- `db:bootstrap` crea el estudio, el administrador (mínimo 10 caracteres, hash scrypt) y los agentes por defecto.
  Si el correo ya existe no cambia nada. Quite `ADMIN_PASSWORD` del entorno después.
- No ejecute `npm run db:seed` en producción: crea cuentas demo con contraseña pública y solo corre con `SEED_DEMO=1`.
- El registro anónimo está cerrado: los demás usuarios los crea el administrador.
- Ronda diaria de agentes por cron: `curl -X POST -H "x-cron-secret: $CRON_SECRET" https://su-dominio/api/agents/daily-round`.
- El límite de intentos de login es en memoria (8 intentos por IP y correo cada 15 minutos): con varias instancias detrás de un balanceador cada una lleva su propio conteo.

## Arranque

El puerto por defecto de Next.js es 3000. Para fijarlo:

```bash
npm start -- --port 3000
```

Prueba rápida en el servidor:

```bash
curl -I http://127.0.0.1:3000/login
```

## Mantener el proceso con pm2

```bash
sudo npm install -g pm2
cd /opt/glosa
pm2 start npm --name glosa -- start -- --port 3000
pm2 save
pm2 startup
```

Si usa variables de entorno:

```bash
pm2 start npm --name glosa -- start -- --port 3000 --update-env
```

Cargue antes las variables en la sesión o en el ecosistema de pm2. No las escriba en el código.

## Mantener el proceso con systemd

Cree `/etc/systemd/system/glosa.service`:

```ini
[Unit]
Description=Glosa MVP
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/glosa
Environment=NODE_ENV=production
Environment=PORT=3000
EnvironmentFile=-/etc/glosa.env
ExecStart=/usr/bin/npm start -- --port 3000
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Luego:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now glosa
sudo systemctl status glosa
```

`/etc/glosa.env` debe ser legible solo por root y por el usuario del servicio.

## Proxy inverso con Nginx

Cree `/etc/nginx/sites-available/glosa`:

```nginx
server {
    listen 80;
    server_name pruebas.ejemplo.pe;
    client_max_body_size 16M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_read_timeout 90s;
        proxy_send_timeout 90s;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Active el sitio y recargue Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/glosa /etc/nginx/sites-enabled/glosa
sudo nginx -t
sudo systemctl reload nginx
```

Cuando el dominio de pruebas apunte al VPS, puede añadir HTTPS con Certbot. Deje la aplicación escuchando solo en `127.0.0.1` si el proxy está en el mismo servidor; en ese caso arranque con `npm start -- --hostname 127.0.0.1 --port 3000`.

## Actualizar

```bash
cd /opt/glosa
git pull
npm ci
npm run build
sudo systemctl restart glosa
```

Si usa pm2: `pm2 restart glosa`.
