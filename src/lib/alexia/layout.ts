/** Dónde vive el chat de Alexia. «Pantalla completa» no es un diseño guardado: es la ruta /chat. */
export type AlexiaLayout = "izquierda" | "derecha" | "flotante";

export const ALEXIA_LAYOUT_KEY = "lexia.alexia.layout";
export const DEFAULT_ALEXIA_LAYOUT: AlexiaLayout = "izquierda";

export function parseAlexiaLayout(raw: string | null | undefined): AlexiaLayout {
  return raw === "izquierda" || raw === "derecha" || raw === "flotante" ? raw : DEFAULT_ALEXIA_LAYOUT;
}

/** Pantalla a la que se vuelve al salir de pantalla completa. */
export function returnPath(raw: string | null | undefined) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/chat") ? raw : "/inicio";
}
