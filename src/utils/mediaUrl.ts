/**
 * Pure URL helpers for audio/waveform playback so finite tracks proxy through
 * CORS-safe `/api/music/stream` while live radio streams are handled gracefully.
 */

const LIVE_RADIO_HOSTS = [
  "stream.zeno.fm",
  "stream.live.vc.bbcmedia.co.uk",
  "bbcmedia.co.uk",
  "zeno.fm",
  "icecast",
  "shoutcast",
];

export function isLiveAudioStream(url: string, durationSeconds?: number): boolean {
  if (!url) return false;
  if (typeof durationSeconds === "number" && durationSeconds >= 9999) {
    return true;
  }
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();
    if (LIVE_RADIO_HOSTS.some((h) => host === h || host.endsWith(`.${h}`) || host.includes(h))) {
      return true;
    }
    if (pathname.includes("bbc_world_service") || pathname.endsWith("/stream")) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function resolveWaveformAudioUrl(rawUrl: string): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:") || trimmed.startsWith("/")) {
    return trimmed;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return `/api/music/stream?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}
