import { fold } from "@/lib/search/jurisprudence";
import type { JurisprudenceRecord } from "@/lib/types";

/**
 * Recuperación por relevancia para el chat.
 *
 * El buscador de /jurisprudencia exige que TODAS las palabras aparezcan (AND) y es correcto
 * para búsquedas del abogado. Para una pregunta en lenguaje natural ("¿Qué dice la
 * jurisprudencia sobre la penalidad excesiva en arrendamientos?") ese criterio casi
 * nunca encuentra nada y el chat respondía con 0 fuentes. Aquí se normalizan tildes,
 * se quitan stopwords en español, se comparan raíces y se ordena por puntaje.
 */

export const SPANISH_STOPWORDS = new Set(
  `a al algo algun alguna algunas alguno algunos ante antes aqui asi aun cada como con contra cual cuales cuando
  cuanto de del desde donde dos e el ella ellas ello ellos en entre era eres es esa esas ese eso esos esta estas este
  esto estos estoy fue fueron ha haber habia han has hasta hay la las le les lo los mas me mi mis mucho muy nada ni no
  nos nosotros o os otra otras otro otros para pero poco por porque que quien quienes se sea segun ser si sin sobre
  solo son su sus tal tambien tan tanto te tener tiene tienen toda todas todo todos tu tus un una unas uno unos usted
  ustedes y ya yo puede pueden puedo podria debo debe deben hacer hago haz dame dime dar decir dice dicen explica
  explicame explicar quiero quisiera necesito necesita ayuda ayudame favor hola gracias cual cuales caso casos tema
  respecto acerca relacion relacionado relacionada busca buscar buscame encuentra encontrar muestra mostrar lista
  listar indica indicar sobre informacion consulta pregunta respuesta alexia lexia ver hay existe existen algun
  jurisprudencia jurisprudencial sentencia sentencias fuente fuentes norma normas resolucion resoluciones criterio
  criterios doctrina tribunal peru peruano peruana derecho legal juridico juridica`
    .split(/\s+/)
    .filter(Boolean),
);

/** Raíz ligera en español: quita plurales y sufijos frecuentes sin romper términos cortos. */
export function stem(term: string) {
  let word = term;
  for (const suffix of ["amientos", "imientos", "amiento", "imiento", "aciones", "iciones", "acion", "icion", "mente", "idades", "idad", "ciones", "cion", "ables", "ible", "able", "ales", "ores", "es", "s"]) {
    if (word.length - suffix.length >= 4 && word.endsWith(suffix)) {
      word = word.slice(0, -suffix.length);
      break;
    }
  }
  if (word.length > 5 && /[aeo]$/.test(word)) word = word.slice(0, -1);
  return word;
}

/** Términos clave de una consulta: sin tildes, sin stopwords, sin el bloque [Contexto: …]. */
export function keyTerms(query: string): string[] {
  const withoutContext = query.replace(/\[Contexto:[^\]]*\]/gi, " ");
  const tokens = fold(withoutContext)
    .replace(/[^a-z0-9ñ\s-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^-+|-+$/g, ""))
    .filter((token) => token.length >= 3 || /^\d{2,}$/.test(token))
    .filter((token) => !SPANISH_STOPWORDS.has(token));
  return [...new Set(tokens)];
}

type Field = { text: string; weight: number };

function fields(record: JurisprudenceRecord): Field[] {
  return [
    { text: record.title, weight: 3 },
    { text: record.keywords.join(" "), weight: 3 },
    { text: record.materia, weight: 2 },
    { text: record.sumilla, weight: 1.5 },
    { text: record.ratio, weight: 1 },
    { text: record.excerpt, weight: 1 },
    { text: `${record.caseNumber} ${record.organ} ${record.entity}`, weight: 1 },
  ];
}

function tokenize(text: string) {
  return fold(text).replace(/[^a-z0-9ñ\s]/g, " ").split(/\s+/).filter(Boolean);
}

export type RankedRecord = { record: JurisprudenceRecord; score: number; matched: string[] };

export function rankRecords(records: JurisprudenceRecord[], query: string, limit = 5): RankedRecord[] {
  const terms = keyTerms(query);
  if (!terms.length) return [];
  const stems = terms.map((term) => ({ term, root: /^\d+$/.test(term) ? term : stem(term) }));
  const ranked: RankedRecord[] = [];
  for (const record of records) {
    let score = 0;
    const matched = new Set<string>();
    for (const field of fields(record)) {
      const tokens = tokenize(field.text);
      for (const { term, root } of stems) {
        if (tokens.some((token) => token === term || (root.length >= 4 && token.startsWith(root)))) {
          score += field.weight;
          matched.add(term);
        }
      }
    }
    if (!matched.size) continue;
    // Una coincidencia aislada en el extracto no basta para presentarla como fuente.
    if (score < 2) continue;
    // Premia cubrir más términos distintos de la consulta (no solo repetir uno).
    score *= 1 + matched.size / stems.length;
    ranked.push({ record, score, matched: [...matched] });
  }
  return ranked.sort((a, b) => b.score - a.score || b.record.date.localeCompare(a.record.date)).slice(0, limit);
}
