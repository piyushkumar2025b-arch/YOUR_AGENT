export type ToolCategory = "core" | "music" | "ai" | "web" | "dev" | "media" | "new";
export type TabTier = "featured" | "secondary" | "lab";
export type CatalogFilter = "all" | "dev" | "ai" | "web" | "media-fun" | "lab";

export interface TabMetadata {
  id: string;
  label: string;
  category: ToolCategory;
  tier: TabTier;
  description: string;
  badge?: string;
  badgeColor?: string;
}

/**
 * Curated most-used developer features kept front-and-center in the main workspace bar.
 */
export const FEATURED_TAB_METADATA: TabMetadata[] = [
  { id: "editor", label: "Code Editor", category: "core", tier: "featured", description: "Multi-file IDE with syntax highlighting, live tabs & AI Runner" },
  { id: "preview", label: "Universal Preview", category: "core", tier: "featured", description: "Realtime responsive web browser & device viewport emulator" },
  { id: "agents", label: "Agents Ecosystem", category: "core", tier: "featured", description: "Autonomous multi-agent orchestration & execution pipelines" },
  { id: "skills", label: "Agent Skills & Tools", category: "core", tier: "featured", description: "Configured system skills, capabilities & tool inspectors" },
  { id: "chat", label: "Just Chat AI", category: "ai", tier: "featured", description: "Distraction-free conversational reasoning & brainstorming workspace" },
  { id: "github", label: "GitHub Sync", category: "core", tier: "featured", description: "Branch commits, repo cloning, push/pull & OAuth integration" },
  { id: "firebase", label: "Firebase DB", category: "core", tier: "featured", description: "Cloud Firestore database synchronization & auth management" },
  { id: "supabase", label: "Supabase DB", category: "core", tier: "featured", description: "PostgreSQL realtime tables, storage buckets & SQL console" },
  { id: "api-client", label: "REST Client Studio", category: "dev", tier: "featured", description: "Interactive Postman-style HTTP client with SSRF protection & header presets" },
  { id: "sql-studio", label: "Relational SQL", category: "dev", tier: "featured", description: "SQL query runner, schema inspector & table data explorer" },
  { id: "code-analyzer", label: "Code Auditor", category: "dev", tier: "featured", description: "Static AST security auditing, vulnerability & CVE scanner" },
  { id: "diff-inspector", label: "Diff Inspector", category: "dev", tier: "featured", description: "Side-by-side git diff & code modification comparison" },
  { id: "actions", label: "Audit & Logs", category: "core", tier: "featured", description: "Realtime diagnostic system logstream & execution telemetry" },
  { id: "settings", label: "Studio Settings", category: "core", tier: "featured", description: "Studio layout, API keys, dark/light themes & preferences" }
];

/**
 * Secondary specialized utilities & public API agents moved out of the primary bar
 * into the searchable "All Tools & Labs" catalog so the main toolbar stays focused.
 */
