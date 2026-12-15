import { ComparisonType, PaperMode, ProductInput } from '../models';

/** Estado que sobrevive entre sessões. */
export interface PersistedState {
  type: ComparisonType;
  cards: ProductInput[];
  paperMode: PaperMode;
}
