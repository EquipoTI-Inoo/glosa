export type Severity = "alto" | "medio" | "bajo";

export type EntityKind =
  | "Corte Suprema / PJ"
  | "Tribunal Constitucional"
  | "INDECOPI"
  | "Tribunal Fiscal"
  | "Doctrina";

export type MatterStatus = "activo" | "en espera" | "cerrado";

export type ClientKind = "Persona Jurídica" | "Persona Natural";

export type Client = {
  id: string;
  name: string;
  taxId: string;
  kind: ClientKind;
  contact: string;
  email: string;
  phone: string;
  notes: string;
  updatedAt: string;
  /** Logo del cliente (id del archivo en /api/identidad/archivos). null o ausente = iniciales. */
  logoAssetId?: string | null;
};

export type RepresentedParty =
  | "Demandante"
  | "Demandado"
  | "Tercero"
  | "Denunciante"
  | "Denunciado"
  | "Asesorado"
  | "Otra";

export type Matter = {
  id: string;
  code: string;
  title: string;
  tag: string;
  clientId: string;
  client: string;
  counterparty: string;
  representedParty: RepresentedParty;
  area: string;
  forum: string;
  status: MatterStatus;
  lawyer: string;
  description: string;
  notes: string;
  updatedAt: string;
};

export type CaseDocument = {
  id: string;
  caseId: string;
  originalName: string;
  storedName: string;
  mime: string;
  size: number;
  uploadedBy?: string;
  createdAt: string;
};

export type CaseItemKind =
  | "escrito"
  | "jurisprudencia"
  | "literatura"
  | "conversacion"
  | "minuta"
  | "cronologia"
  | "plazo";

export type CaseItem = {
  id: string;
  caseId: string;
  kind: CaseItemKind;
  title: string;
  body: string;
  href: string;
  updatedAt: string;
};

export type Citation = {
  id: string;
  sourceId: string;
  label: string;
  title: string;
  locator: string;
  excerpt: string;
  url?: string;
  /** Ficha del corpus de demostración (el número de expediente es ilustrativo). */
  demo?: boolean;
  kind: "jurisprudencia" | "norma" | "doctrina" | "documento" | "plantilla";
};

export type AgentStepStatus = "pendiente" | "en curso" | "hecho" | "omitido";

export type AgentStep = {
  id: string;
  title: string;
  detail: string;
  status: AgentStepStatus;
};

export type ChatRole = "user" | "assistant" | "system";

/** Resultado de la búsqueda de fuentes para una respuesta de Alexia. */
export type RetrievalInfo = {
  /** Términos clave buscados (sin tildes ni stopwords). */
  terms: string[];
  /** Fichas del corpus que coincidieron con la consulta. */
  matched: number;
  /** "demo": corpus de demostración; "live": índice oficial. */
  corpus: "demo" | "live";
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  citations?: Citation[];
  retrieval?: RetrievalInfo;
  steps?: AgentStep[];
  attachments?: AttachmentMeta[];
  pendingApproval?: boolean;
  plan?: AgentStep[];
};

export type AttachmentMeta = {
  id: string;
  name: string;
  mime: string;
  size: number;
  text: string;
};

export type Conversation = {
  id: string;
  matterId: string;
  title: string;
  updatedAt: string;
  pinned?: boolean;
  status: "en curso" | "requiere aprobación" | "lista";
  messages: ChatMessage[];
};

export type LegalDocType =
  | "Jurisprudencia"
  | "Legislación"
  | "Gaceta"
  | "Doctrina"
  | "Formulario";

export type ResolutionOutcome =
  | "Fundado"
  | "Infundado"
  | "Fundado en parte"
  | "Improcedente"
  | "No aplica";

export type JurisprudenceRecord = {
  docType?: LegalDocType;
  outcome?: ResolutionOutcome;
  id: string;
  entity: EntityKind;
  organ: string;
  caseNumber: string;
  date: string;
  year: number;
  materia: string;
  title: string;
  sumilla: string;
  ratio: string;
  excerpt: string;
  url: string;
  keywords: string[];
  demo: true;
};

export type TemplateVariableType =
  | "text"
  | "textarea"
  | "date"
  | "number"
  | "select"
  | "currency";

export type TemplateVariable = {
  id: string;
  label: string;
  type: TemplateVariableType;
  group: string;
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
};

export type ClauseVariant = "favorable" | "neutral" | "protectora";

export type ClauseOption = {
  id: string;
  title: string;
  variant: ClauseVariant;
  note: string;
  body: string;
  defaultOn?: boolean;
};

export type ContractTemplate = {
  id: string;
  name: string;
  summary: string;
  legalBasis: string;
  variables: TemplateVariable[];
  clauses: ClauseOption[];
  body: string;
};

export type FindingStatus = "abierto" | "aplicado" | "descartado";

/**
 * Cómo se aplica la corrección:
 * - replace: sustituye `original` por `proposed` (texto contractual).
 * - delete: elimina `original` del documento (proposed queda vacío).
 * - manual: `proposed` es una indicación para el abogado; nunca se inserta en el texto.
 */
export type FindingAction = "replace" | "delete" | "manual";

export type Finding = {
  id: string;
  severity: Severity;
  title: string;
  explanation: string;
  location: string;
  original: string;
  proposed: string;
  suggested?: string;
  action?: FindingAction;
  citationIds: string[];
  status: FindingStatus;
};

export type SampleContract = {
  id: string;
  name: string;
  type: string;
  description: string;
  text: string;
};

export type LlmProviderName = "mock" | "openai" | "anthropic";
