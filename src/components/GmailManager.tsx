import React, { useState, useEffect, useCallback } from "react";
import {
  Mail,
  Paperclip,
  Download,
  Send,
  Search,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Inbox,
  SendHorizontal,
  File,
  X,
  Plus,
  RefreshCw,
  LogOut,
  AlertCircle,
  KeyRound,
  Check,
  ShieldCheck
} from "lucide-react";
import {
  googleSignIn,
  listEmails,
  sendEmail,
  getAttachmentData,
  GmailMessageSummary,
  GmailAttachmentInfo
} from "../gmailService";
import { sanitizeHtml } from "../utils/security";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface GmailManagerProps {
  theme: "light" | "dark";
  apiKey?: string;
  onGoogleSignIn?: () => Promise<any>;
  userEmail?: string;
  accessToken?: string;
  onTokenUpdate?: (token: string, user: any) => void;
}

export const GmailManager: React.FC<GmailManagerProps> = ({
  theme,
  apiKey,
  onGoogleSignIn,
  userEmail = "",
  accessToken: propToken = "",
  onTokenUpdate
}) => {
  // Auth & Token State
  const [currentToken, setCurrentToken] = useState<string>(propToken);
  const [currentUserEmail, setCurrentUserEmail] = useState<string>(userEmail);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [manualTokenInput, setManualTokenInput] = useState<string>("");
  const [showManualToken, setShowManualToken] = useState<boolean>(false);
  const [showGcpGuide, setShowGcpGuide] = useState<boolean>(false);

  // Email Data State - REAL ONLY, NO MOCK DATA
  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<GmailMessageSummary | null>(null);
  const [isLoadingEmails, setIsLoadingEmails] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedFolder, setSelectedFolder] = useState<"inbox" | "sent">("inbox");
  const [onlyAttachmentsFilter, setOnlyAttachmentsFilter] = useState<boolean>(false);

  // Attachment Downloading State
  const [downloadingAttId, setDownloadingAttId] = useState<string | null>(null);

  // Compose Modal State
  const [isComposing, setIsComposing] = useState<boolean>(false);
  const [composeTo, setComposeTo] = useState<string>("");
  const [composeSubject, setComposeSubject] = useState<string>("");
  const [composeBody, setComposeBody] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendStatus, setSendStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // AI Reply State
  const [aiReplying, setAiReplying] = useState<boolean>(false);
  const isDark = theme !== "light";

  // Escape key to dismiss compose modal
  useEffect(() => {
    if (!isComposing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsComposing(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isComposing]);

  // Update current token if props update
  useEffect(() => {
    if (propToken) {
      setCurrentToken(propToken);
    }
  }, [propToken]);

  useEffect(() => {
    if (userEmail) {
      setCurrentUserEmail(userEmail);
    }
  }, [userEmail]);

  // Load real emails from Gmail API
  const loadRealEmails = useCallback(async (tokenToUse: string, query: string = "") => {
    if (!tokenToUse) return;
    setIsLoadingEmails(true);
    setFetchError(null);

    try {
      // Build search query for folder
      let fullQuery = query;
      if (selectedFolder === "sent") {
        fullQuery = fullQuery ? `in:sent ${fullQuery}` : "in:sent";
      }

      let tokenToFetch = tokenToUse;
      // Refresh token if it may have expired (tokens last ~3600s; refresh if stored >50min ago)
      const tokenTimestamp = Number(localStorage.getItem("gmail_token_timestamp") || 0);
      if (Date.now() - tokenTimestamp > 50 * 60 * 1000) {
        try {
          const refreshed = await import("../gmailService").then(m => m.googleSignIn());
          if (refreshed?.accessToken) {
            tokenToFetch = refreshed.accessToken;
            setCurrentToken(tokenToFetch);
            localStorage.setItem("gmail_token_timestamp", String(Date.now()));
          }
        } catch {
          // silent — use existing token and let the API call surface the real error
        }
      }
      const fetched = await listEmails(tokenToFetch, fullQuery);
      setEmails(fetched);
      if (fetched.length > 0) {
        setSelectedEmail(prev => {
          if (prev && fetched.some(m => m.id === prev.id)) {
            return fetched.find(m => m.id === prev.id) || fetched[0];
          }
          return fetched[0];
        });
      } else {
        setSelectedEmail(null);
      }
    } catch (err: any) {
      console.error("Error fetching real Gmail emails:", err);
      const msg = err?.message || "Failed to fetch emails from Gmail API.";
      if (msg.includes("401") || msg.includes("UNAUTHENTICATED") || msg.includes("invalid_token")) {
        setFetchError("Google session expired or unauthorized. Please click 'Sign In with Gmail' to connect.");
        setCurrentToken("");
      } else {
        setFetchError(msg);
      }
    } finally {
      setIsLoadingEmails(false);
    }
  }, [selectedFolder]);

  // Auto fetch emails whenever token or folder changes
  useEffect(() => {
    if (currentToken) {
      loadRealEmails(currentToken, searchQuery);
    }
  }, [currentToken, selectedFolder, loadRealEmails]);

  // Trigger Google Sign In
  const handleSignIn = async () => {
    setIsConnecting(true);
    setFetchError(null);
    try {
      const signInFn = onGoogleSignIn || googleSignIn;
      const res = await signInFn();
      if (res && res.accessToken) {
        setCurrentToken(res.accessToken);
        if (res.user?.email) {
          setCurrentUserEmail(res.user.email);
        }
        if (onTokenUpdate) {
          onTokenUpdate(res.accessToken, res.user);
        }
        // Immediately load real inbox
        await loadRealEmails(res.accessToken, searchQuery);
      }
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      if (errMsg.includes("api-key-not-valid") || errMsg.includes("synchronizing")) {
        console.warn("Sign in pending API key synchronization:", errMsg);
        setFetchError("Google Authentication API key is synchronizing. Please try again or paste a Google OAuth Access Token directly below.");
        setShowManualToken(true);
      } else {
        console.error("Sign in failed:", err);
      }
      if (errMsg.includes("403") || errMsg.includes("access_denied") || errMsg.includes("verification process")) {
        setFetchError("Google OAuth 403: The Google Cloud app is currently in 'Testing Mode'. To allow any Google user, Publish the App in Google Cloud Console, or paste a Google Access Token directly below.");
        setShowGcpGuide(true);
        setShowManualToken(true);
      } else {
        setFetchError(errMsg || "Sign in failed. Please ensure popups are allowed.");
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleManualTokenConnect = async () => {
    if (!manualTokenInput.trim()) return;
    const cleanToken = manualTokenInput.trim();
    setIsConnecting(true);
    setFetchError(null);
    try {
      setCurrentToken(cleanToken);
      setCurrentUserEmail("Authorized Google User");
      if (onTokenUpdate) {
        onTokenUpdate(cleanToken, { email: "Authorized Google User" });
      }
      await loadRealEmails(cleanToken, searchQuery);
    } catch (err: any) {
      setFetchError(`Manual Token Connection Error: ${err?.message || "Invalid or expired token"}`);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setCurrentToken("");
    setEmails([]);
    setSelectedEmail(null);
    setFetchError(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentToken) {
      loadRealEmails(currentToken, searchQuery);
    }
  };

  // Real Attachment Downloader
  const handleDownloadAttachment = async (attachment: GmailAttachmentInfo) => {
    if (!selectedEmail || !currentToken || !attachment.attachmentId) {
      setSendStatus({ type: "error", message: "Attachment ID unavailable or expired." });
      return;
    }

    setDownloadingAttId(attachment.id);
    try {
      const result = await getAttachmentData(currentToken, selectedEmail.id, attachment.attachmentId);
      if (!result || !result.data) {
        throw new Error("No data returned for attachment");
      }

      // Convert base64url string to Blob
      const base64 = result.data.replace(/-/g, "+").replace(/_/g, "/");
      const binaryStr = atob(base64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: attachment.mimeType || "application/octet-stream" });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = attachment.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
      setSendStatus({ type: "success", message: `Downloaded ${attachment.filename}` });
    } catch (err: any) {
      console.warn("Failed to download attachment:", err);
      setSendStatus({ type: "error", message: `Failed to download attachment: ${err?.message || "Error"}` });
    } finally {
      setDownloadingAttId(null);
    }
  };

  // Real Send Email
  const handleSendEmail = async () => {
    if (!composeTo.trim()) {
      setSendStatus({ type: "error", message: "Recipient email is required." });
      return;
    }
    if (!composeSubject.trim()) {
      setSendStatus({ type: "error", message: "Subject is required." });
      return;
    }
    if (!currentToken) {
      setSendStatus({ type: "error", message: "You must be signed in with Gmail to send emails." });
      return;
    }

    setIsSending(true);
    setSendStatus(null);

    try {
      await sendEmail(currentToken, composeTo.trim(), composeSubject.trim(), composeBody);
      setSendStatus({ type: "success", message: "Email sent successfully via Gmail API!" });
      setTimeout(() => {
        setIsComposing(false);
        setComposeTo("");
        setComposeSubject("");
        setComposeBody("");
        setSendStatus(null);
        // Refresh sent items if viewing sent
        if (selectedFolder === "sent") {
          loadRealEmails(currentToken, searchQuery);
        }
      }, 1200);
    } catch (err: any) {
      console.error("Failed to send email:", err);
      setSendStatus({ type: "error", message: err?.message || "Failed to send email via Gmail API." });
    } finally {
      setIsSending(false);
    }
  };

  // Generate AI Reply using Gemini API
  const handleGenerateAIReply = async () => {
    if (!selectedEmail) return;
    setAiReplying(true);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: "You are an executive AI assistant. Draft a concise, professional reply to the following email."
            },
            {
              role: "user",
              content: `Original Subject: ${selectedEmail.subject}\nFrom: ${selectedEmail.from}\nBody: ${selectedEmail.body}`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI Reply service unavailable");
        throw new Error(errMsg);
      }

      const json = await res.json();
      const replyText = json.choices?.[0]?.message?.content || "";
      setIsComposing(true);
      setComposeTo(extractEmailAddress(selectedEmail.from));
      setComposeSubject(`Re: ${selectedEmail.subject.replace(/^Re:\s*/i, "")}`);
      setComposeBody(replyText);
    } catch (err: any) {
      setSendStatus({
        type: "error",
        message: `AI Reply Error: ${err?.message || "Failed to reach AI provider."}`
      });
    } finally {
      setAiReplying(false);
    }
  };

  // Helper to parse email address from "Name <email@domain.com>"
  const extractEmailAddress = (fromHeader: string): string => {
    const match = fromHeader.match(/<([^>]+)>/);
    return match ? match[1] : fromHeader;
  };

  // Filtered list
  const filteredEmails = emails.filter(e => {
    if (onlyAttachmentsFilter) {
      return e.attachments && e.attachments.length > 0;
    }
    return true;
  });

  return (
    <div className={`h-full w-full flex-1 flex flex-col overflow-hidden ${isDark ? "bg-[#0d0e12] text-zinc-100" : "bg-slate-50 text-slate-800"}`}>
      {/* TOP HEADER */}
      <div className={`p-3 sm:p-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
        isDark ? "border-zinc-800 bg-zinc-900/90" : "border-slate-200 bg-white"
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-rose-500/10 text-rose-500 rounded-2xl border border-rose-500/20 shadow-sm shrink-0">
            <Mail className="w-5 h-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold tracking-tight flex flex-wrap items-center gap-2">
              Gmail Inbox & Workspace Hub
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1 ${
                isDark ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}>
                <ShieldCheck className="w-3 h-3" /> Live OAuth 2.0
              </span>
            </h2>
            <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-600"}`}>Direct integration with official Google Gmail REST API — 100% Real Inbox & Real Attachments</p>
          </div>
        </div>

        {/* AUTH CONTROLS */}
        <div className="flex items-center gap-2 flex-wrap">
          {currentToken ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold ${
                isDark ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-emerald-50 border-emerald-200 text-emerald-700"
              }`}>
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isDark ? "text-emerald-400" : "text-emerald-600"}`} />
                <span className="truncate max-w-[180px] sm:max-w-[220px]">{currentUserEmail || "Connected User"}</span>
              </div>

              <button
                onClick={() => loadRealEmails(currentToken, searchQuery)}
                disabled={isLoadingEmails}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  isDark ? "bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700" : "bg-white hover:bg-slate-100 text-slate-800 border-slate-300"
                }`}
                title="Refresh Gmail inbox"
                aria-label="Refresh Gmail inbox"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingEmails ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                onClick={handleDisconnect}
                className={`p-1.5 rounded-xl text-xs transition-all cursor-pointer border ${
                  isDark ? "bg-zinc-800 border-zinc-700 hover:bg-rose-500/20 hover:text-rose-400 text-zinc-400" : "bg-white border-slate-300 hover:bg-rose-50 hover:text-rose-600 text-slate-600"
                }`}
                title="Disconnect Google Account"
                aria-label="Disconnect Google Account"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              disabled={isConnecting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/20 flex items-center gap-2 cursor-pointer border border-rose-400/30"
            >
              <svg className="w-4 h-4 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isConnecting ? "Connecting Google Account..." : "Sign in with Gmail"}</span>
            </button>
          )}

          <button
            onClick={() => setIsComposing(true)}
            disabled={!currentToken}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Compose</span>
          </button>
        </div>
      </div>

      {/* ERROR NOTICE */}
      {fetchError && (
        <div className={`bg-rose-500/10 border-b border-rose-500/20 p-3 px-4 sm:px-5 flex flex-wrap items-center justify-between gap-2 text-xs ${isDark ? "text-rose-400" : "text-rose-700"}`}>
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="break-words">{fetchError}</span>
          </div>
          <button
            onClick={handleSignIn}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-500 cursor-pointer shrink-0"
          >
            Authenticate
          </button>
        </div>
      )}

      {/* MAIN VIEW GRID */}
      {!currentToken ? (
        /* SIGN IN PROMPT STATE */
        <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 text-center space-y-5 overflow-y-auto max-w-xl w-full mx-auto">
          <div className="p-4 rounded-3xl bg-rose-500/10 text-rose-500 border border-rose-500/20 shadow-xl">
            <KeyRound className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h3 className={`text-lg font-bold ${isDark ? "text-white" : "text-slate-900"}`}>Connect Your Google Gmail Account</h3>
            <p className={`text-xs leading-relaxed max-w-md mx-auto ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Authenticate via Google OAuth to access real inbox emails, read bodies, download attachments, and send emails directly.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={handleSignIn}
              disabled={isConnecting}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white text-xs font-bold transition-all shadow-xl shadow-rose-600/30 flex items-center gap-2.5 cursor-pointer border border-rose-400/30"
            >
              <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isConnecting ? "Connecting Google..." : "Sign in with Google"}</span>
            </button>

            <button
              onClick={() => setShowManualToken(!showManualToken)}
              className={`px-4 py-3 rounded-2xl text-xs font-semibold transition-all border cursor-pointer flex items-center gap-2 ${
                isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border-zinc-700" : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-xs"
              }`}
            >
              <KeyRound className="w-4 h-4 text-amber-500" />
              <span>Paste Access Token</span>
            </button>
          </div>

          {/* MANUAL TOKEN EXPANDABLE INPUT */}
          {showManualToken && (
            <div className={`w-full border rounded-2xl p-4 text-left space-y-3 shadow-2xl mt-2 animate-fadeIn ${
              isDark ? "bg-zinc-900/90 border-amber-500/30" : "bg-white border-amber-300"
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? "text-amber-400" : "text-amber-700"}`}>
                  <ShieldCheck className="w-4 h-4" /> Direct Google OAuth Token
                </span>
                <span className={`text-[10px] ${isDark ? "text-zinc-400" : "text-slate-500"}`}>Bypasses 403 test account restriction</span>
              </div>
              <p className={`text-[11px] leading-normal ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Paste a Google OAuth Access Token (from OAuth Playground or Google Cloud CLI) to connect instantly without needing Google approval for test users:
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="password"
                  placeholder="ya29.a0A..."
                  value={manualTokenInput}
                  onChange={(e) => setManualTokenInput(e.target.value)}
                  className={`flex-1 min-w-0 px-3 py-2 border rounded-xl text-xs font-mono focus:outline-none focus:border-amber-500 ${
                    isDark ? "bg-black/60 border-zinc-700 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
                <button
                  onClick={handleManualTokenConnect}
                  disabled={!manualTokenInput.trim() || isConnecting}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0"
                >
                  Connect Token
                </button>
              </div>
              <div className={`text-[10px] flex items-center justify-between pt-1 ${isDark ? "text-zinc-500" : "text-slate-500"}`}>
                <span>Tip: Get a token in 10s at <a href="https://developers.google.com/oauthplayground/" target="_blank" rel="noopener noreferrer" className={`underline ${isDark ? "text-amber-400" : "text-amber-700"}`}>Google OAuth Playground</a></span>
              </div>
            </div>
          )}

          {/* GOOGLE CLOUD OAUTH 403 HELP / PUBLISH GUIDE */}
          <div className={`w-full text-left border rounded-2xl p-4 space-y-2 mt-4 ${
            isDark ? "bg-zinc-900/60 border-zinc-800" : "bg-white border-slate-200 shadow-xs"
          }`}>
            <button
              onClick={() => setShowGcpGuide(!showGcpGuide)}
              className={`w-full flex items-center justify-between gap-2 text-xs font-bold cursor-pointer ${
                isDark ? "text-zinc-300 hover:text-white" : "text-slate-700 hover:text-slate-900"
              }`}
            >
              <span className={`flex items-center gap-1.5 text-left ${isDark ? "text-rose-400" : "text-rose-600"}`}>
                <AlertCircle className="w-4 h-4 shrink-0" /> Facing 'Error 403: access_denied'? Click for Fix
              </span>
              <span className="text-xs font-mono shrink-0">{showGcpGuide ? "▲ Hide" : "▼ Show Fix"}</span>
            </button>

            {showGcpGuide && (
              <div className={`text-[11px] space-y-2 pt-2 border-t leading-relaxed ${
                isDark ? "text-zinc-400 border-zinc-800/80" : "text-slate-600 border-slate-200"
              }`}>
                <p className={`font-semibold ${isDark ? "text-zinc-200" : "text-slate-800"}`}>
                  Why Google shows Error 403 (unverified app):
                </p>
                <ol className={`list-decimal list-inside space-y-1.5 ${isDark ? "text-zinc-300" : "text-slate-700"}`}>
                  <li>Go to your <a href="https://console.cloud.google.com/apis/credentials/consent" target="_blank" rel="noopener noreferrer" className="text-rose-500 underline">Google Cloud Console &gt; OAuth Consent Screen</a>.</li>
                  <li>Under <strong>Publishing status</strong>, click <strong>PUBLISH APP</strong> (or add your Gmail email to the <em>Test Users</em> section).</li>
                  <li>Or simply use the <strong>Paste Access Token</strong> option above to bypass the Google prompt immediately!</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* SIGNED IN: REAL INBOX & EMAIL DETAIL */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Column: Folders & List */}
          <div className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r flex flex-col min-h-[300px] lg:min-h-0 lg:overflow-hidden ${
            isDark ? "border-zinc-800/80" : "border-slate-200 bg-white"
          }`}>
            {/* Search & Tabs */}
            <div className={`p-3 border-b space-y-2 ${isDark ? "border-zinc-800/60" : "border-slate-200"}`}>
              <div className={`flex items-center gap-1 p-1 rounded-xl text-xs font-bold ${isDark ? "bg-zinc-900" : "bg-slate-100"}`}>
                <button
                  onClick={() => setSelectedFolder("inbox")}
                  className={`flex-1 py-1 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    selectedFolder === "inbox" ? "bg-rose-600 text-white shadow-sm" : (isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900")
                  }`}
                >
                  <Inbox className="w-3.5 h-3.5" />
                  Inbox
                </button>
                <button
                  onClick={() => setSelectedFolder("sent")}
                  className={`flex-1 py-1 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    selectedFolder === "sent" ? "bg-rose-600 text-white shadow-sm" : (isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900")
                  }`}
                >
                  <SendHorizontal className="w-3.5 h-3.5" />
                  Sent
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search real Gmail messages..."
                    className={`w-full py-1.5 pl-7 pr-2 text-xs rounded-xl border focus:outline-none focus:border-rose-500 ${
                      isDark ? "bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500" : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-2.5" />
                </div>

                <button
                  type="submit"
                  disabled={isLoadingEmails}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer shrink-0 ${
                    isDark ? "bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700" : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
                  }`}
                >
                  Search
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyAttachmentsFilter(prev => !prev)}
                  className={`p-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all shrink-0 ${
                    onlyAttachmentsFilter
                      ? (isDark ? "bg-rose-500/20 text-rose-400 border-rose-500/30" : "bg-rose-100 text-rose-700 border-rose-300")
                      : (isDark ? "bg-zinc-900 text-slate-400 border-zinc-800" : "bg-slate-100 text-slate-600 border-slate-300")
                  }`}
                  title="Filter messages with attachments"
                  aria-label="Filter messages with attachments"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Email Message List */}
            <div className={`flex-1 overflow-y-auto divide-y custom-scrollbar ${isDark ? "divide-zinc-800/40" : "divide-slate-200"}`}>
              {isLoadingEmails ? (
                <div className={`p-8 text-center text-xs space-y-2 flex flex-col items-center ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  <RefreshCw className="w-6 h-6 animate-spin text-rose-500" />
                  <p>Fetching real messages from Gmail API...</p>
                </div>
              ) : filteredEmails.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 space-y-1">
                  <Mail className="w-8 h-8 mx-auto opacity-30" />
                  <p className={`font-semibold ${isDark ? "text-slate-400" : "text-slate-700"}`}>No emails found</p>
                  <p className="text-[11px]">Your Gmail inbox query returned no messages.</p>
                </div>
              ) : (
                filteredEmails.map((email) => {
                  const isSelected = selectedEmail?.id === email.id;
                  return (
                    <div
                      key={email.id}
                      onClick={() => setSelectedEmail(email)}
                      className={`p-3.5 cursor-pointer transition-all space-y-1 ${
                        isSelected
                          ? (isDark ? "bg-rose-600/15 border-l-4 border-rose-500" : "bg-rose-50 border-l-4 border-rose-500")
                          : (isDark ? "hover:bg-zinc-800/40" : "hover:bg-slate-50")
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold gap-2">
                        <span className={`truncate max-w-[200px] ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                          {email.from}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono shrink-0">{email.date}</span>
                      </div>

                      <div className={`text-xs font-semibold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{email.subject}</div>
                      <div className={`text-[11px] line-clamp-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>{email.snippet}</div>

                      {email.attachments && email.attachments.length > 0 && (
                        <div className="pt-1 flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono border flex items-center gap-1 ${
                            isDark ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}>
                            <Paperclip className="w-3 h-3" />
                            {email.attachments.length} Attachment(s)
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Email Detail & Attachments */}
          <div className={`lg:col-span-7 flex flex-col lg:h-full lg:overflow-hidden p-4 sm:p-5 space-y-4 ${isDark ? "bg-zinc-950/60" : "bg-slate-50"}`}>
            {selectedEmail ? (
              <>
                {/* Email Header Info */}
                <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                  <div className="space-y-0.5 min-w-0">
                    <h3 className={`text-base font-bold break-words ${isDark ? "text-white" : "text-slate-900"}`}>{selectedEmail.subject}</h3>
                    <div className={`text-xs truncate ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      From: <span className={`font-semibold ${isDark ? "text-rose-400" : "text-rose-600"}`}>{selectedEmail.from}</span>
                    </div>
                    {selectedEmail.to && (
                      <div className="text-[11px] text-slate-500 truncate">
                        To: {selectedEmail.to}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleGenerateAIReply}
                    disabled={aiReplying}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiReplying ? "Drafting Reply..." : "AI Smart Reply"}
                  </button>
                </div>

                {/* Email Body Content */}
                <div className={`flex-1 overflow-y-auto p-4 rounded-2xl border text-xs leading-relaxed font-sans custom-scrollbar ${
                  isDark ? "bg-zinc-900/80 border-zinc-800 text-slate-200" : "bg-white border-slate-200 text-slate-800"
                }`}>
                  {selectedEmail.isHtml ? (
                    <div
                      className={`prose max-w-none text-xs ${isDark ? "prose-invert" : ""}`}
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(selectedEmail.body) }}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap">{selectedEmail.body}</p>
                  )}
                </div>

                {/* Real Attachments Download Section */}
                {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
                  <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? "text-rose-400" : "text-rose-600"}`}>
                        <Paperclip className="w-4 h-4" />
                        Gmail Attachments ({selectedEmail.attachments.length})
                      </span>
                      <span className={`text-[10px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Downloads actual file via Gmail API</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedEmail.attachments.map((att) => (
                        <div
                          key={att.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                            isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {att.mimeType.startsWith("image/") ? (
                              <ImageIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : att.mimeType.includes("json") || att.mimeType.includes("javascript") || att.mimeType.includes("code") ? (
                              <File className="w-4 h-4 text-amber-500 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{att.filename}</p>
                              <p className={`text-[10px] font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                                {att.size ? `${Math.round(att.size / 1024)} KB` : "File"}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDownloadAttachment(att)}
                            disabled={downloadingAttId === att.id}
                            className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-sm disabled:opacity-50 flex items-center gap-1 text-xs font-bold shrink-0"
                            title="Download real file from Gmail"
                            aria-label={`Download ${att.filename}`}
                          >
                            <Download className={`w-3.5 h-3.5 ${downloadingAttId === att.id ? "animate-bounce" : ""}`} />
                            <span className="hidden sm:inline">
                              {downloadingAttId === att.id ? "Fetching..." : "Download"}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-2 py-10">
                <Mail className="w-12 h-12 opacity-30" />
                <p className="text-xs">Select an email to view real message contents & attachments</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* COMPOSE EMAIL MODAL */}
      {isComposing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compose Gmail Message"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsComposing(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 shadow-2xl ${
            isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
          }`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
              <h3 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-rose-400" : "text-rose-600"}`}>
                <Send className="w-4 h-4" /> Compose Gmail Message
              </h3>
              <button
                onClick={() => setIsComposing(false)}
                aria-label="Close compose dialog"
                className={`cursor-pointer ${isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sendStatus && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                sendStatus.type === "success"
                  ? (isDark ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-emerald-50 text-emerald-700 border-emerald-200")
                  : (isDark ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-rose-50 text-rose-700 border-rose-200")
              }`}>
                {sendStatus.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{sendStatus.message}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className={`text-xs font-bold ${isDark ? "text-slate-400" : "text-slate-700"}`}>To:</label>
                <input
                  type="email"
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="recipient@example.com"
                  className={`w-full mt-1 p-2.5 text-xs rounded-xl border focus:outline-none focus:border-rose-500 ${
                    isDark ? "bg-zinc-950 border-zinc-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>

              <div>
                <label className={`text-xs font-bold ${isDark ? "text-slate-400" : "text-slate-700"}`}>Subject:</label>
                <input
                  type="text"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Email subject..."
                  className={`w-full mt-1 p-2.5 text-xs rounded-xl border focus:outline-none focus:border-rose-500 ${
                    isDark ? "bg-zinc-950 border-zinc-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>

              <div>
                <label className={`text-xs font-bold ${isDark ? "text-slate-400" : "text-slate-700"}`}>Message Body:</label>
                <textarea
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  rows={6}
                  placeholder="Write your email body..."
                  className={`w-full mt-1 p-2.5 text-xs rounded-xl border focus:outline-none focus:border-rose-500 ${
                    isDark ? "bg-zinc-950 border-zinc-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[10px] text-slate-500 font-mono">
                Sent directly via Google Gmail API
              </span>

              <button
                onClick={handleSendEmail}
                disabled={isSending}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Send className={`w-4 h-4 ${isSending ? "animate-pulse" : ""}`} />
                <span>{isSending ? "Sending..." : "Send Email"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