export const SECONDARY_TOOL_METADATA: TabMetadata[] = [
  // Dev & Utilities
  { id: "code-doctor", label: "Code Health Doctor", category: "dev", tier: "secondary", description: "Live codebase diagnostic health, syntax & performance audit" },
  { id: "regex-playground", label: "Regex Playground", category: "dev", tier: "secondary", description: "Realtime regular expressions sandbox & match evaluator" },
  { id: "calculator", label: "Scientific Calc", category: "dev", tier: "secondary", description: "Scientific & programmer calculator with expression history" },
  { id: "cp", label: "Competitive Coding", category: "dev", tier: "secondary", description: "Algorithm challenges, LeetCode style problems & sandbox testing" },
  { id: "share", label: "File Share QR Hub", category: "dev", tier: "secondary", description: "Instant local file sharing & mobile QR code access hub" },
  { id: "trending-repos", label: "Trending Repos", category: "dev", tier: "secondary", description: "Trending open-source GitHub repositories & tech stacks" },
  { id: "mockdata-agent", label: "Mock Data Generator", category: "dev", tier: "secondary", description: "Generate realistic JSON, CSV & SQL mock data datasets" },
  { id: "qrcode-agent", label: "QR Code Generator", category: "dev", tier: "secondary", description: "Customizable QR codes with colors, branding & instant download" },
  { id: "currency-agent", label: "Currency Exchange", category: "dev", tier: "secondary", description: "Realtime foreign exchange rates & currency conversion" },
  { id: "crypto-agent", label: "Crypto Market", category: "dev", tier: "secondary", description: "Live cryptocurrency prices, market caps & 24h performance" },

  // Web & Cloud
  { id: "search", label: "Google Search", category: "web", tier: "secondary", description: "Live web search engine integration with verified instant results" },
  { id: "gmail", label: "Gmail Productivity", category: "web", tier: "secondary", description: "Email drafting, smart inbox search & Gmail thread assistant" },
  { id: "calendar-agent", label: "Google Calendar", category: "web", tier: "secondary", description: "Schedule meetings, plan deadlines & sync Google Calendar events" },
  { id: "youtube", label: "YouTube Studio", category: "web", tier: "secondary", description: "Video search, chapters, transcript extraction & thumbnail viewer" },
  { id: "weather", label: "Live Weather", category: "web", tier: "secondary", description: "Realtime meteorological forecast, temperature & atmospheric radar" },
  { id: "map", label: "Interactive Maps", category: "web", tier: "secondary", description: "Global vector map visualizer with place search & coordinates" },
  { id: "ipgeo-agent", label: "IP Geolocation", category: "web", tier: "secondary", description: "IP network geolocation, ISP lookup & coordinates mapping" },
  { id: "earth-space-agent", label: "Earth & Orbit Live", category: "web", tier: "secondary", description: "Satellite orbits, ISS tracker & atmospheric live telemetry" },
  { id: "nasa-agent", label: "NASA Space API", category: "web", tier: "secondary", description: "Astronomy picture of the day, Mars rover & deep space exploration" },
  { id: "airquality-agent", label: "Air Quality & Solar", category: "web", tier: "secondary", description: "Atmospheric Air Quality Index (AQI), UV index & solar radiation" },

  // AI & Knowledge
  { id: "embedding-studio", label: "Embeddings Studio", category: "ai", tier: "secondary", description: "Gemini Embedding 2 & OpenRouter semantic vector generation, similarity & workspace search" },
  { id: "deep-research", label: "Deep Research", category: "ai", tier: "secondary", description: "Multi-source research agent with citations & factual analysis" },
  { id: "study", label: "Study Agent", category: "ai", tier: "secondary", description: "Interactive study planner, flashcards generator & syllabus tutor" },
  { id: "story", label: "Story Maker", category: "ai", tier: "secondary", description: "Branching creative fiction & dynamic narrative story generator" },
  { id: "dictionary", label: "Lexical Dictionary", category: "ai", tier: "secondary", description: "Word definitions, etymology, phonetics & synonyms lookup" },
  { id: "english-agent", label: "English Learning", category: "ai", tier: "secondary", description: "Grammar corrector, vocabulary enrichment & idiom trainer" },
  { id: "wiki-agent", label: "Wikipedia Explorer", category: "ai", tier: "secondary", description: "Deep encyclopedic knowledge extraction & summary explorer" },
  { id: "translator", label: "AI Translator", category: "ai", tier: "secondary", description: "Instant text translation across 80+ spoken languages" },
  { id: "content-creator", label: "Content Engine", category: "ai", tier: "secondary", description: "AI copywriter, blog outlines, social posts & ad copy generator" },
  { id: "live-quiz", label: "Live API Quiz", category: "ai", tier: "secondary", description: "Interactive computer science & web development quiz challenge" },
  { id: "opentrivia-agent", label: "Open Trivia Quiz", category: "ai", tier: "secondary", description: "Multi-category general knowledge trivia & scoring" },
  { id: "advice-agent", label: "Advice & Quotes", category: "ai", tier: "secondary", description: "Curated wisdom, inspirational quotes & life perspectives" },
  { id: "animal-agent", label: "Cute Animals API", category: "ai", tier: "secondary", description: "Animal facts, species encyclopedia & photography" },
  { id: "universities-agent", label: "Universities Agent", category: "ai", tier: "secondary", description: "Global colleges, academic programs & university search" },
  { id: "countries-agent", label: "REST Countries", category: "ai", tier: "secondary", description: "Comprehensive country demographics, flags, currencies & capitals" },
  { id: "news-agent", label: "Global News", category: "ai", tier: "secondary", description: "Realtime international news headlines, breaking topics & feeds" },

  // Media, Audio & Creative
  { id: "photos", label: "Image Studio", category: "media", tier: "secondary", description: "Curated stock photo gallery & asset collection" },
  { id: "photo-editor", label: "Photo Editor", category: "media", tier: "secondary", description: "In-browser canvas image adjustments, filters & export" },
  { id: "picsum-agent", label: "Picsum Gallery", category: "media", tier: "secondary", description: "High-resolution placeholder photography & aesthetic gallery" },
  { id: "media-downloader", label: "Media Downloader", category: "media", tier: "secondary", description: "Streamlined asset downloader for project images & files" },
  { id: "doc-previewer", label: "Document Previewer", category: "media", tier: "secondary", description: "Rich markdown, PDF & document preview renderer" },
  { id: "voice-synth", label: "Voice Studio", category: "music", tier: "secondary", description: "Text-to-speech voice generator & audio frequency visualizer" },
  { id: "music", label: "Ambient Beats Player", category: "music", tier: "secondary", description: "Lo-fi background radio & ambient study audio visualizer" },
  { id: "jokes", label: "Live Jokes", category: "media", tier: "secondary", description: "Curated developer & programming jokes collection" },
  { id: "gaming", label: "Arcade Games", category: "media", tier: "secondary", description: "Retro browser games, arcade physics & coding minigames" }
];

