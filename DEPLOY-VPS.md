# Despliegue de Glosa en un VPS de pruebas

Guía breve para publicar el MVP en un servidor de pruebas. No use este procedimiento como despliegue de producción: el acceso actual es de demostración y el corpus jurídico es de ejemplo.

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
LLM_PROVIDER=auto
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
```

- `LLM_PROVIDER` puede ser `auto`, `mock`, `openai` o `anthropic`.
- `OPENAI_API_KEY` y `ANTHROPIC_API_KEY` son opcionales. Si están vacías, Glosa usa el motor de demostración.
- No copie un `.env` real al repositorio ni lo deje en un directorio público.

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

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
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
