export interface ParsedYouTubeVideo {
  id: string;
  title: string;
  channel: string;
  channelId: string;
  publishedAt: string;
  duration: string;
  views: string;
  likes: string;
  thumbnail: string;
  description: string;
}

function readTextField(field: any): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  if (typeof field.simpleText === "string") return field.simpleText;
  if (Array.isArray(field.runs)) {
    return field.runs.map((r: any) => String(r?.text || "")).join("").trim();
  }
  return "";
}

export function extractBalancedJsonObject(source: string, startIndex: number): string | null {
  if (startIndex < 0 || startIndex >= source.length || source[startIndex] !== "{") {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIndex; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === "\"") {
        inString = false;
      }
      continue;
    }

    if (ch === "\"") {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return source.slice(startIndex, i + 1);
      }
    }
  }
  return null;
}

export function extractYouTubeInitialData(html: string): any | null {
  if (!html || typeof html !== "string") return null;

  const markers = [
    "var ytInitialData = ",
    "window[\"ytInitialData\"] = ",
    "ytInitialData = "
  ];

  for (const marker of markers) {
    const markerIdx = html.indexOf(marker);
    if (markerIdx === -1) continue;
    const jsonStart = html.indexOf("{", markerIdx + marker.length);
    if (jsonStart === -1) continue;

    const rawJson = extractBalancedJsonObject(html, jsonStart);
    if (!rawJson) continue;
    try {
      return JSON.parse(rawJson);
    } catch {
      // Try next marker
    }
  }
  return null;
}

function collectVideoRenderers(node: any, out: any[], visited = new Set<any>()): void {
  if (!node || typeof node !== "object" || visited.has(node)) return;
  visited.add(node);

  if (node.videoRenderer && typeof node.videoRenderer === "object") {
    out.push(node.videoRenderer);
  }

  if (Array.isArray(node)) {
    for (const item of node) {
      collectVideoRenderers(item, out, visited);
    }
  } else {
    for (const val of Object.values(node)) {
      collectVideoRenderers(val, out, visited);
    }
  }
}

export function parseYouTubeSearchHtml(html: string, maxResults = 20): ParsedYouTubeVideo[] {
  const initialData = extractYouTubeInitialData(html);
  if (!initialData) return [];

  const renderers: any[] = [];
  collectVideoRenderers(initialData, renderers);

  const seenIds = new Set<string>();
  const results: ParsedYouTubeVideo[] = [];

  for (const vr of renderers) {
    const id = typeof vr?.videoId === "string" ? vr.videoId.trim() : "";
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id) || seenIds.has(id)) continue;
    seenIds.add(id);

    const title = readTextField(vr.title) || "YouTube Video";
    const channel =
      readTextField(vr.ownerText) ||
      readTextField(vr.longBylineText) ||
      readTextField(vr.shortBylineText) ||
      "YouTube Creator";
    const channelId =
      vr.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId ||
      vr.longBylineText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId ||
      "";
    const publishedAt = readTextField(vr.publishedTimeText) || "";
    const duration =
      readTextField(vr.lengthText) ||
      (vr.badges?.some((b: any) =>
        String(b?.metadataBadgeRenderer?.label || "").toUpperCase().includes("LIVE")
      )
        ? "LIVE"
        : "");
    const views = readTextField(vr.shortViewCountText) || readTextField(vr.viewCountText) || "";
    const description =
      readTextField(vr.detailedMetadataSnippets?.[0]?.snippetText) ||
      readTextField(vr.descriptionSnippet) ||
      "";

    const thumbs = Array.isArray(vr.thumbnail?.thumbnails) ? vr.thumbnail.thumbnails : [];
    const bestThumb = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

    results.push({
      id,
      title,
      channel,
      channelId,
      publishedAt,
      duration,
      views,
      likes: "",
      thumbnail: bestThumb,
      description
    });

    if (results.length >= maxResults) break;
  }

  return results;
}

export function extractYouTubePlayerResponse(html: string): any | null {
  if (!html || typeof html !== "string") return null;
  const markers = [
    "var ytInitialPlayerResponse = ",
    "window[\"ytInitialPlayerResponse\"] = ",
    "ytInitialPlayerResponse = "
  ];
  for (const marker of markers) {
    const markerIdx = html.indexOf(marker);
    if (markerIdx === -1) continue;
    const jsonStart = html.indexOf("{", markerIdx + marker.length);
    if (jsonStart === -1) continue;
    const rawJson = extractBalancedJsonObject(html, jsonStart);
    if (!rawJson) continue;
    try {
      return JSON.parse(rawJson);
    } catch {
      // Try next marker
    }
  }
  return null;
}

export function parseYouTubeWatchHtml(html: string, videoId: string): ParsedYouTubeVideo | null {
  const player = extractYouTubePlayerResponse(html);
  const details = player?.videoDetails;
  if (!details || typeof details !== "object") return null;

  const lengthSeconds = parseInt(String(details.lengthSeconds || "0"), 10);
  let duration = details.isLiveContent ? "LIVE" : "";
  if (!duration && !isNaN(lengthSeconds) && lengthSeconds > 0) {
    const h = Math.floor(lengthSeconds / 3600);
    const m = Math.floor((lengthSeconds % 3600) / 60);
    const s = lengthSeconds % 60;
    duration = h > 0
      ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      : `${m}:${s.toString().padStart(2, "0")}`;
  }

  const viewsNum = parseInt(String(details.viewCount || ""), 10);
  const views = !isNaN(viewsNum)
    ? viewsNum >= 1_000_000
      ? `${(viewsNum / 1_000_000).toFixed(1)}M views`
      : viewsNum >= 1_000
      ? `${(viewsNum / 1_000).toFixed(0)}K views`
      : `${viewsNum} views`
    : "";

  const thumbs = Array.isArray(details.thumbnail?.thumbnails) ? details.thumbnail.thumbnails : [];
  const bestThumb = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return {
    id: details.videoId || videoId,
    title: details.title || "YouTube Video",
    channel: details.author || "YouTube Creator",
    channelId: details.channelId || "",
    publishedAt: "",
    duration,
    views,
    likes: "",
    thumbnail: bestThumb,
    description: details.shortDescription || ""
  };
}