/**
 * Specialized Developer Labs accessible on-demand without crowding the main toolbar.
 */
export const EXTENDED_LAB_METADATA: TabMetadata[] = [
  { id: "load-benchmark", label: "Load & Stress Benchmark", category: "new", tier: "lab", description: "Real-time API load & stress testing, concurrency runner, latency percentiles & k6/autocannon exporter", badge: "Lab", badgeColor: "bg-amber-500/20 text-amber-300" },
  { id: "seo-studio", label: "SEO & Social Previews", category: "new", tier: "lab", description: "Interactive Google SERP, Twitter Cards & OpenGraph live feed simulator, Schema.org generator & sitemaps", badge: "Lab", badgeColor: "bg-cyan-500/20 text-cyan-300" },
  { id: "git-graph-studio", label: "Git Graph & Commits", category: "new", tier: "lab", description: "Visual branch commit graph tree, conventional commit builder, branch merging & changelog exporter", badge: "Lab", badgeColor: "bg-blue-500/20 text-blue-300" },
  { id: "json-schema-studio", label: "JSON Schema & Validator", category: "new", tier: "lab", description: "Live JSON Schema Draft 2020-12 validator, automatic schema inference, synthetic mock generator & Zod exporter", badge: "Lab", badgeColor: "bg-emerald-500/20 text-emerald-300" },
  { id: "network-har-studio", label: "Network HAR & Waterfall", category: "new", tier: "lab", description: "HTTP Archive (HAR) inspector, network waterfalls, cURL-to-Fetch converter & latency injector", badge: "Lab", badgeColor: "bg-cyan-500/20 text-cyan-300" },
  { id: "tailwind-tokens-studio", label: "Tailwind Design Tokens", category: "new", tier: "lab", description: "Visual design system architect, 50-950 shade generator, WCAG contrast auditor & UI sandbox", badge: "Lab", badgeColor: "bg-pink-500/20 text-pink-300" },
  { id: "cicd-architect", label: "CI/CD & GitHub Actions", category: "new", tier: "lab", description: "Automated pipeline architect, Docker build & Cloud Run deploy with dry-run simulator", badge: "Lab", badgeColor: "bg-emerald-500/20 text-emerald-300" },
  { id: "jwt-lab", label: "JWT & Crypto Lab", category: "new", tier: "lab", description: "Interactive JSON Web Token debugger, SHA/HMAC hash suite & AES-GCM 256-bit cipher", badge: "Lab", badgeColor: "bg-purple-500/20 text-purple-300" },
  { id: "erd-studio", label: "Database ERD Architect", category: "new", tier: "lab", description: "Interactive Entity Relationship Diagram (ERD) visual modeler, schema scanner & Drizzle ORM generator", badge: "Lab", badgeColor: "bg-blue-500/20 text-blue-300" },
  { id: "cron-studio", label: "Cron & Task Scheduler", category: "new", tier: "lab", description: "Visual cron expression builder, English translation engine, schedule forecaster & runner sandbox", badge: "Lab", badgeColor: "bg-amber-500/20 text-amber-300" },
  { id: "openapi-studio", label: "OpenAPI & Swagger", category: "new", tier: "lab", description: "Interactive OpenAPI 3.1 & Swagger visual architect, automated endpoint scanner & live API test bench", badge: "Lab", badgeColor: "bg-emerald-500/20 text-emerald-300" },
  { id: "stream-tester", label: "WebSocket & SSE Stream", category: "new", tier: "lab", description: "Realtime WebSocket (WSS) & Server-Sent Events (SSE) live connection tester & mock feed emulator", badge: "Lab", badgeColor: "bg-purple-500/20 text-purple-300" },
  { id: "mock-server", label: "Mock API Server", category: "new", tier: "lab", description: "Configurable mock REST server with custom latency, status codes & webhook catcher", badge: "Lab", badgeColor: "bg-emerald-500/20 text-emerald-300" },
  { id: "perf-auditor", label: "Perf & Bundle Audit", category: "new", tier: "lab", description: "Lighthouse-style code quality, bundle size, security & accessibility auditor", badge: "Lab", badgeColor: "bg-cyan-500/20 text-cyan-300" },
  { id: "docker-studio", label: "Docker & Compose", category: "new", tier: "lab", description: "Multi-stage Dockerfile, docker-compose & devcontainer configuration architect", badge: "Lab", badgeColor: "bg-sky-500/20 text-sky-300" },
  { id: "graphql-studio", label: "GraphQL Explorer", category: "new", tier: "lab", description: "Interactive GraphQL playground, schema introspection visualizer & query tester", badge: "Lab", badgeColor: "bg-pink-500/20 text-pink-300" },
  { id: "music-studio", label: "Piano & Drum Studio", category: "new", tier: "lab", description: "Audio workstation with polyphonic piano & step sequencer", badge: "Lab", badgeColor: "bg-amber-500/20 text-amber-300" },
  { id: "piano", label: "Virtual Piano", category: "new", tier: "lab", description: "8-voice polyphonic synthesizer piano with octave shifting & sustain", badge: "Lab", badgeColor: "bg-indigo-500/20 text-indigo-300" },
  { id: "drums", label: "16-Step Drum Machine", category: "new", tier: "lab", description: "Programmable 4-voice rhythm beatmaker with BPM swing & live loop", badge: "Lab", badgeColor: "bg-emerald-500/20 text-emerald-300" }
];

