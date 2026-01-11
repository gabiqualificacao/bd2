
import { CorpusFile, SearchMode, CalculationResult, CalculationType } from '../types';

/**
 * Escapa caracteres especiais para uso em expressões regulares.
 */
function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Tokenização de alta precisão usando propriedades Unicode.
 * \p{L} captura qualquer letra de qualquer alfabeto (incluindo ç, á, õ, etc.)
 * \p{N} captura qualquer caractere numérico.
 */
export function tokenize(text: string): string[] {
  // O sinalizador 'u' (Unicode) é obrigatório para usar \p{...}
  const matches = text.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  return matches || [];
}

/**
 * Gera uma expressão regular robusta para busca.
 * No modo WORD, utiliza lookbehind/lookahead negativos com classes Unicode
 * para garantir que o lexema seja uma palavra isolada, sem depender de \b.
 */
function getSearchRegex(lexeme: string, mode: SearchMode, global: boolean = true): RegExp {
  const flags = `ui${global ? 'g' : ''}`;
  if (mode === SearchMode.WORD) {
    // Busca o lexema apenas se não estiver cercado por letras ou números Unicode
    const escaped = escapeRegExp(lexeme);
    const pattern = `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`;
    return new RegExp(pattern, flags);
  } else {
    // No modo REGEX, respeitamos o input direto do usuário com suporte Unicode
    return new RegExp(lexeme, flags);
  }
}

/**
 * Extrai TODAS as concordâncias (KWIC) sem truncamento,
 * garantindo que cada ocorrência contada seja exibida.
 */
function getExactConcordances(content: string, lexeme: string, mode: SearchMode): string[] {
  const results: string[] = [];
  const regex = getSearchRegex(lexeme, mode, true);
  
  let match;
  // Resetamos o lastIndex para segurança
  regex.lastIndex = 0;
  
  while ((match = regex.exec(content)) !== null) {
    const index = match.index;
    const matchText = match[0];
    
    // Contexto de 50 caracteres para cada lado
    const start = Math.max(0, index - 50);
    const end = Math.min(content.length, index + matchText.length + 50);
    
    let leftContext = content.substring(start, index);
    let rightContext = content.substring(index + matchText.length, end);
    
    // Normalização de quebras de linha para visualização tabular
    leftContext = leftContext.replace(/\r?\n/g, " ");
    rightContext = rightContext.replace(/\r?\n/g, " ");

    results.push(`${leftContext}<b class="text-indigo-600 bg-indigo-100 px-1 rounded shadow-sm border border-indigo-200">${matchText}</b>${rightContext}`);
    
    // Proteção contra loops infinitos em regex vazios
    if (regex.lastIndex === index) {
      regex.lastIndex++;
    }
  }

  return results;
}

export const analyzeCorpus = (
  files: CorpusFile[],
  lexemes: string[],
  mode: SearchMode,
  calculations: CalculationType[]
): CalculationResult[] => {
  const results: CalculationResult[] = [];

  files.forEach(file => {
    // Cálculo do TTR (Type-Token Ratio) do arquivo como um todo
    const fileTTR = file.tokenCount > 0 ? (file.typesCount / file.tokenCount) : 0;

    lexemes.forEach(lexeme => {
      const trimmedLexeme = lexeme.trim();
      if (!trimmedLexeme) return;

      try {
        const regex = getSearchRegex(trimmedLexeme, mode, true);
        
        // Contagem exata no conteúdo original (respeitando limites Unicode no modo WORD)
        const matches = file.content.match(regex);
        const absFreq = matches ? matches.length : 0;
        
        // Frequência Relativa baseada no total de tokens (palavras) do arquivo
        const relFreq = file.tokenCount > 0 ? (absFreq / file.tokenCount) * 100 : 0;

        // Extração de contextos (KWIC)
        const concordances = calculations.includes(CalculationType.CONCORDANCE) 
          ? getExactConcordances(file.content, trimmedLexeme, mode)
          : [];

        results.push({
          lexeme: trimmedLexeme,
          fileName: file.name,
          absoluteFrequency: absFreq,
          relativeFrequency: relFreq,
          ttr: calculations.includes(CalculationType.TTR) ? fileTTR : null,
          concordances,
          status: absFreq > 0 ? 'success' : 'warning',
          message: absFreq === 0 ? 'Nenhuma ocorrência encontrada para os critérios definidos.' : undefined,
          totalTokensInFile: file.tokenCount
        });

      } catch (e: any) {
        results.push({
          lexeme: trimmedLexeme,
          fileName: file.name,
          absoluteFrequency: 0,
          relativeFrequency: 0,
          ttr: null,
          concordances: [],
          status: 'error',
          message: `Erro na expressão: ${e.message}`,
          totalTokensInFile: file.tokenCount
        });
      }
    });
  });

  return results;
};
