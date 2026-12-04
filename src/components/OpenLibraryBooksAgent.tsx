import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Search,
  Sparkles,
  User,
  Calendar,
  Layers,
  RefreshCw,
  ExternalLink,
  Bot,
  Zap
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface OpenLibraryBooksAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

interface BookItem {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  number_of_pages_median?: number;
  subject?: string[];
}

export const OpenLibraryBooksAgent: React.FC<OpenLibraryBooksAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [query, setQuery] = useState<string>("Artificial Intelligence");
  const [books, setBooks] = useState<BookItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [aiLiteraryAnalysis, setAiLiteraryAnalysis] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchBooks("Artificial Intelligence");
  }, []);

  const fetchBooks = async (searchTerm: string) => {
    if (!searchTerm.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);
    setBooks([]);
    setSelectedBook(null);
    setAiLiteraryAnalysis("");
    if (onAddLog) onAddLog("agent", `Searching Open Library global catalog for: ${searchTerm}...`);

    try {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(searchTerm.trim())}&limit=10`);
      if (!res.ok) {
        throw new Error(`Open Library API returned status ${res.status}`);
      }
      const data = await res.json();
      const docs: BookItem[] = data.docs || [];
      setBooks(docs);
      if (docs.length > 0) {
        setSelectedBook(docs[0]);
      } else {
        setErrorMsg(`No books found matching "${searchTerm}". Try another title or author.`);
      }
      if (onAddLog) onAddLog("success", `Found ${data.numFound || docs.length} books in Open Library!`);
    } catch (e: any) {
      const msg = e?.message || "Unable to reach Open Library catalog.";
      setErrorMsg(msg);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAiLiteraryReview = async () => {
    if (!selectedBook) return;

    setIsAnalyzing(true);
    setAiLiteraryAnalysis("");
    if (onAddLog) onAddLog("agent", `AI Literary Critic reviewing book: "${selectedBook.title}"...`);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: "You are a Distinguished Professor of Literature & Executive Reading Advisor."
            },
            {
              role: "user",
              content: `Book Title: ${selectedBook.title}\nAuthors: ${selectedBook.author_name?.join(", ") || "Unknown"}\nFirst Published: ${selectedBook.first_publish_year || "N/A"}\n\nProvide a 3-bullet executive literary review covering key thesis, target audience, and foundational impact.`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI Literary Review failed");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty review returned");
      setAiLiteraryAnalysis(text);
      if (onAddLog) onAddLog("success", "AI Literary Review generated!");
    } catch (e: any) {
      if (onAddLog) onAddLog("error", e?.message || "Literary review failed");
      setAiLiteraryAnalysis(`⚠️ Literary Review Error: ${e?.message || "Failed to reach AI provider."}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      theme === "dark" ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        theme === "dark" ? "bg-gradient-to-r from-zinc-900 via-amber-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">Open Library Global Books & Author Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                theme === "dark" ? "bg-amber-500/15 text-amber-400 border-amber-500/30" : "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                Live Open Library API
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
              Search millions of books, render high-res cover art, view publication history, & AI literary reviews!
            </p>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); fetchBooks(query); }} className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, author, topic..."
            className={`px-3 py-2 rounded-2xl text-xs border outline-none flex-1 md:w-56 min-w-0 ${
              theme === "dark" ? "bg-zinc-950 border-zinc-800 text-white focus:border-amber-500" : "bg-slate-50 border-slate-300 text-slate-900 focus:border-amber-500"
            }`}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Search
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className={`mb-5 p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 flex-wrap ${
          theme === "dark" ? "bg-rose-950/30 border-rose-500/30 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-700"
        }`}>
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => fetchBooks(query)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
          >
            Retry Search
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Books List (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className={`p-4 rounded-2xl border ${
            theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <h3 className={`text-xs font-bold uppercase tracking-wider mb-3 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
              Search Results ({books.length})
            </h3>

            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {books.map((b, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedBook(b)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex gap-3 items-center ${
                    selectedBook?.key === b.key
                      ? theme === "dark"
                        ? "bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold"
                        : "bg-amber-50 border-amber-400 text-amber-900 font-bold"
                      : theme === "dark"
                      ? "bg-zinc-950 border-zinc-800 text-slate-300 hover:border-slate-700"
                      : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {b.cover_i ? (
                    <img
                      src={`https://covers.openlibrary.org/b/id/${b.cover_i}-S.jpg`}
                      alt={b.title}
                      className="w-10 h-14 object-cover rounded shadow shrink-0"
                    />
                  ) : (
                    <div className={`w-10 h-14 rounded flex items-center justify-center shrink-0 ${
                      theme === "dark" ? "bg-zinc-800" : "bg-slate-200"
                    }`}>
                      <BookOpen className="w-4 h-4 text-slate-500" />
                    </div>
                  )}

                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold leading-snug truncate">{b.title}</h4>
                    <span className={`text-[10px] block mt-0.5 truncate ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                      {b.author_name?.join(", ") || "Unknown Author"}
                    </span>
                    {b.first_publish_year && (
                      <span className="text-[9px] font-mono text-amber-500 block mt-0.5">
                        {b.first_publish_year}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Selected Book & AI Literary Review (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {selectedBook ? (
            <div className={`p-6 rounded-2xl border space-y-4 shadow-sm ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex flex-col sm:flex-row gap-4 pb-4 border-b ${theme === "dark" ? "border-zinc-800" : "border-slate-200"}`}>
                {selectedBook.cover_i ? (
                  <img
                    src={`https://covers.openlibrary.org/b/id/${selectedBook.cover_i}-L.jpg`}
                    alt={selectedBook.title}
                    className={`w-28 h-40 object-cover rounded-xl shadow-lg border shrink-0 ${
                      theme === "dark" ? "border-zinc-800" : "border-slate-200"
                    }`}
                  />
                ) : (
                  <div className={`w-28 h-40 rounded-xl border flex items-center justify-center shrink-0 ${
                    theme === "dark" ? "bg-zinc-950 border-zinc-800" : "bg-slate-100 border-slate-200"
                  }`}>
                    <BookOpen className="w-8 h-8 text-slate-500" />
                  </div>
                )}

                <div className="space-y-2 min-w-0">
                  <h2 className={`text-lg font-bold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>{selectedBook.title}</h2>
                  <div className={`text-xs flex items-center gap-1.5 ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                    <User className="w-3.5 h-3.5 text-amber-500" />
                    {selectedBook.author_name?.join(", ") || "Unknown Author"}
                  </div>
                  {selectedBook.first_publish_year && (
                    <div className={`text-xs flex items-center gap-1.5 font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                      <Calendar className="w-3.5 h-3.5 text-amber-500" /> First Published: {selectedBook.first_publish_year}
                    </div>
                  )}
                  {selectedBook.number_of_pages_median && (
                    <div className="text-xs font-mono text-amber-500">
                      Approx. {selectedBook.number_of_pages_median} pages
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <a
                      href={`https://openlibrary.org${selectedBook.key}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
                        theme === "dark"
                          ? "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20"
                          : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Read Online
                    </a>

                    <a
                      href={`https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(selectedBook.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
                        theme === "dark"
                          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20"
                          : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Free Gutenberg EPUB
                    </a>

                    <a
                      href={`https://archive.org/search.php?query=${encodeURIComponent(selectedBook.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
                        theme === "dark"
                          ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20"
                          : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Download PDF / EPUB
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                <h3 className={`text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                  AI Literary & Academic Analysis
                </h3>
                <button
                  onClick={handleAiLiteraryReview}
                  disabled={isAnalyzing}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                  {isAnalyzing ? "Analyzing..." : "AI Literary Review"}
                </button>
              </div>

              {aiLiteraryAnalysis && (
                <div className={`p-4 rounded-xl border space-y-2 ${
                  theme === "dark" ? "bg-amber-950/30 border-amber-500/30" : "bg-amber-50 border-amber-200"
                }`}>
                  <h4 className="text-xs font-bold uppercase text-amber-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Literary Critique
                  </h4>
                  <div className={`text-xs leading-relaxed font-sans whitespace-pre-line ${theme === "dark" ? "text-slate-200" : "text-slate-800"}`}>
                    {aiLiteraryAnalysis}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">Select a book to view details.</div>
          )}
        </div>
      </div>
    </div>
  );
};
