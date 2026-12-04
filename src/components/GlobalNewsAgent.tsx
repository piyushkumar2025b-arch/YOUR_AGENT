import React, { useState, useEffect } from "react";
import { getStoredOpenRouterKey } from "../utils/keyObfuscation";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";
import {
  Globe2,
  Newspaper,
  Search,
  Sparkles,
  ExternalLink,
  Volume2,
  Image as ImageIcon,
  Video,
  Bookmark,
  RefreshCw,
  Share2,
  Tv,
  Flame,
  Clock,
  TrendingUp,
  Tag
} from "lucide-react";

interface GlobalNewsAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  category: "world" | "tech" | "business" | "science" | "entertainment" | "sports" | "photos" | "videos";
  imageUrl?: string;
  videoUrl?: string;
  publishedAt: string;
  author?: string;
}

export const GlobalNewsAgent: React.FC<GlobalNewsAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const isDark = theme === "dark";
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [aiSummary, setAiSummary] = useState<string>("");
  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);

  useEffect(() => {
    if (!activeArticle) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveArticle(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeArticle]);

  useEffect(() => {
    fetchLivePublicNews();
  }, [activeCategory]);

  const fetchLivePublicNews = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setBrokenImages({});
    if (onAddLog) onAddLog("agent", `Fetching real live news feeds for category: ${activeCategory}...`);

    try {
      const feedRes = await fetch(`/api/news/feed?category=${encodeURIComponent(activeCategory)}`).catch(() => null);
      let realArticles: NewsArticle[] = [];

      if (feedRes && feedRes.ok) {
        const feedData = await feedRes.json();
        if (feedData.articles && Array.isArray(feedData.articles) && feedData.articles.length > 0) {
          realArticles = feedData.articles.map((item: any, idx: number) => ({
            id: item.id && item.id !== "art-aHR0cHM6Ly93d3cu" ? item.id : `news-item-${Date.now()}-${idx}`,
            title: item.title,
            summary: item.summary,
            url: item.url,
            source: item.source || "BBC World News",
            category: item.category || activeCategory,
            imageUrl: item.imageUrl || undefined,
            publishedAt: item.publishedAt || "Live Today"
          }));
        }
      }

      if (activeCategory === "all" || activeCategory === "tech" || activeCategory === "business") {
        const hnRes = await fetch("/api/news/hackernews").catch(() => null);
        if (hnRes && hnRes.ok) {
          const hnData = await hnRes.json();
          const hnArticles: NewsArticle[] = (hnData.articles || []).map((item: any, idx: number) => ({
            id: item.id || `hn-${idx}-${Date.now()}`,
            title: item.title,
            summary: item.summary,
            url: item.url,
            source: "HackerNews Live",
            category: "tech",
            imageUrl: item.imageUrl || undefined,
            publishedAt: item.publishedAt || "Recently"
          }));

          realArticles = [...realArticles, ...hnArticles];
        }
      }

      if (realArticles.length > 0) {
        const uniqueMap = new Map<string, NewsArticle>();
        for (let i = 0; i < realArticles.length; i++) {
          const art = realArticles[i];
          const dedupeKey = (art.url && art.url.length > 10) ? art.url : (art.title || art.id || `art-${i}`);
          if (!uniqueMap.has(dedupeKey)) {
            uniqueMap.set(dedupeKey, art);
          }
        }
        const seenIds = new Set<string>();
        const combined = Array.from(uniqueMap.values()).map((art, idx) => {
          let uniqueId = art.id || `news-${idx}`;
          if (seenIds.has(uniqueId)) {
            uniqueId = `${uniqueId}-${idx}`;
          }
          seenIds.add(uniqueId);
          return {
            ...art,
            id: uniqueId
          };
        });
        setNews(combined);
        if (onAddLog) onAddLog("success", `Loaded ${combined.length} live verified news stories.`);
      } else {
        setNews([]);
        setErrorMsg("Live news feeds are currently unavailable. Please retry in a moment.");
      }
    } catch (err: any) {
      setNews([]);
      setErrorMsg(err?.message || "Failed to load live news feeds.");
    } finally {
      setIsLoading(false);
    }
  };

  const speakHeadline = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleGenerateSummary = async (article: NewsArticle) => {
    setActiveArticle(article);
    setAiSummary("");
    setIsSummarizing(true);

    const keyToUse = getStoredOpenRouterKey() || apiKey || "";

    try {
      const response = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel || "openrouter/free",
          messages: [
            {
              role: "system",
              content: "You are an executive news analyst. Provide a bulleted 3-sentence high-impact summary and key takeaway for this news story."
            },
            {
              role: "user",
              content: `Title: ${article.title}\nSummary: ${article.summary}\nSource: ${article.source}`
            }
          ]
        })
      }, keyToUse);

      if (!response.ok) {
        const { message: errMsg } = await extractApiErrorMessage(response, "AI news summary failed");
        throw new Error(errMsg);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty news summary returned");
      setAiSummary(text);
      if (onAddLog) onAddLog("success", "AI news summary generated!");
    } catch (e: any) {
      if (onAddLog) onAddLog("error", e?.message || "News summary failed");
      setAiSummary(`Summary Error: ${e?.message || "Failed to reach AI provider."}`);
    } finally {
      setIsSummarizing(false);
    }
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]));
  };

  const filteredNews = news.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.source.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className={`h-full w-full flex-1 flex flex-col overflow-hidden ${isDark ? "bg-[#121214] text-white" : "bg-slate-50 text-slate-900"}`}>
      {/* Header */}
      <div className={`p-4 sm:p-5 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
        isDark ? "border-zinc-800 bg-zinc-900/80" : "border-slate-200 bg-white"
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-500 rounded-2xl border border-sky-500/20 shadow-xs shrink-0">
            <Newspaper className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Free Global News & Media Feed
            </h2>
            <p className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
              Live news from free APIs across tech, world, photos, & video feeds
            </p>
          </div>
        </div>

        {/* Refresh button */}
        <button
          type="button"
          onClick={fetchLivePublicNews}
          disabled={isLoading}
          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh News</span>
        </button>
      </div>

      {/* Filter Toolbar & Search */}
      <div className={`p-3 sm:p-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
        isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-100 border-slate-200"
      }`}>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full md:w-auto max-w-3xl no-scrollbar">
          {[
            { id: "all", label: "All News", icon: Flame },
            { id: "world", label: "World", icon: Globe2 },
            { id: "tech", label: "Tech & AI", icon: TrendingUp },
            { id: "science", label: "Science", icon: Tag },
            { id: "photos", label: "Photo News", icon: ImageIcon },
            { id: "videos", label: "Video News", icon: Video }
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                  activeCategory === cat.id
                    ? "bg-sky-600 text-white shadow-md"
                    : isDark
                      ? "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search news titles..."
            className={`w-full pl-9 pr-3 py-1.5 rounded-xl border text-xs outline-none focus:border-sky-500 ${
              isDark ? "bg-zinc-900 border-zinc-700 text-white placeholder-zinc-500" : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
            }`}
          />
        </div>
      </div>

      {/* News Grid */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-6">
        {isLoading && news.length === 0 ? (
          <div className={`text-center py-16 space-y-3 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
            <RefreshCw className="w-8 h-8 mx-auto animate-spin text-sky-500" />
            <p className="text-sm font-semibold">Loading live news stories...</p>
          </div>
        ) : errorMsg && news.length === 0 ? (
          <div className={`text-center py-16 space-y-3 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
            <Newspaper className="w-10 h-10 mx-auto text-rose-500" />
            <p className="text-sm font-bold">{errorMsg}</p>
            <button
              type="button"
              onClick={fetchLivePublicNews}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
            >
              Retry Feed
            </button>
          </div>
        ) : filteredNews.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <Newspaper className={`w-10 h-10 mx-auto ${isDark ? "text-zinc-600" : "text-slate-400"}`} />
            <p className={`text-sm font-bold ${isDark ? "text-zinc-400" : "text-slate-600"}`}>No news stories found matching your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredNews.map((article, idx) => {
              const isBookmarked = bookmarks.includes(article.id);
              const showPlaceholder = !article.imageUrl || brokenImages[article.id];
              return (
                <div
                  key={article.id ? `${article.id}-${idx}` : `news-card-${idx}`}
                  className={`rounded-2xl border overflow-hidden flex flex-col hover:border-sky-500/50 transition-all shadow-md group ${
                    isDark ? "border-zinc-800 bg-zinc-900/90" : "border-slate-200 bg-white"
                  }`}
                >
                  {/* Photo / Visual Banner */}
                  <div className={`relative h-44 w-full overflow-hidden ${isDark ? "bg-zinc-950" : "bg-slate-100"}`}>
                    {showPlaceholder ? (
                      <div className={`w-full h-full flex flex-col items-center justify-center gap-2 ${
                        isDark ? "bg-gradient-to-br from-zinc-900 via-zinc-950 to-sky-950/40 text-zinc-400" : "bg-gradient-to-br from-slate-100 to-sky-50 text-slate-500"
                      }`}>
                        <Newspaper className="w-8 h-8 opacity-60" />
                        <span className="text-[11px] font-semibold uppercase tracking-wider">{article.source}</span>
                      </div>
                    ) : (
                      <img
                        src={article.imageUrl}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenImages((prev) => ({ ...prev, [article.id]: true }))}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/20 uppercase">
                      {article.category}
                    </span>
                    {article.category === "videos" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <div className="p-3 rounded-full bg-sky-600/90 text-white shadow-xl">
                          <Tv className="w-6 h-6 fill-white" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className={`flex justify-between items-center text-[10px] font-mono ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                        <span className="text-sky-500 font-bold">{article.source}</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {article.publishedAt}
                        </span>
                      </div>

                      <h3 className={`text-sm font-bold leading-snug transition-colors ${
                        isDark ? "text-white group-hover:text-sky-300" : "text-slate-900 group-hover:text-sky-700"
                      }`}>
                        {article.title}
                      </h3>

                      <p className={`text-xs line-clamp-3 leading-relaxed ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                        {article.summary}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className={`pt-3 border-t flex items-center justify-between text-xs ${isDark ? "border-zinc-800/80" : "border-slate-200"}`}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakHeadline(article.title + ". " + article.summary)}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          }`}
                          title="Listen with Audio Reader"
                          aria-label={`Listen to ${article.title}`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGenerateSummary(article)}
                          className={`p-1.5 rounded-lg border text-[11px] font-bold cursor-pointer flex items-center gap-1 ${
                            isDark ? "bg-sky-500/10 text-sky-400 border-sky-500/20 hover:bg-sky-500/20" : "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                          }`}
                          title="AI 3-Bullet Summary"
                        >
                          <Sparkles className="w-3 h-3" /> AI Summary
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={isBookmarked ? "Remove bookmark" : "Bookmark article"}
                          onClick={() => toggleBookmark(article.id)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isBookmarked ? "text-amber-500 bg-amber-500/10" : isDark ? "text-zinc-500 hover:text-zinc-300" : "text-slate-400 hover:text-slate-700"
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open article ${article.title}`}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          }`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AI News Summary Modal */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI Executive News Brief"
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[140] p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl ${
              isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className={`flex justify-between items-center border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
              <span className="font-bold text-sm text-sky-500 flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> AI Executive News Brief
              </span>
              <button
                type="button"
                aria-label="Close news summary dialog"
                onClick={() => setActiveArticle(null)}
                className={`p-1 rounded-lg cursor-pointer ${isDark ? "text-zinc-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
              >
                ✕
              </button>
            </div>

            <h4 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{activeArticle.title}</h4>

            {isSummarizing ? (
              <div className={`p-4 text-xs flex items-center gap-2 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                <RefreshCw className="w-4 h-4 animate-spin text-sky-500" /> Generating executive briefing...
              </div>
            ) : (
              <div className={`p-4 rounded-xl border text-xs whitespace-pre-wrap leading-relaxed ${
                isDark ? "bg-zinc-950 border-zinc-800 text-zinc-300" : "bg-slate-50 border-slate-200 text-slate-700"
              }`}>
                {aiSummary}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
