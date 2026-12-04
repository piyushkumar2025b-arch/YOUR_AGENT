import React, { useState, useEffect } from "react";
import {
  Youtube,
  Search,
  Play,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Download,
  Copy,
  Check,
  BookmarkPlus,
  Tv,
  Radio,
  Clock,
  Eye,
  Music,
  Code,
  Cpu,
  Rocket,
  Mic,
  Gamepad2,
  ListVideo,
  FileText,
  Volume2,
  VolumeX,
  Share2,
  Key,
  ShieldCheck,
  SlidersHorizontal,
  ThumbsUp,
  MessageSquare,
  Calendar,
  CheckCircle2,
  Info,
  X
} from "lucide-react";
import { sanitizeHtml } from "../utils/security";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

export interface YouTubeVideoItem {
  id: string;
  title: string;
  channel: string;
  channelId?: string;
  publishedAt?: string;
  duration?: string;
  views?: string;
  viewCount?: string | number;
  likes?: string;
  likeCount?: string | number;
  commentCount?: string | number;
  thumbnail: string;
  description?: string;
  tags?: string[];
}

interface YouTubeSearchPlayerAgentProps {
  apiKey?: string;
  youtubeApiKey?: string;
  selectedModel?: string;
  theme?: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
  onExportNotesFile?: (fileName: string, content: string) => void;
}

// Optional user-provided YouTube Data API v3 Key
export const DEFAULT_YOUTUBE_API_KEY = "";

// Curated Popular Search Presets & Featured Channels
const FEATURED_SEARCH_PRESETS = [
  { name: "🎵 Lofi Focus Beats", query: "Lofi Hip Hop Chill Beats to Study Code" },
  { name: "💻 React 19 Full Course", query: "React 19 Complete Tutorial Modern Web Dev" },
  { name: "🤖 AI & Gemini 2.5", query: "Gemini AI Agent Coding Tutorial" },
  { name: "🎹 Classical Focus", query: "Beethoven Mozart Classical Piano for Studying" },
  { name: "🚀 NASA & Space 4K", query: "NASA Space Live Stream Earth 4K" },
  { name: "🎙️ Tech Podcasts", query: "Silicon Valley Tech Podcast Coding Future" },
  { name: "🎮 Cyberpunk Ambient", query: "Cyberpunk 2077 Night City Ambient Music" },
  { name: "⚡ Python Automation", query: "Python Scripting Project Tutorial" }
];

