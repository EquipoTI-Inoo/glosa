# Extensión de Chrome para LexIA

Esta carpeta se carga descomprimida en Google Chrome. No requiere compilación.

## Cargar la extensión

1. Abra `chrome://extensions`.
2. Active **Modo de desarrollador**.
3. Pulse **Cargar descomprimida**.
4. Elija la carpeta `chrome-extension` de este repositorio.
5. Fije la extensión y pulse el ícono para abrir el panel lateral de Alexia.

## Conectar con LexIA

1. En LexIA, abra **Notas y reuniones**.
2. Pulse **Conectar extensión de Chrome** y genere un token personal.
3. Copie el token.
4. En el panel lateral indique la URL de LexIA:
   - Producción: `https://glosa.inoo.pe`
   - Desarrollo: `http://localhost:3000`
5. Pegue el token y pulse **Guardar configuración**.

Los tokens se listan y se revocan en **Notas y reuniones → Conectar extensión de Chrome → Mis tokens**.
Use siempre una URL `https://` (solo `http://localhost` en desarrollo).

## Permisos

- `activeTab` + `scripting`: el recorte de página se inyecta solo cuando usted pulsa **Guardar en caso** o incluye la pestaña en el chat.
- Hosts: la app LexIA, `meet.google.com`, `zoom.us` y subdominios, y portales jurídicos (`*.pj.gob.pe`, `*.indecopi.gob.pe`, `spij.minjus.gob.pe`, `*.elperuano.pe`).
- Si despliega LexIA en otro dominio, agréguelo a `host_permissions` en `manifest.json`.
- Las llamadas desde Meet/Zoom las hace el service worker (`background.js`), no la página, para evitar bloqueos de CORS.

## Uso

- Elija el caso activo. El selector muestra **Tag · Cliente** y la parte representada.
- Escriba a Alexia. Puede incluir el texto y la URL de la pestaña actual.
- **Guardar en caso** recorta la página abierta (útil en el Poder Judicial, INDECOPI, SPIJ o El Peruano) y la guarda en el expediente.
- En Google Meet o Zoom Web aparece un widget que muestra el **caso destino (Tag · Cliente)** y permite **Iniciar captura**, **Pausar** y **Enviar a LexIA**. La transcripción se guarda como reunión y se analiza para proponer la minuta.

La extensión no envía correos ni saca documentos del estudio. Toda minuta queda en borrador para revisión del abogado.
