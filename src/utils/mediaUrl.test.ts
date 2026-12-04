import test from "node:test";
import assert from "node:assert/strict";
import { isLiveAudioStream, resolveWaveformAudioUrl } from "./mediaUrl";

test("resolveWaveformAudioUrl passes blob, data, and relative URLs through directly", () => {
  assert.equal(resolveWaveformAudioUrl("blob:http://localhost:3000/123"), "blob:http://localhost:3000/123");
  assert.equal(resolveWaveformAudioUrl("data:audio/mpeg;base64,AAA"), "data:audio/mpeg;base64,AAA");
  assert.equal(resolveWaveformAudioUrl("/api/music/stream?url=foo"), "/api/music/stream?url=foo");
});

test("resolveWaveformAudioUrl rewrites remote HTTP/HTTPS URLs to CORS-safe server relay", () => {
  const remote = "https://audio-ssl.itunes.apple.com/itunes-assets/sample.m4a";
  assert.equal(
    resolveWaveformAudioUrl(remote),
    `/api/music/stream?url=${encodeURIComponent(remote)}`
  );
});

test("isLiveAudioStream detects live icecast/radio streams and infinite duration", () => {
  assert.equal(isLiveAudioStream("https://stream.zeno.fm/f3wvbbqmdg8uv"), true);
  assert.equal(isLiveAudioStream("https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"), true);
  assert.equal(isLiveAudioStream("https://audio-ssl.itunes.apple.com/sample.m4a", 99999), true);
  assert.equal(isLiveAudioStream("https://audio-ssl.itunes.apple.com/sample.m4a", 30), false);
});