export const ADDITIONAL_CATALOG_METADATA: TabMetadata[] = [
  ...SECONDARY_TOOL_METADATA,
  ...EXTENDED_LAB_METADATA
];

export const ALL_CATALOG_METADATA: TabMetadata[] = [
  ...FEATURED_TAB_METADATA,
  ...ADDITIONAL_CATALOG_METADATA
];

export const FEATURED_TAB_ID_SET = new Set(FEATURED_TAB_METADATA.map((t) => t.id));

export const FEATURED_CATEGORY_FILTERS: { id: "all" | "core" | "dev" | "ai"; label: string }[] = [
  { id: "all", label: "All Featured" },
  { id: "core", label: "Core Workspace" },
  { id: "dev", label: "Code & Data" },
  { id: "ai", label: "AI Assistant" }
];

export function filterFeaturedTabs<T extends Pick<TabMetadata, "category">>(
  tabs: T[],
  category: "all" | ToolCategory
): T[] {
  if (category === "all") return tabs;
  return tabs.filter((t) => t.category === category);
}

export function resolveActiveSecondaryTab<T extends Pick<TabMetadata, "id">>(
  activeTabId: string,
  featuredIds: Set<string>,
  additionalTabs: T[]
): T | null {
  if (featuredIds.has(activeTabId)) return null;
  return additionalTabs.find((t) => t.id === activeTabId) || null;
}

export function filterCatalogTabs<T extends Pick<TabMetadata, "id" | "label" | "description" | "category" | "tier" | "badge">>(
  additionalTabs: T[],
  allTabs: T[],
  filter: CatalogFilter,
  searchQuery: string
): T[] {
  const q = searchQuery.toLowerCase().trim();
  const baseList = q ? allTabs : additionalTabs;

  return baseList.filter((tab) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "lab" && tab.tier === "lab") ||
      (filter === "dev" && (tab.category === "dev" || tab.category === "core")) ||
      (filter === "ai" && tab.category === "ai") ||
      (filter === "web" && tab.category === "web") ||
      (filter === "media-fun" && (tab.category === "media" || tab.category === "music"));

    if (!matchesFilter) return false;
    if (!q) return true;

    return (
      tab.label.toLowerCase().includes(q) ||
      tab.description.toLowerCase().includes(q) ||
      tab.id.toLowerCase().includes(q) ||
      tab.category.toLowerCase().includes(q) ||
      tab.tier.toLowerCase().includes(q) ||
      (tab.badge ? tab.badge.toLowerCase().includes(q) : false)
    );
  });
}
