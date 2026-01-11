
export enum SearchMode {
  WORD = 'word',
  REGEX = 'regex'
}

export interface CorpusFile {
  id: string;
  name: string;
  content: string;
  tokenCount: number;
  typesCount: number; // Unique words
}

export interface CalculationResult {
  lexeme: string;
  fileName: string;
  absoluteFrequency: number;
  relativeFrequency: number; 
  ttr: number | null; // Type-Token Ratio
  concordances: string[];
  status: 'success' | 'warning' | 'error';
  message?: string;
  totalTokensInFile: number;
}

export enum CalculationType {
  FREQ_ABS = 'Frequência Absoluta',
  FREQ_REL = 'Frequência Relativa',
  CONCORDANCE = 'Concordância (KWIC)',
  TTR = 'Type-Token Ratio (Arquivo)'
}
