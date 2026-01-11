
import React, { useState } from 'react';
import { 
  FileText, Search, BarChart3, Plus, Trash2, 
  AlertCircle, CheckCircle2, Info, Download, 
  Table as TableIcon, LayoutList
} from 'lucide-react';
import { SearchMode, CorpusFile, CalculationResult, CalculationType } from './types';
import { analyzeCorpus, tokenize } from './services/analysisEngine';

const App: React.FC = () => {
  const [files, setFiles] = useState<CorpusFile[]>([]);
  const [lexemes, setLexemes] = useState<string[]>(['']);
  const [searchMode, setSearchMode] = useState<SearchMode>(SearchMode.WORD);
  const [selectedCalcs, setSelectedCalcs] = useState<CalculationType[]>(Object.values(CalculationType));
  const [results, setResults] = useState<CalculationResult[] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles) return;

    Array.from(uploadedFiles).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        // Importante: tokenize() agora usa \p{L} para contar tokens corretamente em português
        const tokens = tokenize(text);
        const types = new Set(tokens);
        
        const newFile: CorpusFile = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          content: text,
          tokenCount: tokens.length,
          typesCount: types.size
        };
        setFiles(prev => [...prev, newFile]);
      };
      reader.readAsText(file);
    });
  };

  const runAnalysis = () => {
    if (files.length === 0) {
      setError("Importe ao menos um arquivo TXT para análise.");
      return;
    }
    const activeLexemes = lexemes.filter(l => l.trim() !== '');
    if (activeLexemes.length === 0) {
      setError("Insira ao menos um lexema.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setResults(null);
    
    setTimeout(() => {
      try {
        const report = analyzeCorpus(files, activeLexemes, searchMode, selectedCalcs);
        setResults(report);
      } catch (err: any) {
        setError("Erro crítico no cálculo: " + err.message);
      } finally {
        setIsProcessing(false);
      }
    }, 50);
  };

  const exportToCSV = () => {
    if (!results) return;
    const headers = ["Lexema", "Arquivo", "Freq_Absoluta", "Freq_Relativa_Perc", "TTR_Arquivo", "Total_Tokens"];
    const rows = results.map(r => [
      `"${r.lexeme}"`,
      `"${r.fileName}"`,
      r.absoluteFrequency,
      r.relativeFrequency.toFixed(8),
      r.ttr?.toFixed(8) || "0",
      r.totalTokensInFile
    ]);

    // Usando ponto e vírgula e BOM para compatibilidade com Excel em PT-BR
    const csvContent = "\ufeff" + [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `analise_corpus_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Inter']">
      <header className="bg-indigo-900 text-white p-6 shadow-xl border-b border-indigo-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-500 p-2 rounded-xl shadow-inner">
              <BarChart3 className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter uppercase leading-none">LinguisStats PRO</h1>
              <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-[0.2em] mt-1">Engenharia de Corpora • Precisão Unicode</p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" /> 1. Upload de Corpus
            </h2>
            <label className="group flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-100 rounded-2xl cursor-pointer hover:bg-indigo-50 hover:border-indigo-300 transition-all">
              <Plus className="w-6 h-6 text-slate-300 group-hover:text-indigo-500" />
              <span className="text-[10px] font-bold text-slate-400 mt-2 uppercase">Selecionar arquivos .txt</span>
              <input type="file" className="hidden" accept=".txt" multiple onChange={handleFileUpload} />
            </label>
            <div className="mt-4 space-y-2 max-h-48 overflow-y-auto pr-1">
              {files.map(f => (
                <div key={f.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-100 group">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-slate-700 truncate max-w-[180px]">{f.name}</span>
                    <span className="text-[9px] text-slate-400 font-medium uppercase">{f.tokenCount.toLocaleString()} tokens</span>
                  </div>
                  <button onClick={() => setFiles(prev => prev.filter(x => x.id !== f.id))} className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Search className="w-4 h-4 text-indigo-500" /> 2. Critérios de Busca
              </h2>
              <div className="flex bg-slate-100 rounded-xl p-1 text-[9px] font-black">
                <button onClick={() => setSearchMode(SearchMode.WORD)} className={`px-3 py-1.5 rounded-lg transition-all ${searchMode === SearchMode.WORD ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}>WORD</button>
                <button onClick={() => setSearchMode(SearchMode.REGEX)} className={`px-3 py-1.5 rounded-lg transition-all ${searchMode === SearchMode.REGEX ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}>REGEX</button>
              </div>
            </div>
            <div className="space-y-2">
              {lexemes.map((lex, i) => (
                <div key={i} className="flex gap-2 group">
                  <input 
                    value={lex} 
                    onChange={e => {
                      const n = [...lexemes]; n[i] = e.target.value; setLexemes(n);
                    }}
                    placeholder="Palavra ou padrão..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                  <button onClick={() => setLexemes(prev => prev.filter((_, idx) => idx !== i))} className="p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button onClick={() => setLexemes([...lexemes, ''])} className="w-full py-2.5 text-indigo-600 text-[10px] font-black uppercase tracking-widest border-2 border-dashed border-indigo-100 rounded-xl hover:bg-indigo-50 transition-all">
                + Adicionar Lexema
              </button>
            </div>
          </section>

          <section className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <LayoutList className="w-4 h-4 text-indigo-500" /> 3. Parâmetros de Cálculo
            </h2>
            <div className="space-y-2">
              {Object.values(CalculationType).map(t => (
                <label key={t} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:bg-indigo-50 transition-all">
                  <input 
                    type="checkbox" 
                    checked={selectedCalcs.includes(t)} 
                    onChange={() => setSelectedCalcs(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}
                    className="w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                  />
                  <span className="text-[11px] font-bold text-slate-600 uppercase">{t}</span>
                </label>
              ))}
            </div>
            <button 
              onClick={runAnalysis}
              disabled={isProcessing}
              className="w-full mt-8 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-100 transition-all transform active:scale-95 flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
            >
              {isProcessing ? "PROCESSANDO..." : "CALCULAR FREQUÊNCIAS"}
            </button>
          </section>
        </aside>

        <section className="lg:col-span-8 space-y-6">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-5 rounded-2xl flex items-center gap-4 animate-in fade-in zoom-in duration-300">
              <AlertCircle className="text-red-500 w-6 h-6" />
              <p className="text-xs text-red-700 font-black uppercase tracking-tight">{error}</p>
            </div>
          )}

          {!results ? (
            <div className="h-full min-h-[500px] flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-200 rounded-[2.5rem] p-12 bg-white/50">
              <div className="bg-slate-100 p-6 rounded-full mb-6">
                <TableIcon className="w-12 h-12 opacity-20" />
              </div>
              <p className="font-black text-lg text-slate-400 uppercase tracking-tighter">Dados Analíticos</p>
              <p className="text-[10px] uppercase font-bold tracking-widest mt-2">Nenhum cálculo realizado no momento</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="flex justify-between items-center bg-indigo-950 p-5 rounded-3xl shadow-xl">
                <div className="flex items-center gap-4">
                  <div className="bg-emerald-500 p-2 rounded-lg">
                    <CheckCircle2 className="text-white w-5 h-5" />
                  </div>
                  <div>
                    <span className="block text-[10px] font-black text-indigo-300 uppercase">Análise Concluída</span>
                    <span className="font-bold text-white text-sm uppercase tracking-tight">{results.length} Combinações Lexema/Arquivo</span>
                  </div>
                </div>
                <button onClick={exportToCSV} className="flex items-center gap-2 bg-indigo-500 text-white px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase hover:bg-indigo-400 transition-all shadow-lg">
                  <Download className="w-4 h-4" /> Exportar Dados (CSV)
                </button>
              </div>

              <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/50 text-slate-400 text-[9px] font-black uppercase tracking-[0.2em] border-b border-slate-100">
                      <tr>
                        <th className="p-6">Lexema</th>
                        <th className="p-6">Corpus</th>
                        <th className="p-6 text-center">F. Absoluta</th>
                        <th className="p-6 text-center">F. Relativa %</th>
                        <th className="p-6 text-center">TTR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {results.map((r, i) => (
                        <tr key={i} className="group hover:bg-slate-50 transition-colors">
                          <td className="p-6">
                            <span className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-xl font-mono font-bold text-xs border border-indigo-100 shadow-sm">{r.lexeme}</span>
                          </td>
                          <td className="p-6 text-[11px] font-bold text-slate-500">{r.fileName}</td>
                          <td className="p-6 text-center">
                            <span className="font-black text-slate-800 text-sm">{r.absoluteFrequency.toLocaleString()}</span>
                          </td>
                          <td className="p-6 text-center">
                            <span className="font-bold text-indigo-600 text-[11px]">{r.relativeFrequency.toFixed(6)}%</span>
                          </td>
                          <td className="p-6 text-center">
                            <span className="text-[10px] font-mono font-bold text-slate-400">{r.ttr?.toFixed(6) || "—"}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedCalcs.includes(CalculationType.CONCORDANCE) && (
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 p-8">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                    <LayoutList className="w-5 h-5 text-indigo-500" /> Concordâncias KWIC (Contexto Integral)
                  </h3>
                  <div className="space-y-10">
                    {results.map((r, i) => r.concordances.length > 0 && (
                      <div key={i} className="relative pl-6 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-indigo-100 before:rounded-full">
                        <div className="flex items-center gap-3 mb-4">
                          <span className="text-[10px] font-black bg-indigo-900 text-white px-3 py-1 rounded-full uppercase tracking-tighter">{r.lexeme}</span>
                          <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">{r.fileName}</span>
                        </div>
                        <div className="space-y-2">
                          {r.concordances.map((c, idx) => (
                            <div key={idx} className="bg-slate-50/50 p-4 rounded-2xl text-[12px] font-medium text-slate-600 flex items-center gap-4 border border-slate-100/50 hover:border-indigo-200 transition-all group/item">
                              <span className="text-[9px] font-black text-slate-200 w-8 text-right select-none group-hover/item:text-indigo-300 transition-colors">{idx + 1}</span>
                              <p className="leading-relaxed font-mono text-[11px]" dangerouslySetInnerHTML={{ __html: c }} />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
      
      <footer className="p-8 text-center border-t border-slate-200 bg-white/50 mt-12">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">© 2024 LinguisStats PRO • Engine de Análise Lexicográfica</p>
      </footer>
    </div>
  );
};

export default App;
