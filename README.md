# Petri, by One

Paste your site. Petri finds the short videos and creators that work in your niche: one-off
breakouts, creators who land every time (steady), and creators on the rise. Then it helps you make
yours, from idea to script to voice to storyboard to a finished video rendered on your Mac.

Petri runs on your own apps through [One](https://withone.ai): you sign in with One and choose
what each app may do. Petri keeps no API keys for your apps.

```
petri/            the app: React + Vite screens (src/screens/v12 is the current design)
petri-connect/    the server: sign-in with One, site read, search, finds, creators, make, results
petri-connect/video/   the Remotion project that draws and renders your video
```

## How it works

```
your site ──read──▶ brief + topics ──search──▶ videos + creators ──measure──▶ finds
 (Firecrawl)        (you edit them)   (YouTube, TikTok,      (each creator's     (breakout,
                                       Instagram via Apify)   last 30 posts)      steady, rising)

a find ──▶ their video, broken down ──▶ idea ──▶ script ──▶ voice ──▶ storyboard ──▶ your video
           (chapters, key moments)                          (ElevenLabs)            (Remotion)
```

- **Breakout:** one video at 5× the creator's average or more, with likes and comments.
- **Steady:** average of 1,000+ views and 8 of the last 10 posts above half that average.
- **Rising:** the last 10 posts at 1.5× the 10 before.

Everything is saved as JSON files under `petri-connect/data/` (not in git). Every search is kept,
so you can switch back to an earlier one.

## Run it

1. Node 20+. Install the app and video packages:
   ```
   cd petri && npm install
   cd ../petri-connect/video && npm install
   ```
2. Copy `petri-connect/.env.example` to `petri-connect/.env` and fill in your One Connect app.
   The server also needs One's Connect SDK build (`PETRI_CONNECT_SDK`).
3. Start it: `cd petri && npm start`, then open http://localhost:3000.

`npm run proto` in `petri/` serves the design prototype (the boards drawn in Paper) on
http://127.0.0.1:5830/v12.

## Design

The design language lives in the Petri design skill (One brand book: Forest, Stone, Ink,
Lavender, Mint; Roboto Serif, Instrument Sans, JetBrains Mono). Every page follows it.

## What never goes in git

`.env`, `data/` (sessions, sign-in pairs, reads, searches, makes, media), site screenshots,
renders and anything generated. See `.gitignore`.
