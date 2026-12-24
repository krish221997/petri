import { defineConnectApp } from "@withone/connect/config";

// Petri's One Connect app (DRAFT, not created). `one connect create` turns this
// into the app after Krish approves it in the browser.
//
// Each user connects their OWN accounts, so every provider bills that user.
// Levels are One's: read-only = actions One classes as "read" (by what they do,
// not the HTTP method), read-write = read + create/update (never delete),
// custom = exactly the listed actions. Action ids are from One's live catalog
// (checked 2026-12-22 with `one actions find -t knowledge`).
const publicUrl = (process.env.PETRI_PUBLIC_URL || "http://localhost:3000").replace(/\/$/, "");

export default defineConnectApp({
  name: "Petri",
  description: "Learns your brand, finds the short videos working in your space, reaches their creators and remakes the format with your own tools.",
  reason: "Petri reads your site and public short videos, drafts (never sends) creator emails, and generates videos with your own AI tools.",
  homepageUrl: publicUrl,
  redirectUris: [`${publicUrl}/api/one/callback`],
  ask: {
    // ── 1. Learn ────────────────────────────────────────────────────────────
    // Crawl is classed "write" by One, so read-only would drop it. Custom keeps
    // crawl + its status poll, plus map/scrape (both "read").
    firecrawl: {
      access: "custom",
      actions: [
        "conn_mod_def::GJ2dNOxfWDo::Dl9HDomVTriMi4aQdQxOTA", // Crawl URLs (Start a Crawl From a Base URL)  POST /v2/crawl        write
        "conn_mod_def::GJ2dNmcgXOw::DOZPAVEuRqqobZtcza78qA", // Get a Crawl Job's Status                    GET  /v2/crawl/{id}   read
        "conn_mod_def::GJ2dOGF2UaM::fHokZ8K7RmCeCvjmrX7ApA", // Map URLs                                    POST /v2/map          read
        "conn_mod_def::GJ2dOxYafzY::oV-TiF9nTQWwk8sfh0z0Nw", // Scrape and Extract From a URL               POST /v2/scrape       read
      ],
    },
    // Instagram, TikTok and LinkedIn search all run as Apify actors on the user's
    // Apify account. Running an actor WITH input is POST = "write".
    apify: {
      access: "custom",
      actions: [
        "conn_mod_def::GOQ90gPKe0k::SFgoP4rkQuCGRuUZSvVJNA", // Run an Actor Synchronously and Get Dataset Items  POST  write (300 s cap)
        "conn_mod_def::GOQ90Yag8H8::arDMpTp7Swqi8DBCmX10EQ", // Run an Actor (async)                              POST  write
        "conn_mod_def::GJ0AfS1NQY0::YCuNwheZQaeMnwoC3ai52g", // Get an Actor Run                                  GET   read
        "conn_mod_def::GM0kHLkBiv8::aoOhIa3QR3C3fVq4quqtbQ", // Get an Actor Run's Default Dataset Items          GET   read
      ],
    },
    x: {
      access: "custom",
      actions: [
        "conn_mod_def::GJLaRPb3hDk::YzVojtkBQOG0BlKQmwugsg", // Search Recent Posts (last 7 days only)  GET read
        "conn_mod_def::GJLaSyQLZZ0::7O7jITB5R82dDWjXXlnENQ", // Get Users by Usernames                  GET read
        "conn_mod_def::GJLaYzxwiB8::SLxpkxgzRJCXrerGQ8YpDQ", // List a User's Posts (Tweets)            GET read
      ],
    },
    "youtube-data": {
      access: "custom",
      actions: [
        "conn_mod_def::GKKPEPj66co::N_9ZRxVwRNGloCs-rFMqiw", // List Search Resources  GET /youtube/v3/search         read
        "conn_mod_def::GKKPEyCYjmc::jTY7ENAyQ1uugwAPicQ3gg", // List Videos            GET /youtube/v3/videos         read
        "conn_mod_def::GKKPCBjQE60::zygriKUoRveDnsUAgdlwyA", // List Channels          GET /youtube/v3/channels       read
        "conn_mod_def::GKKPD-ndjXw::3Jq2iL2zRrePHcrq9GV7yQ", // List Playlist Items    GET /youtube/v3/playlistItems  read
      ],
    },

    // ── 2. Reach ────────────────────────────────────────────────────────────
    hunter: {
      access: "custom",
      actions: [
        "conn_mod_def::GKHsq6FmWMA::C-7oeOcBR4OdY0XWCKWglQ", // Domain Search                            GET read
        "conn_mod_def::GKHsq4zExrg::RWffHccvRj6CleVN4L6KAA", // Find an Email Address (Email Finder)     GET read
        "conn_mod_def::GKHsrEOOBQg::cV6dy4XITlSBL97UlSc3QQ", // Verify an Email Address (Email Verifier) GET read
      ],
    },
    // Optional alternative to Hunter.
    apollo: {
      access: "custom",
      actions: [
        "conn_mod_def::GJz1-5Pqiyg::USYoxmHNRM2-z8l50tKI_w", // Enrich a Person (People Enrichment)  POST /api/v1/people/match  read
      ],
    },
    // Drafts only. No send, no read of the inbox.
    gmail: {
      access: "custom",
      actions: [
        "conn_mod_def::GJ3oaMOtsBE::KznPt5lMTxmqAv5VYAqxwQ", // Create a User's Draft  POST /gmail/v1/users/{userId}/drafts  write
      ],
    },

    // ── 3. Make ─────────────────────────────────────────────────────────────
    // Every Higgsfield model is its own action (132 tools), so read-write is the
    // practical ask. For a tighter ask, swap to custom with the model actions
    // Petri uses + List Models + Get Generation Status (ids in the report).
    "higgsfield-ai": { access: "read-write" },
    elevenlabs: {
      access: "custom",
      actions: [
        "conn_mod_def::GJ2bFPL5uv0::ij7bSi4TSmSHXxwq8pU-zg", // Convert Text to Speech with a Voice  POST /text-to-speech/{voiceId}  write
        "conn_mod_def::GJ2bIA7_M2I::cE7eNcuBRV2PKnSPLGbW9g", // List a User's Voices (V2)            GET  /v2/voices                read
        "conn_mod_def::GJ2a7_m9-1U::ZJNxF8q6TDS7Q4xRICw3Xg", // Speech to Text (Transcribe an Audio/Video File)  POST /v1/speech-to-text  write
      ],
    },
    // Optional.
    "hey-gen": {
      access: "custom",
      actions: [
        "conn_mod_def::GKhIPmE-4kA::s2hBlHAESECw0pqnNzmh3Q", // Create Video         POST /v3/videos            write
        "conn_mod_def::GKhIPvNoFvA::R4-m0EIoRwiOXFD731w0rA", // Get a Video          GET  /v3/videos/{videoId}  read
        "conn_mod_def::GKhIOpLYSiA::f3vpqIzjQs6ptMZReAelTQ", // List Avatar Groups   GET  /v3/avatars           read
        "conn_mod_def::GKhIP7QGFlA::TsT5V841T-uK_RxDezxNMQ", // List Voices          GET  /v3/voices            read
      ],
    },
    // Optional. ~1,450 per-model actions, so read-write (or custom per model).
    "fal-ai": { access: "read-write" },

    // ── 4. Results ──────────────────────────────────────────────────────────
    dub: {
      access: "custom",
      actions: [
        "conn_mod_def::GKxTTHhVAUA::MmjqnWDTSwi16M08Odak9w", // Create a Link  POST /links      write
        "conn_mod_def::GKxTR2hrrbA::AY3hclhjQZ6y3vGZPSzBrw", // Retrieve Analytics for a Link, a Domain, or the Authenticated Workspace  GET /analytics  read
        "conn_mod_def::GKxTTJKHl_g::jVqd8rGKSiO5bne5y8At7g", // Retrieve a Link  GET /links/info  read
      ],
    },
    // Optional: only for signups on the Results page.
    posthog: {
      access: "custom",
      actions: [
        "conn_mod_def::GJ6IfjkjagM::9SyVCJYeSTeaNt_lGbUoeQ", // Create a Project Query (HogQL)    POST /api/projects/{projectId}/query/           read
        "conn_mod_def::GJ6H53JsQsE::qLiV3qFyQkunTU4VCZbgAg", // Retrieve a User (org/team context) GET /api/users/{uuid}/                       read
        "conn_mod_def::GJ6H4CgI1TA::Dlxi-WQtQZOOmdUoNGE71g", // List an Organization's Projects   GET  /api/organizations/{organizationId}/projects/ read
      ],
    },
  },
});
