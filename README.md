# LexIA

Plataforma de IA para estudios jurídicos en Perú y LatAm.

Alexia propone y el abogado decide. Cada afirmación jurídica relevante puede abrir la fuente citada. El corpus de este MVP es de demostración y no sustituye la consulta en las fuentes oficiales.

## Acceso de demostración

Abra `/login`. En el fallback sin `DATABASE_URL` las cuentas iniciales son:

- Elena Vargas · Socio · `elena.vargas@estudio.pe`
- Mateo Ríos · Abogado · `mateo.rios@estudio.pe`
- Lucía Paredes · Practicante · `lucia.paredes@estudio.pe`

Contraseña inicial: `LexiaDemo2026!`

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

- `DATABASE_URL` (opcional; sin ella hay fallback en memoria)
- `AUTH_SECRET`
- `STORAGE_DIR` (por defecto `./storage/uploads`)
- `LLM_PROVIDER=auto|mock|openai|anthropic`
- `ANTHROPIC_API_KEY` (proveedor principal) u `OPENAI_API_KEY`

Si el proveedor remoto falla, la app vuelve al motor de demostración.

## Base de datos

```bash
npm run db:migrate
npm run db:seed
```

## Branding

Nombre y avisos en `src/lib/brand.ts`. Tokens en `src/app/globals.css`. Logos en `public/brand/`.

## Scripts

- `npm run dev` — desarrollo
- `npm run build` — build de producción
- `npm run lint` — ESLint
- `npm test` — pruebas
