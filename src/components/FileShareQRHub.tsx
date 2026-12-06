import React, { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import JSZip from "jszip";
import {
  QrCode,
  Share2,
  FileArchive,
  Download,
  Upload,
  Copy,
  Check,
  Link as LinkIcon,
  FileText,
  Image as ImageIcon,
  Sparkles,
  AlertCircle,
  File,
  X,
  CheckCircle2,
  ArrowRight
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface FileShareQRHubProps {
  theme: "light" | "dark";
}

interface SharedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl: string;
}

export const FileShareQRHub: React.FC<FileShareQRHubProps> = ({ theme }) => {
  // Mode selection: "qr_gen" or "file_share"
  const [activeTab, setActiveTab] = useState<"qr_gen" | "file_share">("file_share");

  // QR Code Generator State
  const [qrInput, setQrInput] = useState<string>("https://ai.studio/build");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrFileName, setQrFileName] = useState<string>("my-qrcode");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // File Share State
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [zipDataUrl, setZipDataUrl] = useState<string | null>(null);
  const [zipFileName, setZipFileName] = useState<string>("shared_package.zip");
  const [fileQrUrl, setFileQrUrl] = useState<string>("");
  const [shareLink, setShareLink] = useState<string>("");
  const [isAutoZipped, setIsAutoZipped] = useState<boolean>(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Generate QR code for arbitrary text/URL
  useEffect(() => {
    if (!qrInput.trim()) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(qrInput.trim(), {
      width: 360,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
        light: "#ffffff"
      }
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error("QR gen error:", err));
  }, [qrInput]);

  // Total file size calculation
  const totalSizeBytes = files.reduce((acc, f) => acc + f.size, 0);
  const totalMB = totalSizeBytes / (1024 * 1024);
  const autoZipThresholdMB = 2.0;

  // Handle file uploads
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newFilesList: SharedFile[] = [];
    const rawFiles = Array.from(e.target.files);

    let processedCount = 0;
    rawFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        newFilesList.push({
          id: Math.random().toString(36).substring(2, 9),
          name: file.name,
          size: file.size,
          type: file.type || "application/octet-stream",
          dataUrl: (event.target?.result as string) || ""
        });
        processedCount++;
        if (processedCount === rawFiles.length) {
          const updated = [...files, ...newFilesList];
          setFiles(updated);
          processFileSharing(updated);
        }
      };
      reader.onerror = () => {
        processedCount++;
        if (processedCount === rawFiles.length && newFilesList.length > 0) {
          const updated = [...files, ...newFilesList];
          setFiles(updated);
          processFileSharing(updated);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeFile = (id: string) => {
    const updated = files.filter(f => f.id !== id);
    setFiles(updated);
    if (updated.length > 0) {
      processFileSharing(updated);
    } else {
      setZipDataUrl(null);
      setFileQrUrl("");
      setShareLink("");
      setIsAutoZipped(false);
    }
  };

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string) || "");
      reader.onerror = () => reject(new Error("Failed to read archive blob"));
      reader.readAsDataURL(blob);
    });

  // Convert files into ZIP if size > threshold or requested
  const processFileSharing = async (fileList: SharedFile[]) => {
    if (fileList.length === 0) return;
    setIsZipping(true);
    setShareError(null);

    try {
      const currentMB = fileList.reduce((acc, f) => acc + f.size, 0) / (1024 * 1024);
      const shouldZip = currentMB > autoZipThresholdMB || fileList.length > 1;
      setIsAutoZipped(shouldZip);

      let uploadFileName = fileList[0].name;
      let uploadFileData = fileList[0].dataUrl;
      let localFallbackUrl = fileList[0].dataUrl;

      if (shouldZip) {
        const zip = new JSZip();
        fileList.forEach((file) => {
          const base64Data = file.dataUrl.split(",")[1] || "";
          zip.file(file.name, base64Data, { base64: true });
        });

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const generatedZipUrl = URL.createObjectURL(zipBlob);
        setZipDataUrl(generatedZipUrl);

        const customZipName = `shared_files_${Date.now().toString().slice(-4)}.zip`;
        setZipFileName(customZipName);
        uploadFileName = customZipName;
        uploadFileData = await blobToDataUrl(zipBlob);
        localFallbackUrl = generatedZipUrl;
      } else {
        setZipDataUrl(fileList[0].dataUrl);
      }

      const res = await fetchWithAuth("/api/share/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: uploadFileName, fileData: uploadFileData })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.downloadUrl) {
          const absUrl = data.downloadUrl.startsWith("http")
            ? data.downloadUrl
            : `${window.location.origin}${data.downloadUrl}`;
          setShareLink(absUrl);
          const qrUrl = await QRCode.toDataURL(absUrl, {
            width: 320,
            margin: 2,
            color: { dark: "#38bdf8", light: "#0f172a" }
          });
          setFileQrUrl(qrUrl);
        }
      } else {
        const { message } = await extractApiErrorMessage(res, "Failed to upload shared file.");
        setShareError(message);
        setShareLink(localFallbackUrl);
      }
    } catch (err: any) {
      console.error("File share error:", err);
      setShareError(err?.message || "Failed to process file sharing.");
    } finally {
      setIsZipping(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const isDark = theme !== "light";

  return (
    <div className={`h-full w-full flex-1 flex flex-col overflow-hidden ${isDark ? "bg-[#0c0d10] text-zinc-100" : "bg-slate-50 text-slate-800"}`}>
      {/* TOP HEADER */}
      <div className={`p-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
        isDark ? "border-zinc-800 bg-zinc-900/90" : "border-slate-200 bg-white"
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-400 rounded-2xl border border-sky-500/20 shadow-sm">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight flex items-center gap-2">
              File Share & QR Generator Hub
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/10 text-sky-500 border border-sky-500/20">
                Instant Share & Auto ZIP
              </span>
            </h2>
            <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-600"}`}>Share files via QR code, auto-zip large documents, and generate custom QR links</p>
          </div>
        </div>

        {/* TAB TOGGLES */}
        <div className={`flex items-center gap-1 p-1 rounded-xl text-xs font-bold ${isDark ? "bg-zinc-800" : "bg-slate-200"}`}>
          <button
            type="button"
            onClick={() => setActiveTab("file_share")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "file_share"
                ? "bg-sky-600 text-white shadow-sm"
                : isDark
                ? "text-slate-300 hover:text-white"
                : "text-slate-700 hover:text-slate-900"
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            File Share & Zip
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("qr_gen")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "qr_gen"
                ? "bg-sky-600 text-white shadow-sm"
                : isDark
                ? "text-slate-300 hover:text-white"
                : "text-slate-700 hover:text-slate-900"
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            Link to QR Code
          </button>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* TAB 1: FILE SHARE & ZIP */}
        {activeTab === "file_share" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Upload Panel */}
            <div className="lg:col-span-7 space-y-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center space-y-3 ${
                  isDark
                    ? "bg-zinc-900/50 hover:bg-zinc-900 border-zinc-700 hover:border-sky-500"
                    : "bg-white hover:bg-slate-100 border-slate-300 hover:border-sky-500"
                }`}
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>Click or Drag & Drop Any Files Here</p>
                  <p className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>Images, Documents, PDFs, Audio, Code Files</p>
                </div>
                <span className="inline-block px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  ⚡ Auto Converts to ZIP if size exceeds {autoZipThresholdMB} MB!
                </span>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                multiple
                aria-label="Upload files for QR sharing"
                className="hidden"
              />

              {/* Uploaded File List */}
              {files.length > 0 && (
                <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"}`}>
                  <div className={`flex items-center justify-between border-b pb-2 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                    <span className="text-xs font-bold text-sky-500 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Uploaded Documents ({files.length})
                    </span>
                    <span className={`text-[11px] font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Total Size: {formatFileSize(totalSizeBytes)}
                    </span>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                          isDark ? "bg-zinc-950/70 border-zinc-800/80" : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {file.type.startsWith("image/") ? (
                            <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <File className="w-4 h-4 text-sky-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{file.name}</p>
                            <p className={`text-[10px] font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>{formatFileSize(file.size)}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => removeFile(file.id)}
                          className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className={`pt-2 flex items-center justify-between border-t ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                    <button
                      onClick={() => processFileSharing(files)}
                      disabled={isZipping}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <FileArchive className="w-4 h-4" />
                      {isZipping ? "Packaging ZIP..." : "Force ZIP Archive & Get QR"}
                    </button>
                    {totalMB > autoZipThresholdMB && (
                      <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Exceeds {autoZipThresholdMB}MB: Automatically Zipped!
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right QR & Download Card */}
            <div className="lg:col-span-5 space-y-4">
              <div className={`p-5 rounded-2xl border text-center space-y-4 ${
                isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
              }`}>
                <h3 className="text-xs font-bold text-sky-500 uppercase tracking-wider flex items-center justify-center gap-2">
                  <QrCode className="w-4 h-4" /> Scan QR to Download Shared Files
                </h3>

                {shareError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2 text-left">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{shareError}</span>
                  </div>
                )}

                {fileQrUrl ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-zinc-950 inline-block rounded-2xl border border-sky-500/30 shadow-xl">
                      <img src={fileQrUrl} alt="File QR Code" className="w-52 h-52 mx-auto rounded-xl" />
                    </div>

                    <div className={`p-3 rounded-xl border text-left space-y-1.5 ${
                      isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                    }`}>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Easily Named Share Link</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          aria-label="Share download link"
                          value={shareLink}
                          className={`flex-1 px-2.5 py-1 text-xs font-mono rounded border ${
                            isDark ? "bg-zinc-900 text-sky-300 border-zinc-700" : "bg-white text-sky-700 border-slate-300"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => copyToClipboard(shareLink)}
                          className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLink ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>

                    {zipDataUrl && (
                      <a
                        href={zipDataUrl}
                        download={zipFileName}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        Download {isAutoZipped ? "ZIP Archive" : "File"} Directly
                      </a>
                    )}
                  </div>
                ) : (
                  <div className={`p-8 text-center space-y-2 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    <QrCode className="w-12 h-12 mx-auto opacity-30" />
                    <p className="text-xs font-medium">Upload files on the left to generate instant QR Code & ZIP link</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LINK TO QR CODE */}
        {activeTab === "qr_gen" && (
          <div className="max-w-xl mx-auto space-y-4">
            <div className={`p-6 rounded-2xl border space-y-4 ${
              isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className="flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-sky-500" />
                <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"}`}>Convert Any URL or Link to QR Code</h3>
              </div>

              <div className="space-y-2">
                <label htmlFor="qr-url-input" className={`text-xs font-bold block ${isDark ? "text-slate-300" : "text-slate-700"}`}>Target Website Link / Text:</label>
                <input
                  id="qr-url-input"
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="https://your-website.com or custom text..."
                  className={`w-full p-2.5 text-xs font-mono rounded-xl border focus:outline-none focus:ring-1 focus:ring-sky-500 ${
                    isDark ? "bg-zinc-950 border-zinc-700 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>

              {qrDataUrl && (
                <div className="text-center space-y-4 pt-2">
                  <div className="p-4 bg-zinc-950 inline-block rounded-2xl border border-sky-500/30 shadow-xl">
                    <img src={qrDataUrl} alt="Generated QR" className="w-56 h-56 mx-auto rounded-xl" />
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <a
                      href={qrDataUrl}
                      download={`${qrFileName || "qrcode"}.png`}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Download className="w-4 h-4" />
                      Download QR Code Image
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
