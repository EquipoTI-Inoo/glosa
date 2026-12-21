export type DeadlineKind = "procesal" | "contractual";
export type DeadlineStatus = "critico" | "proximo" | "vigente" | "cumplido";

export type Deadline = {
  id: string;
  matterId: string;
  title: string;
  dueDate: string;
  kind: DeadlineKind;
  materia: string;
  source: string;
  done: boolean;
};

export type MeetingExample = {
  id: string;
  title: string;
  matterId: string;
  text: string;
};

export type Agreement = {
  id: string;
  text: string;
  owner: string;
  dueDate: string;
};

export type MeetingAnalysis = {
  minute: string;
  agreements: Agreement[];
  risks: string[];
  questions: string[];
  email: string;
};

export type DiligenceDoc = {
  id: string;
  matterId: string;
  name: string;
  text: string;
};

export type DiligenceField =
  | "parte"
  | "vigencia"
  | "monto"
  | "penalidad"
  | "arbitraje"
  | "datos"
  | "riesgo";

export type DiligenceCell = {
  value: string;
  excerpt: string;
};

export type DiligenceRow = {
  id: string;
  name: string;
  risk: "alto" | "medio" | "bajo";
  cells: Record<DiligenceField, DiligenceCell>;
};

export type Milestone = {
  id: string;
  matterId: string;
  date: string;
  title: string;
  source: string;
  folio: string;
  summary: string;
};

export type Contradiction = {
  id: string;
  matterId: string;
  title: string;
  left: string;
  right: string;
  detail: string;
};

export type PlaybookType = "Arrendamiento" | "Locación" | "NDA" | "Laboral";

export type PlaybookRule = {
  id: string;
  type: PlaybookType;
  title: string;
  standard: string;
  fallback: string;
  redLine: string;
  criterion: string;
  detect: string;
};

export type TimeEntry = {
  id: string;
  date: string;
  matterId: string;
  lawyer: string;
  task: string;
  narrative: string;
  minutes: number;
  currency: "PEN" | "USD";
  rate: number;
};
