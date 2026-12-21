# Glosa

Plataforma de IA para estudios jurídicos en Perú y LatAm.

Glosa propone y el abogado decide. Cada afirmación jurídica relevante puede abrir la fuente citada. El corpus de este MVP es de demostración y no sustituye la consulta en las fuentes oficiales.

## Acceso de demostración

Abra `/login`. Puede entrar con cualquier contraseña, con Microsoft 365 o Google Workspace en modo demo, o con uno de estos perfiles:

- Elena Vargas · Socia Senior
- Mateo Ríos · Asociado Corporativo
- Lucía Paredes · Litigante

## Módulos

- **Inicio:** resumen de plazos, horas y contradicciones.
- **Chat y agente:** plan visible, aprobación de tareas largas, adjuntos y citas.
- **Notas y reuniones:** minuta, acuerdos, riesgos, preguntas y correo de seguimiento.
- **Radar de plazos:** vencimientos procesales y contractuales, con cuenta regresiva.
- **Horas facturables:** registro por expediente, abogado y glosa.
- **Redactor:** plantillas peruanas y exportación `.docx`.
- **Revisor:** hallazgos, redline y contraste con el playbook.
- **Due diligence:** matriz comparativa de contratos.
- **Playbook:** posiciones estándar, de repliegue y líneas rojas.
- **Cronología:** línea de tiempo y contradicciones fácticas.
- **Jurisprudencia:** búsqueda sobre el corpus de demostración.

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

Nombre y avisos en `src/lib/brand.ts`. Tokens en `src/app/globals.css`. Logos en `public/brand/`.

## Scripts

- `npm run dev` — desarrollo
- `npm run build` — build de producción
- `npm run lint` — ESLint
- `npm test` — pruebas
