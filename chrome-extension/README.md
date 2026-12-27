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

## Uso

- Elija el caso activo. El selector muestra **Tag · Cliente** y la parte representada.
- Escriba a Alexia. Puede incluir el texto y la URL de la pestaña actual.
- **Guardar en caso** recorta la página abierta (útil en el Poder Judicial, INDECOPI, SPIJ o El Peruano) y la guarda en el expediente.
- En Google Meet o Zoom Web aparece un widget para **Iniciar captura**, **Pausar** y **Enviar a LexIA**. La transcripción se guarda como reunión y se analiza para proponer la minuta.

La extensión no envía correos ni saca documentos del estudio. Toda minuta queda en borrador para revisión del abogado.