export const YouTubeSearchPlayerAgent: React.FC<YouTubeSearchPlayerAgentProps> = ({
  apiKey,
  youtubeApiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme = "dark",
  onAddLog,
  onExportNotesFile
}) => {
  // YouTube API Key State & Storage
  const [ytApiKey, setYtApiKey] = useState<string>(() => {
    return youtubeApiKey || localStorage.getItem("yt_agent_api_key") || DEFAULT_YOUTUBE_API_KEY;
  });
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [tempKeyInput, setTempKeyInput] = useState<string>(ytApiKey);
  const [keyTestStatus, setKeyTestStatus] = useState<"idle" | "testing" | "valid" | "invalid">("idle");
  const [keyTestMessage, setKeyTestMessage] = useState<string>("");

  // Search & Video Selection State
  const [searchQuery, setSearchQuery] = useState<string>("Lofi Hip Hop");
  const [searchResults, setSearchResults] = useState<YouTubeVideoItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchOrder, setSearchOrder] = useState<"relevance" | "viewCount" | "date" | "rating">("relevance");
  const [activeTabSub, setActiveTabSub] = useState<"results" | "comments" | "notes">("results");
  
  // Active Video State
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoItem | null>(null);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [isAutoplay, setIsAutoplay] = useState<boolean>(true);
  
  // Comments State
  const [commentsList, setCommentsList] = useState<Array<{ id: string; author: string; authorProfileImageUrl?: string; text: string; likes: number; publishedAt: string }>>([]);
  const [isLoadingComments, setIsLoadingComments] = useState<boolean>(false);
  const [commentsConfigured, setCommentsConfigured] = useState<boolean>(true);

  // AI Transcript & Study Notes State
  const [isGeneratingNotes, setIsGeneratingNotes] = useState<boolean>(false);
  const [aiStudyNotes, setAiStudyNotes] = useState<string>("");
  const [notesError, setNotesError] = useState<string | null>(null);
  const [savedVideos, setSavedVideos] = useState<YouTubeVideoItem[]>([]);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<boolean>(false);

  // Update key if prop changes
  useEffect(() => {
    if (youtubeApiKey && youtubeApiKey !== ytApiKey) {
      setYtApiKey(youtubeApiKey);
      setTempKeyInput(youtubeApiKey);
    }
  }, [youtubeApiKey]);

  // Escape key handler for API Key Modal
  useEffect(() => {
    if (!showKeyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowKeyModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showKeyModal]);

  // Initial search load
  useEffect(() => {
    handleSearchYouTube("Lofi Hip Hop");
  }, []);

  // Fetch comments whenever active video changes
  useEffect(() => {
    if (activeVideo?.id) {
      handleLoadComments(activeVideo.id);
    }
  }, [activeVideo?.id]);

  // API Key Validator & Tester
  const testApiKey = async (keyToTest: string) => {
    const clean = keyToTest.trim();
    if (!clean) {
      setKeyTestStatus("invalid");
      setKeyTestMessage("Please enter a valid API key string.");
      return;
    }
    setKeyTestStatus("testing");
    setKeyTestMessage("");
    try {
      const res = await fetch(`/api/youtube/search?q=test&maxResults=1&key=${encodeURIComponent(clean)}`);
      if (res.ok) {
        setKeyTestStatus("valid");
        setKeyTestMessage("Active! YouTube Data API v3 key verified successfully.");
        if (onAddLog) onAddLog("success", "YouTube Data API v3 key verified successfully.");
      } else {
        const err = await res.json().catch(() => ({}));
        setKeyTestStatus("invalid");
        setKeyTestMessage(err.error || "YouTube API returned an authorization or quota error.");
        if (onAddLog) onAddLog("error", `YouTube key error: ${err.error || "Validation failed"}`);
      }
    } catch (e: any) {
      setKeyTestStatus("invalid");
      setKeyTestMessage(e.message || "Network error testing API key");
    }
  };

  const handleSaveApiKey = () => {
    const clean = tempKeyInput.trim() || DEFAULT_YOUTUBE_API_KEY;
    setYtApiKey(clean);
    localStorage.setItem("yt_agent_api_key", clean);
    setShowKeyModal(false);
    if (onAddLog) onAddLog("info", `Updated YouTube Data API key: ${clean.slice(0, 6)}...${clean.slice(-4)}`);
    // Re-run current search with new key
    handleSearchYouTube();
  };

  // Search YouTube by Name / Title / Query
  const handleSearchYouTube = async (queryToSearch?: string, sortOrder = searchOrder) => {
    const q = (queryToSearch || searchQuery).trim();
    if (!q) return;

    setIsSearching(true);
    setSearchError(null);
    if (onAddLog) onAddLog("agent", `Searching YouTube Data API for: "${q}"...`);

    try {
      // 1. Check if user typed a direct URL or video ID
      const directMatch = q.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/);
      const isVideoId = /^[a-zA-Z0-9_-]{11}$/.test(q);

      if (directMatch || isVideoId) {
        const videoId = directMatch ? directMatch[1] : q;
        try {
          const videoRes = await fetch(`/api/youtube/video?videoId=${encodeURIComponent(videoId)}&key=${encodeURIComponent(ytApiKey)}`);
          if (videoRes.ok) {
            const vidData = await videoRes.json();
            const directVideoItem: YouTubeVideoItem = {
              id: vidData.id,
              title: vidData.title,
              channel: vidData.channel,
              channelId: vidData.channelId,
              publishedAt: vidData.publishedAt,
              duration: vidData.duration,
              views: vidData.views,
              viewCount: vidData.viewCount,
              likes: vidData.likes,
              likeCount: vidData.likeCount,
              commentCount: vidData.commentCount,
              thumbnail: vidData.thumbnail,
              description: vidData.description,
              tags: vidData.tags
            };
            setActiveVideo(directVideoItem);
            setSearchResults((prev) => [directVideoItem, ...prev.filter((v) => v.id !== videoId)]);
            setIsSearching(false);
            if (onAddLog) onAddLog("success", `Loaded verified YouTube video: "${directVideoItem.title}"`);
            return;
          }
        } catch (err) {
          console.warn("Direct video API fetch error:", err);
        }

        const directVideoItem: YouTubeVideoItem = {
          id: videoId,
          title: `YouTube Video (${videoId})`,
          channel: "YouTube Video",
          duration: "Video",
          views: "Direct Link",
          thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          description: `Directly specified YouTube video link: https://www.youtube.com/watch?v=${videoId}`
        };

        try {
          const res = await fetch(`/api/youtube/oembed?videoId=${encodeURIComponent(videoId)}`);
          if (res.ok) {
            const meta = await res.json();
            directVideoItem.title = meta.title || directVideoItem.title;
            directVideoItem.channel = meta.author_name || directVideoItem.channel;
          }
        } catch {}

        setActiveVideo(directVideoItem);
        setSearchResults((prev) => [directVideoItem, ...prev.filter((v) => v.id !== videoId)]);
        setIsSearching(false);
        if (onAddLog) onAddLog("success", `Loaded direct YouTube video: "${directVideoItem.title}"`);
        return;
      }

      // 2. YouTube Data API v3 or live server HTML parser via backend proxy
      let fetchedList: YouTubeVideoItem[] = [];
      try {
        const searchUrl = `/api/youtube/search?q=${encodeURIComponent(q)}&key=${encodeURIComponent(ytApiKey)}&maxResults=25&order=${sortOrder}`;
        const res = await fetch(searchUrl);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.items) && data.items.length > 0) {
            fetchedList = data.items;
            if (onAddLog) onAddLog("success", `YouTube search returned ${fetchedList.length} live videos for "${q}"`);
          }
        }
      } catch (apiErr) {
        console.warn("YouTube API search endpoint error:", apiErr);
      }

      // 3. Fallback public Piped mirror if needed
      if (fetchedList.length === 0) {
        const searchAPIs = [
          `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(q)}&filter=videos`
        ];

        for (const apiEndpoint of searchAPIs) {
          try {
            const res = await fetch(apiEndpoint, { headers: { "Accept": "application/json" } });
            if (res.ok) {
              const data = await res.json();
              const items = Array.isArray(data) ? data : (data?.items || []);
              const apiResults: YouTubeVideoItem[] = items
                .filter((item: any) => item.videoId || item.url?.includes("v="))
                .map((item: any) => {
                  const vidId = item.videoId || item.url?.split("v=")[1]?.split("&")[0];
                  const durSec = item.lengthSeconds || item.duration;
                  let durStr = "HD Video";
                  if (durSec && typeof durSec === "number") {
                    const m = Math.floor(durSec / 60);
                    const s = (durSec % 60).toString().padStart(2, "0");
                    durStr = `${m}:${s}`;
                  } else if (typeof durSec === "string") {
                    durStr = durSec;
                  }
                  const viewsCount = item.viewCount || item.views;
                  let viewsStr = "YouTube Stream";
                  if (viewsCount && typeof viewsCount === "number") {
                    viewsStr = viewsCount > 1000000
                      ? `${(viewsCount / 1000000).toFixed(1)}M views`
                      : `${(viewsCount / 1000).toFixed(0)}K views`;
                  }
                  return {
                    id: vidId,
                    title: item.title || `YouTube Video for ${q}`,
                    channel: item.author || item.uploaderName || item.channelTitle || "YouTube Creator",
                    duration: durStr,
                    views: viewsStr,
                    thumbnail: `https://img.youtube.com/vi/${vidId}/hqdefault.jpg`,
                    description: item.description || item.shortDescription || `Search result for "${q}"`
                  };
                })
                .filter((item: YouTubeVideoItem) => item.id && item.id.length === 11);

              if (apiResults.length > 0) {
                fetchedList = apiResults;
                break;
              }
            }
          } catch {}
        }
      }

      setSearchResults(fetchedList);
      if (fetchedList.length > 0) {
        setActiveVideo(fetchedList[0]);
        if (onAddLog) onAddLog("success", `Found ${fetchedList.length} YouTube videos for "${q}"`);
      } else {
        setSearchError(`No live YouTube videos returned for "${q}". Try another query or add a YouTube Data API v3 key.`);
        if (onAddLog) onAddLog("error", `No live videos returned for "${q}".`);
      }
    } catch (e: any) {
      setSearchError(e?.message || "YouTube search failed. Please retry.");
      if (onAddLog) onAddLog("error", e?.message || "YouTube search failed.");
    } finally {
      setIsSearching(false);
    }
  };

  // Load Real YouTube Top Comments
  const handleLoadComments = async (videoId: string) => {
    setIsLoadingComments(true);
    try {
      const res = await fetch(`/api/youtube/comments?videoId=${encodeURIComponent(videoId)}&key=${encodeURIComponent(ytApiKey)}&maxResults=15`);
      if (res.ok) {
        const data = await res.json();
        setCommentsList(data.comments || []);
        setCommentsConfigured(data.configured !== false);
      } else {
        setCommentsList([]);
      }
    } catch {
      setCommentsList([]);
    } finally {
      setIsLoadingComments(false);
    }
  };

  // Generate AI Video Transcript & Study Notes
  const handleGenerateAiStudyNotes = async () => {
    if (!activeVideo) return;
    setIsGeneratingNotes(true);
    setNotesError(null);
    setActiveTabSub("notes");
    if (onAddLog) onAddLog("agent", `Analyzing YouTube video "${activeVideo.title}" with AI...`);

    try {
      const commentsSummary = commentsList.slice(0, 5).map((c) => `- ${c.author}: ${c.text.slice(0, 120)}`).join("\n");
      const tagsStr = activeVideo.tags?.slice(0, 8).join(", ") || "";

      const prompt = `Analyze this YouTube video lesson:
Title: "${activeVideo.title}"
Channel: "${activeVideo.channel}"
Video ID: ${activeVideo.id}
Views: ${activeVideo.views || "N/A"}
Likes: ${activeVideo.likes || "N/A"}
Duration: ${activeVideo.duration || "N/A"}
Tags: ${tagsStr || "N/A"}
Description Excerpt: ${activeVideo.description?.slice(0, 500) || "N/A"}
Top Viewer Discussions:
${commentsSummary || "No comments loaded"}

Create an authoritative, high-quality HTML study guide containing:
1. An Executive Summary explaining the exact subject matter.
2. Structural Lesson Outline with realistic timestamps (e.g. 00:00, 04:30, 12:15, etc.).
3. 5 Key Knowledge Takeaways.
4. Actionable developer/student takeaways.
5. Community consensus & insights based on viewer feedback.
Return pure clean HTML with inline styling suitable for dark or light themes, without markdown enclosing blocks.`;

      const aiRes = await fetchWithAuth(
        "/api/openrouter/chat",
        {
          method: "POST",
          body: JSON.stringify({
            model: selectedModel,
            messages: [
              { role: "system", content: "You are an elite educational researcher AI. Generate comprehensive, beautifully formatted HTML study notes for YouTube lectures and videos." },
              { role: "user", content: prompt }
            ],
            temperature: 0.3
          })
        },
        apiKey
      );

      if (!aiRes.ok) {
        const { message } = await extractApiErrorMessage(aiRes, `AI study notes failed (${aiRes.status})`);
        throw new Error(message);
      }

      const aiData = await aiRes.json();
      let text = aiData.choices?.[0]?.message?.content || "";
      text = text.replace(/```html/gi, "").replace(/```/g, "").trim();
      if (!text) throw new Error("AI returned empty study notes.");

      setAiStudyNotes(text);
      if (onExportNotesFile) {
        const filename = `youtube_notes_${activeVideo.id}.html`;
        onExportNotesFile(filename, text);
      }
      if (onAddLog) onAddLog("success", `Generated AI study notes for "${activeVideo.title}"!`);
    } catch (err: any) {
      const msg = err?.message || "Unable to synthesize AI study notes right now.";
      setNotesError(msg);
      if (onAddLog) onAddLog("error", `Notes generation error: ${msg}`);
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleCopyVideoUrl = () => {
    if (!activeVideo) return;
    const url = `https://www.youtube.com/watch?v=${activeVideo.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    if (onAddLog) onAddLog("info", `Copied YouTube URL to clipboard: ${url}`);
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(ytApiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleToggleBookmark = (video: YouTubeVideoItem) => {
    setSavedVideos((prev) => {
      const exists = prev.some((v) => v.id === video.id);
      if (exists) return prev.filter((v) => v.id !== video.id);
      return [...prev, video];
    });
  };

  const embedParams = activeVideo
    ? new URLSearchParams({
        autoplay: isAutoplay ? "1" : "0",
        loop: isLooping ? "1" : "0",
        playlist: isLooping ? activeVideo.id : "",
        rel: "0",
        modestbranding: "1"
      }).toString()
    : "";

  const embedUrl = activeVideo ? `https://www.youtube-nocookie.com/embed/${activeVideo.id}?${embedParams}` : "";

  const isDark = theme === "dark";
  const cardCls = isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200";
  const subCardCls = isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200";
  const btnMutedCls = isDark
    ? "bg-zinc-800 hover:bg-zinc-700 text-slate-200 border-zinc-700/80"
    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300";

  return (
    <div className={`h-full w-full flex-1 flex flex-col p-4 md:p-6 overflow-y-auto transition-colors ${
      isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Top Header Bar */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 border-b pb-4 ${
        isDark ? "border-zinc-800" : "border-slate-200"
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-2xl bg-rose-600 text-white shadow-md shrink-0">
            <Youtube className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold tracking-tight">YouTube Search, Live Player & AI Study Studio</h2>

              {/* API Key Status Pill */}
              <button
                onClick={() => {
                  setTempKeyInput(ytApiKey);
                  setKeyTestStatus("idle");
                  setKeyTestMessage("");
                  setShowKeyModal(true);
                }}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-full flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border ${
                  ytApiKey
                    ? isDark
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    : isDark
                      ? "bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25"
                      : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                }`}
                title="Click to configure optional YouTube Data API v3 Key"
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${ytApiKey ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                <Key className="w-3 h-3" />
                {ytApiKey ? (
                  <>
                    <span>YouTube API v3 Active</span>
                    <span className="font-mono text-[10px] opacity-80">({ytApiKey.slice(0, 4)}...{ytApiKey.slice(-4)})</span>
                  </>
                ) : (
                  <span>Live HTML Search (Optional Key)</span>
                )}
              </button>
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Real-time YouTube search, embed playback, and Gemini AI study guide synthesis
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              setTempKeyInput(ytApiKey);
              setKeyTestStatus("idle");
              setKeyTestMessage("");
              setShowKeyModal(true);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${btnMutedCls}`}
          >
            <Key className="w-3.5 h-3.5 text-amber-500" />
            <span>API Key</span>
          </button>

          <button
            onClick={handleCopyVideoUrl}
            disabled={!activeVideo}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border disabled:opacity-50 disabled:cursor-not-allowed ${btnMutedCls}`}
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5 text-rose-500" />}
            {copiedLink ? "Link Copied!" : "Share Link"}
          </button>

          {activeVideo && (
            <a
              href={`https://www.youtube.com/watch?v=${activeVideo.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open YouTube
            </a>
          )}
        </div>
      </div>

      {/* API Key Modal / Dialog */}
      {showKeyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="YouTube Data API Key Configuration"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowKeyModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className={`border rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 ${
            isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
          }`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-500">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm">YouTube Data API v3 Key Configuration</h3>
                  <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    Optional: enables official API quotas, exact likes, and viewer comments
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowKeyModal(false)}
                className={`p-1.5 rounded-lg cursor-pointer ${isDark ? "hover:bg-zinc-800 text-slate-400 hover:text-white" : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  Your API Key
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={tempKeyInput}
                    onChange={(e) => {
                      setTempKeyInput(e.target.value);
                      setKeyTestStatus("idle");
                    }}
                    placeholder="AIzaSy..."
                    className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-rose-500 ${
                      isDark ? "bg-zinc-950 border-zinc-700 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleCopyApiKey}
                    className={`absolute right-2.5 p-1 cursor-pointer ${isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    title="Copy Key"
                  >
                    {copiedKey ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {keyTestStatus !== "idle" && (
                <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 border ${
                  keyTestStatus === "valid"
                    ? isDark ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : keyTestStatus === "invalid"
                    ? isDark ? "bg-rose-950/50 border-rose-500/40 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-800"
                    : isDark ? "bg-blue-950/50 border-blue-500/40 text-blue-300" : "bg-blue-50 border-blue-200 text-blue-800"
                }`}>
                  {keyTestStatus === "valid" && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  {keyTestStatus === "invalid" && <Info className="w-4 h-4 text-rose-500 shrink-0" />}
                  {keyTestStatus === "testing" && <RefreshCw className="w-4 h-4 text-blue-500 animate-spin shrink-0" />}
                  <span>{keyTestMessage || (keyTestStatus === "testing" ? "Testing key against YouTube Data API v3..." : "")}</span>
                </div>
              )}

              <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${subCardCls} ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                <div className={`flex items-center gap-1.5 font-bold ${tempKeyInput.trim() ? "text-emerald-500" : "text-amber-500"}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{tempKeyInput.trim() ? "Custom Key Entered" : "Using Server Live Search (Keyless Mode)"}</span>
                </div>
                <p>
                  Live video search works out of the box. Adding a YouTube Data API v3 key also unlocks viewer comment threads and detailed like counts.
                </p>
              </div>
            </div>

            <div className={`flex items-center justify-between pt-2 border-t ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
              <button
                type="button"
                onClick={() => {
                  setTempKeyInput("");
                  setKeyTestStatus("idle");
                  setKeyTestMessage("");
                }}
                className={`text-[11px] underline cursor-pointer ${isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"}`}
              >
                Clear Key
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => testApiKey(tempKeyInput)}
                  disabled={keyTestStatus === "testing"}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 border ${btnMutedCls}`}
                >
                  {keyTestStatus === "testing" ? "Testing..." : "Test Key"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveApiKey}
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer shadow-md"
                >
                  Save & Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main YouTube Search Bar & Preset Chips */}
      <div className={`p-4 rounded-3xl border space-y-3 mb-6 shadow-sm ${cardCls}`}>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchYouTube()}
              placeholder="Search YouTube by title, channel, topic, or paste video URL..."
              className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border text-xs focus:outline-none focus:border-rose-500 font-medium ${
                isDark ? "bg-zinc-950 border-zinc-800 text-white placeholder-slate-500" : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
              }`}
            />
          </div>

          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-2 border rounded-2xl text-xs ${subCardCls} ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={searchOrder}
                onChange={(e) => {
                  const order = e.target.value as any;
                  setSearchOrder(order);
                  handleSearchYouTube(searchQuery, order);
                }}
                className={`bg-transparent text-xs focus:outline-none cursor-pointer ${isDark ? "text-slate-200" : "text-slate-800"}`}
              >
                <option value="relevance" className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-900"}>Relevance</option>
                <option value="viewCount" className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-900"}>Most Viewed</option>
                <option value="date" className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-900"}>Newest First</option>
                <option value="rating" className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-900"}>Top Rated</option>
              </select>
            </div>

            <button
              onClick={() => handleSearchYouTube()}
              disabled={isSearching || !searchQuery.trim()}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50 transition-all shrink-0"
            >
              <Search className={`w-3.5 h-3.5 ${isSearching ? "animate-spin" : ""}`} />
              {isSearching ? "Searching..." : "Search"}
            </button>
          </div>
        </div>

        {/* Preset Topic Search Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 mr-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            Top Topics:
          </span>
          {FEATURED_SEARCH_PRESETS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSearchQuery(preset.query);
                handleSearchYouTube(preset.query);
              }}
              className={`px-3 py-1 rounded-xl border hover:border-rose-500/50 text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                isDark
                  ? "bg-zinc-950 hover:bg-zinc-800 border-zinc-800 text-slate-300"
                  : "bg-slate-50 hover:bg-rose-50 border-slate-200 text-slate-700"
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left Player Screen + Right Search Results / Comments / AI Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Columns: Embedded Player & Video Info */}
        <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
          <div className={`border rounded-3xl overflow-hidden shadow-lg relative flex flex-col ${cardCls}`}>
            {activeVideo ? (
              <>
                <div className="aspect-video w-full bg-black relative">
                  <iframe
                    src={embedUrl}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="w-full h-full border-none"
                  />
                </div>

                {/* Video Controls & Info Bar */}
                <div className={`p-4 border-t space-y-3 ${subCardCls}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-extrabold leading-snug">{activeVideo.title}</h3>
                      <div className={`flex items-center gap-2 flex-wrap text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                        <span className="text-rose-500 font-bold">{activeVideo.channel}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 opacity-70" />
                          {activeVideo.duration || "Video"}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3 opacity-70" />
                          {activeVideo.views || "Stream"}
                        </span>
                        {activeVideo.likes && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-emerald-500">
                              <ThumbsUp className="w-3 h-3" />
                              {activeVideo.likes}
                            </span>
                          </>
                        )}
                        {activeVideo.commentCount && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" />
                              {Number(activeVideo.commentCount).toLocaleString()} comments
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleBookmark(activeVideo)}
                      className={`p-2 rounded-xl border transition-all cursor-pointer shrink-0 ${
                        savedVideos.some((v) => v.id === activeVideo.id)
                          ? "bg-rose-600 text-white border-rose-500"
                          : isDark
                            ? "bg-zinc-900 border-zinc-800 text-slate-400 hover:text-white"
                            : "bg-white border-slate-200 text-slate-600 hover:text-slate-900"
                      }`}
                      title="Bookmark Video"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  </div>

                  {activeVideo.tags && activeVideo.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {activeVideo.tags.slice(0, 5).map((t, idx) => (
                        <span key={idx} className={`px-2 py-0.5 rounded-md border text-[10px] shrink-0 font-mono ${
                          isDark ? "bg-zinc-900 border-zinc-800 text-slate-400" : "bg-white border-slate-200 text-slate-600"
                        }`}>
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className={`flex items-center justify-between pt-2 border-t text-xs flex-wrap gap-2 ${isDark ? "border-zinc-800/80" : "border-slate-200"}`}>
                    <div className="flex items-center gap-4">
                      <label className={`flex items-center gap-1.5 cursor-pointer font-bold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                        <input
                          type="checkbox"
                          checked={isLooping}
                          onChange={(e) => setIsLooping(e.target.checked)}
                          className="rounded accent-rose-500"
                        />
                        <span>Loop Video</span>
                      </label>

                      <label className={`flex items-center gap-1.5 cursor-pointer font-bold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                        <input
                          type="checkbox"
                          checked={isAutoplay}
                          onChange={(e) => setIsAutoplay(e.target.checked)}
                          className="rounded accent-rose-500"
                        />
                        <span>Autoplay</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setActiveTabSub("comments")}
                        className={`px-3 py-1.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                          isDark ? "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-slate-300" : "bg-white hover:bg-slate-100 border-slate-200 text-slate-700"
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-rose-500" />
                        <span>Top Comments ({commentsList.length})</span>
                      </button>

                      <button
                        onClick={handleGenerateAiStudyNotes}
                        disabled={isGeneratingNotes}
                        className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 hover:from-rose-500 hover:to-purple-500 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${isGeneratingNotes ? "animate-spin" : ""}`} />
                        {isGeneratingNotes ? "Synthesizing..." : "AI Study Notes"}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className={`aspect-video w-full flex flex-col items-center justify-center p-8 text-center gap-3 ${subCardCls}`}>
                {isSearching ? (
                  <>
                    <RefreshCw className="w-8 h-8 text-rose-500 animate-spin" />
                    <p className="text-xs font-semibold">Searching live YouTube videos...</p>
                  </>
                ) : (
                  <>
                    <Youtube className="w-10 h-10 text-rose-500/70" />
                    <p className="text-xs font-semibold max-w-sm">
                      {searchError || "Search for a video topic or paste a YouTube URL above to begin playback."}
                    </p>
                    <button
                      onClick={() => handleSearchYouTube()}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Retry Search
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* AI Study Notes Output Box */}
          {(aiStudyNotes || notesError) && (
            <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardCls}`}>
              <div className={`flex items-center justify-between border-b pb-2 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <span className="text-xs font-bold text-rose-500 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  <span>AI Video Study Notes & Outline</span>
                </span>
                {aiStudyNotes && activeVideo && (
                  <button
                    onClick={() => {
                      const filename = `youtube_notes_${activeVideo.id}.html`;
                      if (onExportNotesFile) onExportNotesFile(filename, aiStudyNotes);
                    }}
                    className={`text-xs flex items-center gap-1 underline cursor-pointer ${isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"}`}
                  >
                    <Download className="w-3 h-3 text-emerald-500" /> Save to Workspace
                  </button>
                )}
              </div>

              {notesError ? (
                <div className={`p-3 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                  isDark ? "bg-rose-950/40 border-rose-500/40 text-rose-200" : "bg-rose-50 border-rose-200 text-rose-800"
                }`}>
                  <span>{notesError}</span>
                  <button
                    onClick={handleGenerateAiStudyNotes}
                    disabled={isGeneratingNotes}
                    className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <div
                  className={`prose prose-sm max-h-72 overflow-y-auto p-3.5 rounded-2xl border text-xs leading-relaxed ${
                    isDark ? "prose-invert bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiStudyNotes) }}
                />
              )}
            </div>
          )}
        </div>

        {/* Right 5 Columns: Interactive Search Results / Comments Tabs */}
        <div className="lg:col-span-5 flex flex-col gap-3 min-w-0">
          <div className={`flex items-center justify-between border-b pb-2 gap-2 flex-wrap ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                onClick={() => setActiveTabSub("results")}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeTabSub === "results"
                    ? "bg-rose-600 text-white shadow-sm"
                    : isDark ? "bg-zinc-900 text-slate-400 hover:text-white" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
                }`}
              >
                <ListVideo className="w-3.5 h-3.5" />
                <span>Search ({searchResults.length})</span>
              </button>

              <button
                onClick={() => setActiveTabSub("comments")}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeTabSub === "comments"
                    ? "bg-rose-600 text-white shadow-sm"
                    : isDark ? "bg-zinc-900 text-slate-400 hover:text-white" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Comments ({commentsList.length})</span>
              </button>

              {(aiStudyNotes || notesError) && (
                <button
                  onClick={() => setActiveTabSub("notes")}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeTabSub === "notes"
                      ? "bg-rose-600 text-white shadow-sm"
                      : isDark ? "bg-zinc-900 text-slate-400 hover:text-white" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Notes</span>
                </button>
              )}
            </div>

            <span className="text-[10px] font-mono text-slate-500">Live Search</span>
          </div>

          {/* VIEW: Search Results */}
          {activeTabSub === "results" && (
            <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
              {searchError && searchResults.length === 0 ? (
                <div className={`p-6 rounded-2xl border text-center space-y-3 text-xs ${cardCls}`}>
                  <p className={isDark ? "text-rose-300" : "text-rose-700"}>{searchError}</p>
                  <button
                    onClick={() => handleSearchYouTube()}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  >
                    Retry Search
                  </button>
                </div>
              ) : (
                searchResults.map((video) => {
                  const isSelected = activeVideo?.id === video.id;
                  return (
                    <div
                      key={video.id}
                      onClick={() => setActiveVideo(video)}
                      className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex gap-3 group ${
                        isSelected
                          ? isDark
                            ? "bg-rose-950/40 border-rose-500/60 ring-1 ring-rose-500/40 shadow-lg"
                            : "bg-rose-50 border-rose-400 ring-1 ring-rose-300 shadow-sm"
                          : isDark
                            ? "bg-zinc-900 border-zinc-800 hover:border-slate-700"
                            : "bg-white border-slate-200 hover:border-rose-300"
                      }`}
                    >
                      <div className="relative w-28 aspect-video rounded-xl overflow-hidden bg-black shrink-0 border border-zinc-800">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-6 h-6 text-white fill-white" />
                        </div>
                        {video.duration && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-mono font-bold text-white">
                            {video.duration}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                        <div>
                          <h4 className={`text-xs font-bold line-clamp-2 leading-tight transition-colors ${
                            isDark ? "text-white group-hover:text-rose-300" : "text-slate-900 group-hover:text-rose-600"
                          }`}>
                            {video.title}
                          </h4>
                          <p className={`text-[11px] font-medium mt-1 truncate ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            {video.channel}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-1">
                          <span className="flex items-center gap-1.5">
                            <span>{video.views || "YouTube"}</span>
                            {video.likes && <span className="text-emerald-500 font-medium">• {video.likes}</span>}
                          </span>
                          {isSelected && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-extrabold uppercase text-[8px] animate-pulse">
                              PLAYING
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* VIEW: Top Comments */}
          {activeTabSub === "comments" && (
            <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
              {isLoadingComments ? (
                <div className={`p-8 text-center text-xs flex flex-col items-center gap-2 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  <RefreshCw className="w-5 h-5 animate-spin text-rose-500" />
                  <span>Loading top YouTube viewer comments...</span>
                </div>
              ) : commentsList.length === 0 ? (
                <div className={`p-6 text-center text-xs border rounded-2xl space-y-2 ${cardCls} ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  <p>
                    {!commentsConfigured
                      ? "Configure a YouTube Data API v3 Key to load live viewer comment threads."
                      : "No public comments returned for this video or comments are disabled."}
                  </p>
                  {!commentsConfigured && (
                    <button
                      onClick={() => {
                        setTempKeyInput(ytApiKey);
                        setShowKeyModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer"
                    >
                      Configure API Key
                    </button>
                  )}
                </div>
              ) : (
                commentsList.map((comment) => (
                  <div key={comment.id} className={`p-3 rounded-2xl border text-xs space-y-1.5 ${cardCls}`}>
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        {comment.authorProfileImageUrl ? (
                          <img src={comment.authorProfileImageUrl} alt={comment.author} className="w-5 h-5 rounded-full" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-rose-600/20 text-rose-500 flex items-center justify-center font-bold text-[9px] shrink-0">
                            {comment.author.charAt(1) || "U"}
                          </div>
                        )}
                        <span className="font-bold truncate max-w-40">{comment.author}</span>
                      </div>
                      <div className={`flex items-center gap-1 text-[10px] font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                        <ThumbsUp className="w-3 h-3 text-emerald-500" />
                        <span>{comment.likes}</span>
                      </div>
                    </div>
                    <div
                      className={`text-[11px] leading-relaxed break-words ${isDark ? "text-slate-300" : "text-slate-700"}`}
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(comment.text) }}
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* VIEW: Notes view in sidebar if selected */}
          {activeTabSub === "notes" && (
            <div className="max-h-[650px] overflow-y-auto pr-1">
              {notesError ? (
                <div className={`p-5 rounded-2xl border text-xs space-y-2 ${cardCls}`}>
                  <p className={isDark ? "text-rose-300" : "text-rose-700"}>{notesError}</p>
                  <button
                    onClick={handleGenerateAiStudyNotes}
                    disabled={isGeneratingNotes}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    Retry Notes
                  </button>
                </div>
              ) : (
                <div
                  className={`prose prose-sm p-3.5 rounded-2xl border text-xs leading-relaxed ${
                    isDark ? "prose-invert bg-zinc-900 border-zinc-800" : "bg-white border-slate-200 text-slate-800"
                  }`}
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiStudyNotes) }}
                />
              )}
            </div>
          )}

          {/* Bookmarked Videos */}
          {savedVideos.length > 0 && (
            <div className={`pt-3 border-t space-y-2 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
              <span className={`text-xs font-bold uppercase tracking-wider block ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Bookmarked Playlist ({savedVideos.length})
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {savedVideos.map((sv) => (
                  <button
                    key={sv.id}
                    onClick={() => setActiveVideo(sv)}
                    className={`px-2.5 py-1.5 rounded-xl border hover:border-rose-500 text-[11px] font-bold shrink-0 truncate max-w-40 flex items-center gap-1 cursor-pointer ${
                      isDark ? "bg-zinc-900 border-zinc-800 text-slate-200" : "bg-white border-slate-200 text-slate-800"
                    }`}
                  >
                    <Play className="w-3 h-3 text-rose-500 fill-rose-500 shrink-0" />
                    <span className="truncate">{sv.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
