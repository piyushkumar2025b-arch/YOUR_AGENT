export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  audioUrl: string;
  imageUrl: string;
  duration: number;
  source: string;
}

export const LOFI_STUDY_TRACKS: Track[] = [];

export const WORLD_RADIO_STATIONS: Track[] = [
  {
    id: "radio-bolly-1",
    title: "Radio Mirchi Bollywood Live",
    artist: "Mirchi Bollywood 98.3",
    album: "Live World Radio Stream",
    audioUrl: "https://stream.zeno.fm/f3wvbbqmdg8uv",
    imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400",
    duration: 99999,
    source: "Mirchi Bollywood Stream"
  },
  {
    id: "radio-holly-2",
    title: "Hollywood Hits & Pop Radio",
    artist: "Global FM Pop Hits",
    album: "Hollywood Top 40",
    audioUrl: "https://stream.zeno.fm/z533604f6h8uv",
    imageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400",
    duration: 99999,
    source: "Hollywood Radio"
  },
  {
    id: "radio-bbc-3",
    title: "BBC World Service Live News & Music",
    artist: "BBC Radio UK",
    album: "London Broadcast",
    audioUrl: "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service",
    imageUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=400",
    duration: 99999,
    source: "BBC World Service"
  },
  {
    id: "radio-retro-5",
    title: "Old Hindi Classics 80s & 90s",
    artist: "Kishore, Lata, Asha & Rafi",
    album: "Golden Retro FM",
    audioUrl: "https://stream.zeno.fm/e29a99pghq8uv",
    imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400",
    duration: 99999,
    source: "Retro Bollywood Radio"
  }
];

export const TOP_REAL_CHARTS: Track[] = [];
