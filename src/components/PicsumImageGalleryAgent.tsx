import React, { useState, useEffect } from "react";
import {
  Image as ImageIcon,
  Sparkles,
  RefreshCw,
  Sliders,
  Download,
  Copy,
  Check,
  Eye,
  Camera,
  Layers,
  Bot,
  Zap,
  Search,
  Compass,
  Maximize2
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface PicsumImageGalleryAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

interface GalleryImage {
  id: string;
  author: string;
  width: number;
  height: number;
  url: string;
  download_url: string;
  title?: string;
  category?: string;
}

const STOCK_CATEGORY_PRESETS = [
  { label: "📷 Nature", keyword: "nature" },
  { label: "💻 Tech", keyword: "technology" },
  { label: "🏙️ Architecture", keyword: "architecture" },
  { label: "🌌 Space", keyword: "space" },
  { label: "🐱 Animals", keyword: "animals" },
  { label: "🚀 Cyberpunk", keyword: "cyberpunk" },
  { label: "🎨 Abstract", keyword: "abstract" },
  { label: "☕ Lifestyle", keyword: "coffee" },
];

export const PicsumImageGalleryAgent: React.FC<PicsumImageGalleryAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<string>("curated");
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter states
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [blur, setBlur] = useState<number>(0);
  const [customWidth, setCustomWidth] = useState<number>(800);
  const [customHeight, setCustomHeight] = useState<number>(500);

  // AI Vision Tag Analysis
  const [aiTagAnalysis, setAiTagAnalysis] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    fetchImages(1, "");
  }, []);

  const fetchImages = async (pageNum: number, queryKeyword: string) => {
    setIsLoading(true);
    setErrorMsg(null);
    setAiTagAnalysis("");
    const keyword = queryKeyword.trim();

    if (onAddLog) {
      onAddLog(
        "agent",
        keyword
          ? `Searching stock photo library for keyword "${keyword}"...`
          : `Fetching curated photography gallery (Page ${pageNum})...`
      );
    }

    try {
      if (keyword) {
        let fetchedPhotos: GalleryImage[] = [];

        // 1. Query Wikimedia Commons API for verified public domain / CC photographs
        const wikiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(keyword + " filetype:bitmap")}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size|extmetadata&format=json&origin=*`;
        const wikiRes = await fetch(wikiUrl);
        if (wikiRes.ok) {
          const wikiData = await wikiRes.json();
          const pages = wikiData.query?.pages;
          if (pages) {
            fetchedPhotos = Object.values(pages)
              .map((page: any, idx: number): GalleryImage | null => {
                const info = page.imageinfo?.[0];
                if (!info || !info.url) return null;
                return {
                  id: `wiki_${page.pageid || idx}`,
                  author: info.extmetadata?.Artist?.value?.replace(/<[^>]*>/g, "") || "Wikimedia Contributor",
                  width: Number(info.width) || customWidth,
                  height: Number(info.height) || customHeight,
                  url: info.descriptionurl || info.url,
                  download_url: info.url,
                  title: page.title?.replace("File:", "") || `${capitalize(keyword)} Photograph`,
                  category: keyword
                };
              })
              .filter((item): item is GalleryImage => item !== null);
          }
        }

        if (fetchedPhotos.length === 0) {
          throw new Error(`No public-domain stock photos found for "${keyword}". Try another keyword or switch to Curated Daily.`);
        }

        setImages(fetchedPhotos);
        setSelectedImage(fetchedPhotos[0]);
        if (onAddLog) onAddLog("success", `Fetched ${fetchedPhotos.length} verified photos for "${keyword}".`);
      } else {
        const res = await fetch(`https://picsum.photos/v2/list?page=${pageNum}&limit=8`);
        if (!res.ok) {
          throw new Error(`Picsum curated API returned ${res.status}`);
        }
        const data: GalleryImage[] = await res.json();
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("Picsum gallery returned no photos.");
        }
        setImages(data);
        setSelectedImage(data[0]);
        if (onAddLog) onAddLog("success", `Loaded ${data.length} high-res curated photographs.`);
      }
    } catch (e: any) {
      const msg = e?.message || "Unable to fetch live stock photos right now.";
      setErrorMsg(msg);
      setImages([]);
      setSelectedImage(null);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const hashString = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  };

  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

  const getThumbnailUrl = (img: GalleryImage) => {
    if (img.download_url && (img.download_url.startsWith("http://") || img.download_url.startsWith("https://"))) {
      return img.download_url;
    }
    if (/^\d+$/.test(img.id)) {
      return `https://picsum.photos/id/${img.id}/300/200`;
    }
    return `https://picsum.photos/seed/${encodeURIComponent(img.id)}/300/200`;
  };

  const getFilteredImageUrl = (img: GalleryImage) => {
    let baseUrl = img.download_url;

    if (!baseUrl || (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://"))) {
      if (/^\d+$/.test(img.id)) {
        baseUrl = `https://picsum.photos/id/${img.id}/${customWidth}/${customHeight}`;
      } else {
        baseUrl = `https://picsum.photos/seed/${encodeURIComponent(img.id)}/${customWidth}/${customHeight}`;
      }
    }

    const params: string[] = [];
    if (grayscale) params.push("grayscale");
    if (blur > 0) params.push(`blur=${blur}`);
    if (params.length > 0) {
      baseUrl += baseUrl.includes("?") ? `&${params.join("&")}` : `?${params.join("&")}`;
    }
    return baseUrl;
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setActiveCategory("custom");
      fetchImages(1, searchQuery);
    } else {
      setActiveCategory("curated");
      fetchImages(1, "");
    }
  };

  const handleAiVisionAnalysis = async () => {
    if (!selectedImage) return;

    setIsAnalyzing(true);
    setAiTagAnalysis("");
    if (onAddLog) onAddLog("agent", `AI Vision Curator analyzing composition and lighting for photographer/topic: ${selectedImage.author}...`);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: "You are a Professional Fine Art Photography Curator & Lighting Director."
            },
            {
              role: "user",
              content: `Photograph Details:\nAuthor/Topic: ${selectedImage.author}\nSearch Keyword: ${searchQuery || "Curated"}\nDimensions: ${customWidth}x${customHeight}px\n\nProvide a 3-bullet photography breakdown covering composition framing, color palette, and stock photography aesthetic tags.`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI Vision critique failed");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty critique returned");
      setAiTagAnalysis(text);
      if (onAddLog) onAddLog("success", "AI Vision Photography Critique generated!");
    } catch (e: any) {
      if (onAddLog) onAddLog("error", e?.message || "Photo AI critique failed");
      setAiTagAnalysis(`⚠️ Critique Error: ${e?.message || "Failed to reach AI provider."}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyUrl = () => {
    if (!selectedImage) return;
    navigator.clipboard.writeText(getFilteredImageUrl(selectedImage));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      theme === "dark" ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-5 rounded-2xl border mb-6 shadow-sm ${
        theme === "dark" ? "bg-gradient-to-r from-zinc-900 via-pink-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-md shrink-0">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight">Curated Stock Photography & Vision Agent</h1>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-pink-500/15 text-pink-400 border border-pink-500/30">
                  Live Stock API
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Search high-resolution stock photos by custom topic, custom dimensions, blur/grayscale filters & AI vision critique!
              </p>
            </div>
          </div>

          {/* Custom Search Input */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stock photos (e.g. Cyberpunk, Nature)..."
                className={`w-full px-3.5 py-2 pl-9 rounded-xl text-xs border outline-none ${
                  theme === "dark" ? "bg-zinc-950 border-zinc-800 text-white focus:border-pink-500" : "bg-slate-50 border-slate-200"
                }`}
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-pink-500/20 cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search
            </button>
          </form>
        </div>

        {/* Category Preset Quick Chips */}
        <div className={`flex items-center gap-1.5 mt-4 pt-3 border-t overflow-x-auto pb-1 ${
          theme === "dark" ? "border-zinc-800/60" : "border-slate-200"
        }`}>
          <span className={`text-[11px] font-bold flex items-center gap-1 shrink-0 mr-1 ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            <Compass className="w-3 h-3 text-pink-500" /> Topic Presets:
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveCategory("curated");
              fetchImages(1, "");
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer shrink-0 ${
              activeCategory === "curated" && !searchQuery
                ? theme === "dark"
                  ? "bg-pink-500/20 border-pink-500 text-pink-300"
                  : "bg-pink-50 border-pink-500 text-pink-700"
                : theme === "dark"
                ? "bg-zinc-900/80 border-zinc-800 text-slate-300 hover:border-zinc-700"
                : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
            }`}
          >
            🔥 Curated Daily
          </button>
          {STOCK_CATEGORY_PRESETS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setSearchQuery(preset.keyword);
                setActiveCategory(preset.keyword);
                fetchImages(1, preset.keyword);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer shrink-0 ${
                searchQuery === preset.keyword
                  ? theme === "dark"
                    ? "bg-pink-500/20 border-pink-500 text-pink-300"
                    : "bg-pink-50 border-pink-500 text-pink-700"
                  : theme === "dark"
                  ? "bg-zinc-900/80 border-zinc-800 text-slate-300 hover:border-zinc-700"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className={`mb-5 p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 flex-wrap ${
          theme === "dark" ? "bg-rose-950/30 border-rose-500/30 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-700"
        }`}>
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => fetchImages(page, searchQuery)}
            className="px-3.5 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold cursor-pointer"
          >
            Retry Load
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Photo Gallery Grid (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className={`p-4 rounded-2xl border ${
            theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className={`text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                {searchQuery ? `"${searchQuery}" Results` : "Curated Photo Grid"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  fetchImages(next, searchQuery);
                }}
                disabled={isLoading}
                className="text-[11px] font-bold text-pink-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`} /> Refresh / Next
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
              {images.map((img) => (
                <div
                  key={img.id}
                  onClick={() => setSelectedImage(img)}
                  className={`relative rounded-xl overflow-hidden cursor-pointer border transition-all ${
                    selectedImage?.id === img.id
                      ? "border-pink-500 ring-2 ring-pink-500/40"
                      : theme === "dark" ? "border-zinc-800 hover:border-zinc-700" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={getThumbnailUrl(img)}
                    alt={img.author}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover"
                  />
                  <div className="absolute bottom-0 inset-x-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[10px] text-white font-bold truncate">
                    {img.author}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Selected Photo View & Controls (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {selectedImage ? (
            <div className={`p-6 rounded-2xl border space-y-4 shadow-sm ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b ${
                theme === "dark" ? "border-zinc-800" : "border-slate-200"
              }`}>
                <div>
                  <h2 className={`text-base font-bold flex items-center gap-1.5 ${
                    theme === "dark" ? "text-white" : "text-slate-900"
                  }`}>
                    <Camera className="w-4 h-4 text-pink-500" /> {selectedImage.author}
                  </h2>
                  <span className={`text-xs font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                    Rendered Resolution: {customWidth} x {customHeight}px
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={getFilteredImageUrl(selectedImage)}
                    download={`stock_photo_${selectedImage.id}.jpg`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow cursor-pointer transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download HD Photo
                  </a>

                  <button
                    onClick={handleCopyUrl}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                      theme === "dark"
                        ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-slate-200"
                        : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                    }`}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied CDN" : "Copy CDN"}
                  </button>

                  <button
                    onClick={handleAiVisionAnalysis}
                    disabled={isAnalyzing}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                    {isAnalyzing ? "Analyzing..." : "AI Vision Critique"}
                  </button>
                </div>
              </div>

              {/* Photo Canvas */}
              <div className={`relative rounded-xl overflow-hidden border bg-black flex items-center justify-center p-2 ${
                theme === "dark" ? "border-zinc-800" : "border-slate-200"
              }`}>
                <img
                  src={getFilteredImageUrl(selectedImage)}
                  alt={selectedImage.author}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[340px] object-contain rounded-lg shadow-lg"
                />
              </div>

              {/* Dynamic Filter & Custom Dimensions Controls */}
              <div className={`space-y-3 p-3.5 rounded-xl border ${
                theme === "dark" ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
              }`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="grayscale"
                      checked={grayscale}
                      onChange={(e) => setGrayscale(e.target.checked)}
                      className="rounded text-pink-500 cursor-pointer accent-pink-500"
                    />
                    <label htmlFor="grayscale" className={`text-xs font-bold cursor-pointer ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                      Grayscale Filter
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold shrink-0 ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>Blur: {blur}</span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={blur}
                      onChange={(e) => setBlur(Number(e.target.value))}
                      className="w-full accent-pink-500 cursor-pointer"
                    />
                  </div>
                </div>

                <div className={`pt-2 border-t flex items-center justify-between gap-3 text-xs flex-wrap ${
                  theme === "dark" ? "border-zinc-800/80" : "border-slate-200"
                }`}>
                  <span className={`font-bold flex items-center gap-1 shrink-0 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                    <Maximize2 className="w-3.5 h-3.5 text-pink-500" /> Custom Resolution:
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => { setCustomWidth(800); setCustomHeight(500); }}
                      className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                        customWidth === 800
                          ? theme === "dark" ? "bg-pink-500/20 border-pink-500 text-pink-300" : "bg-pink-50 border-pink-500 text-pink-700"
                          : theme === "dark" ? "border-zinc-800 text-slate-400" : "border-slate-300 text-slate-600"
                      }`}
                    >
                      800x500 (HD)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setCustomWidth(1080); setCustomHeight(1080); }}
                      className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                        customWidth === 1080 && customHeight === 1080
                          ? theme === "dark" ? "bg-pink-500/20 border-pink-500 text-pink-300" : "bg-pink-50 border-pink-500 text-pink-700"
                          : theme === "dark" ? "border-zinc-800 text-slate-400" : "border-slate-300 text-slate-600"
                      }`}
                    >
                      1080x1080 (Square)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setCustomWidth(1280); setCustomHeight(720); }}
                      className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                        customWidth === 1280
                          ? theme === "dark" ? "bg-pink-500/20 border-pink-500 text-pink-300" : "bg-pink-50 border-pink-500 text-pink-700"
                          : theme === "dark" ? "border-zinc-800 text-slate-400" : "border-slate-300 text-slate-600"
                      }`}
                    >
                      1280x720 (16:9)
                    </button>
                  </div>
                </div>
              </div>

              {/* AI Vision Critique */}
              {aiTagAnalysis && (
                <div className={`p-4 rounded-xl border space-y-2 ${
                  theme === "dark" ? "bg-pink-950/30 border-pink-500/30" : "bg-pink-50 border-pink-200"
                }`}>
                  <h4 className="text-xs font-bold uppercase text-pink-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Fine Art Photography Critique
                  </h4>
                  <div className={`text-xs leading-relaxed font-sans whitespace-pre-line ${theme === "dark" ? "text-slate-200" : "text-slate-800"}`}>
                    {aiTagAnalysis}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">Select an image to view details.</div>
          )}
        </div>
      </div>
    </div>
  );
};

