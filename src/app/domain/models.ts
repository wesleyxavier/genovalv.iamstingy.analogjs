import { Dec } from './decimal';

export type ComparisonType = 'peso' | 'liquido' | 'unidade' | 'papel' | 'comprimento';
export type Layers = 1 | 2;
/** Papel higiênico: critério do ranking. 'camada' = R$/100 m de camada (RN10); 'metro' = R$/100 m. */
export type PaperMode = 'camada' | 'metro';
export const DEFAULT_PAPER_MODE: PaperMode = 'camada';

export interface RuleOptions {
  paperMode?: PaperMode;
}

export const MIN_CARDS = 2;
export const MAX_CARDS = 20;
export const TIE_THRESHOLD_PCT = 1; // RN06: < 1%

/** Dados informados pelo usuário (separados de dados lidos e de resultados calculados). */
export interface ProductInput {
  id: number;
  priceCents: number;
  qty: string; // texto com vírgula
  unit: string;
  rolls: string; // papel higiênico; vazio = 1
  meters: string; // metros por rolo
  layers: Layers;
}

export interface UnitOption {
  value: string;
  label: string;
}

export interface CostLine {
  value: Dec;
  suffix: string; // ex.: '/kg', '/100g', '/100 m'
}

/** Custo normalizado: `primary` é usado no ranking; `secondary` é só exibição. */
export interface Cost {
  primary: CostLine;
  secondary: CostLine | null;
}

export interface CostRule {
  readonly type: ComparisonType;
  readonly label: string;
  readonly units: readonly UnitOption[];
  readonly defaultUnit: string;
  isComplete(input: ProductInput): boolean;
  compute(input: ProductInput, options?: RuleOptions): Cost | null;
}

export type CardStatus = 'pending' | 'winner' | 'tie' | 'worse';

export interface CardResult {
  id: number;
  status: CardStatus;
  position: number | null;
  cost: Cost | null;
  diffPct: Dec | null; // em %, sem arredondar
}

export interface ComparisonResult {
  ready: boolean;
  completeCount: number;
  cards: CardResult[];
}
