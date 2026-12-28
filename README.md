# LexIA

Plataforma de IA para estudios jurídicos en Perú y LatAm.

Alexia propone y el abogado decide. Cada afirmación jurídica relevante puede abrir la fuente citada. El corpus de este MVP es de demostración y no sustituye la consulta en las fuentes oficiales.

## Acceso

**Producción:** no existen cuentas de demostración. El estudio y su administrador se crean con
`npm run db:bootstrap` (ver «Base de datos»). Solo un administrador puede crear más usuarios
(`POST /api/auth/register`); cada usuario cambia su contraseña desde el menú de usuario
(«Cambiar contraseña»).

**Desarrollo local:** sin `DATABASE_URL` se usa un almacén en memoria con cuentas de ejemplo
(socio, abogado y practicante de «Vargas & Asociados»). Para que el login las muestre y rellene,
defina `LEXIA_DEMO_MODE=true` en `.env.local`. Esto nunca ocurre con `NODE_ENV=production`.

## Módulos

- **Inicio:** resumen de casos, plazos y contradicciones.
- **Clientes:** razón social o nombre, RUC/DNI y casos vinculados.
- **Casos:** carpetas identificadas por tag, cliente y parte representada.
- **Chat y agente:** plan visible, aprobación de tareas largas, adjuntos y citas.
- **Notas y reuniones:** minuta, acuerdos, riesgos, preguntas y correo de seguimiento.
- **Radar de plazos:** vencimientos procesales y contractuales, con cuenta regresiva.
- **Redactor:** plantillas peruanas y editor de documento.
- **Revisor:** hallazgos y redline.
- **Cronología:** línea de tiempo y contradicciones fácticas.
- **Jurisprudencia:** búsqueda sobre el corpus de demostración.

Due diligence, playbook y horas facturables quedan en el código, desactivados en `src/lib/features.ts`.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). No se requieren llaves de API: el motor de demostración responde con datos de ejemplo.

## Proveedor LLM

Copie `.env.example` a `.env.local` y configure:

- `DATABASE_URL` (opcional en desarrollo; **obligatoria en producción** salvo `LEXIA_ALLOW_MEMORY_MODE=true`)
- `AUTH_SECRET` (en producción, al menos 32 caracteres; el servidor no arranca sin él)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `FIRM_NAME` (y opcional `ADMIN_NAME`) para `db:bootstrap`
- `LEXIA_DEMO_MODE`, `LEXIA_ALLOW_MEMORY_MODE` (déjelas vacías en producción)
- `CRON_SECRET` (ronda diaria de agentes)
- `STORAGE_DIR` (por defecto `./storage/uploads`)
- `LLM_PROVIDER=auto|mock|openai|anthropic`
- `ANTHROPIC_API_KEY` (proveedor principal) u `OPENAI_API_KEY`

Si el proveedor remoto falla, la app vuelve al motor de demostración.

## Base de datos

```bash
npm run db:migrate
ADMIN_EMAIL=admin@estudio.pe ADMIN_PASSWORD='una-clave-larga' FIRM_NAME='Mi Estudio' npm run db:bootstrap
```

`db:bootstrap` crea el estudio, su administrador (contraseña con scrypt, mínimo 10 caracteres) y los
agentes por defecto. Es idempotente: si el correo ya existe no modifica nada.

Solo para demos: `SEED_DEMO=1 npm run db:seed` carga el estudio de ejemplo con cuentas de contraseña
pública. Sin `SEED_DEMO=1` (o `LEXIA_DEMO_MODE=true`) el seed se niega a correr.

### Aislamiento de datos

Todas las consultas se filtran por el estudio de la sesión (`firmId`). Un recurso de otro estudio
responde 404. Los hilos de chat y las reuniones solo los ve su dueño, o un admin/socio del mismo
estudio. Política para registros antiguos (migración `004_firm_isolation.sql`): los hilos y
reuniones sin dueño (`user_id`/`created_by` nulo) solo los ven admin y socio de su estudio; los
hilos sin estudio identificable quedan inaccesibles.

## Branding

Nombre y avisos en `src/lib/brand.ts`. Tokens en `src/app/globals.css`. Logos en `public/brand/`.

## Scripts

- `npm run dev` — desarrollo
- `npm run build` — build de producción
- `npm run lint` — ESLint
- `npm test` — pruebas
