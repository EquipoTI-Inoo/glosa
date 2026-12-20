# Lexia

MVP de un practicante interno de IA para estudios jurídicos en Perú y LatAm.

La IA propone y el abogado decide. Cada respuesta relevante puede abrir la fuente citada. El corpus de este MVP es de demostración y no sustituye la consulta en las fuentes oficiales.

## Módulos

- **Chat y agente:** plan visible, aprobación de tareas largas, adjuntos y citas.
- **Redactor:** plantillas peruanas, variables, cláusulas opcionales y exportación `.docx`.
- **Revisor:** hallazgos por severidad, aplicar o descartar, diff visual.
- **Jurisprudencia:** búsqueda y filtros sobre el corpus de demostración.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). No se requieren llaves de API: el motor de demostración responde con datos de ejemplo.

## Proveedor LLM

Copie `.env.example` a `.env.local` y configure:

- `LLM_PROVIDER=auto|mock|openai|anthropic`
- `OPENAI_API_KEY` o `ANTHROPIC_API_KEY`

Si el proveedor remoto falla, la app vuelve al motor de demostración.

## Branding

Nombre, aviso y textos provisionales están en `src/lib/brand.ts`. La paleta clara y oscura está en `src/app/globals.css`.

## Scripts

- `npm run dev` — desarrollo
- `npm run build` — build de producción
- `npm run lint` — ESLint
- `npm test` — pruebas unitarias
