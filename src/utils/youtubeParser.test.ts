import test from "node:test";
import assert from "node:assert/strict";
import {
  extractYouTubeInitialData,
  parseYouTubeSearchHtml,
  parseYouTubeWatchHtml
} from "./youtubeParser";

test("parseYouTubeSearchHtml extracts real video renderers cleanly", () => {
  const samplePayload = {
    contents: {
      twoColumnSearchResultsRenderer: {
        primaryContents: {
          sectionListRenderer: {
            contents: [
              {
                itemSectionRenderer: {
                  contents: [
                    {
                      videoRenderer: {
                        videoId: "BwuLxPH8IDs",
                        title: { runs: [{ text: "TypeScript Course for Beginners" }] },
                        ownerText: {
                          runs: [
                            {
                              text: "Academind",
                              navigationEndpoint: { browseEndpoint: { browseId: "UC_test_123" } }
                            }
                          ]
                        },
                        publishedTimeText: { simpleText: "2 years ago" },
                        lengthText: { simpleText: "1:45:10" },
                        shortViewCountText: { simpleText: "2.4M views" },
                        detailedMetadataSnippets: [
                          {
                            snippetText: {
                              runs: [{ text: "Learn TypeScript from scratch with real projects." }]
                            }
                          }
                        ],
                        thumbnail: {
                          thumbnails: [{ url: "https://i.ytimg.com/vi/BwuLxPH8IDs/hq720.jpg" }]
                        }
                      }
                    },
                    {
                      videoRenderer: {
                        videoId: "invalid-id",
                        title: { simpleText: "Should be skipped" }
                      }
                    }
                  ]
                }
              }
            ]
          }
        }
      }
    }
  };

  const fakeHtml = `<html><head></head><body><script>var ytInitialData = ${JSON.stringify(
    samplePayload
  )};</script></body></html>`;

  const parsed = parseYouTubeSearchHtml(fakeHtml, 10);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, "BwuLxPH8IDs");
  assert.equal(parsed[0].title, "TypeScript Course for Beginners");
  assert.equal(parsed[0].channel, "Academind");
  assert.equal(parsed[0].channelId, "UC_test_123");
  assert.equal(parsed[0].duration, "1:45:10");
  assert.equal(parsed[0].views, "2.4M views");
  assert.equal(parsed[0].description, "Learn TypeScript from scratch with real projects.");
});

test("parseYouTubeWatchHtml extracts watch metadata without API key", () => {
  const playerResponse = {
    videoDetails: {
      videoId: "30LWjhZzg50",
      title: "Learn TypeScript – Full Tutorial",
      author: "freeCodeCamp.org",
      channelId: "UC8butISFwT-Wl7EV0hUK0BQ",
      lengthSeconds: "3665",
      viewCount: "1250000",
      isLiveContent: false,
      shortDescription: "Complete TypeScript tutorial.",
      thumbnail: {
        thumbnails: [{ url: "https://i.ytimg.com/vi/30LWjhZzg50/maxresdefault.jpg" }]
      }
    }
  };
  const watchHtml = `<script>var ytInitialPlayerResponse = ${JSON.stringify(playerResponse)};</script>`;
  const video = parseYouTubeWatchHtml(watchHtml, "30LWjhZzg50");

  assert.ok(video);
  assert.equal(video.id, "30LWjhZzg50");
  assert.equal(video.title, "Learn TypeScript – Full Tutorial");
  assert.equal(video.channel, "freeCodeCamp.org");
  assert.equal(video.duration, "1:01:05");
  assert.equal(video.views, "1.3M views");
});

test("extractYouTubeInitialData handles malformed or missing script safely", () => {
  assert.equal(extractYouTubeInitialData(""), null);
  assert.equal(extractYouTubeInitialData("<html>var ytInitialData = {broken;</html>"), null);
  assert.deepEqual(parseYouTubeSearchHtml("no data here", 5), []);
});
