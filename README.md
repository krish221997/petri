# Petri, by One

Paste your site. Petri finds the short videos that broke out in your niche, shows you why each one
worked, and helps you make yours: idea, script, voice or your own take, storyboard, and a finished
video rendered on your Mac.

Petri runs on your own apps through [One](https://withone.ai). You sign in with One and choose what
each app may do. Petri never holds an API key for your apps, and everything runs on your computer:
there is no hosted server, worker or edge function.

Everything is in one folder, with one install and one start:

```
petri/
  app/              the pages (React + Vite)
  server/           sign-in with One, site read, search, finds, creators, make, results
  video/            Remotion: bundles and renders the file your Claude Code writes for each video
  one.connect.ts    the One Connect app Petri asks for (apps and access levels)
  .env              your settings (from .env.example; never in git)
  data/             your saved data (never in git)
  package.json      npm install, npm start
```

## What you need

| Tool | Why | Get it |
|---|---|---|
| macOS | Sign-in tokens are sealed with a key kept in the Keychain | Elsewhere, set `PETRI_SECRETS=file` (untested) |
| Node 20 or newer | Runs the server and the app | nodejs.org |
| ffmpeg | Frames, thumbnails, cuts | `brew install ffmpeg` |
| Remotion | Draws and renders your video, on this Mac | Installed with everything else in step 1 |
| Google Chrome | Remotion records each frame in it | `brew install --cask google-chrome`, or set `PETRI_CHROME` to another Chrome |
| Claude Code, signed in | Reads sites, breaks videos down, writes scripts and storyboards, on your own Claude plan | `npm install -g @anthropic-ai/claude-code`, then run `claude` once to sign in |
| whisper.cpp and a model | Hears every word of a voice or your own take, on this Mac | `brew install whisper-cpp`, then put `ggml-large-v3-turbo-q5_0.bin` in `~/.cache/whisper/` |
| A One account and its CLI | Your apps, connected once in One | withone.ai, then `npm install -g @withone/cli` |
| One's Connect SDK | The sign-in routes and the client that calls One | `@withone/connect` from npm, installed in step 1 |

If any of these is missing when you make a video, Petri says which one and shows the command to
install it.

Remotion is free for individuals and companies of up to 3 people; bigger companies need a Remotion
company license (remotion.dev/license).

Apps Petri can use, each connected in One (only the ones you need): Firecrawl (reads your site),
YouTube Data, Apify (Instagram and TikTok search), X, ElevenLabs (a made voice), fal or Higgsfield
(AI shots), Gmail (drafts to creators, never sent).

## Set it up

1. **Get the code and its packages**
   ```
   git clone https://github.com/krish221997/petri.git && cd petri/petri
   npm install          # the app, the server, Remotion and One's Connect SDK
   ```
2. **Make your settings file and your One Connect app.** Every copy of Petri needs its own One
   Connect app, created under your own One account. Petri's app is described in `one.connect.ts`
   (its name and the apps and access levels it asks for).
   ```
   cp .env.example .env
   one login                       # once, if the One CLI isn't signed in yet
   one connect create --env .env
   ```
   This opens One's setup page. Approve the app there. Then:
   - the CLI writes `ONE_CLIENT_ID`, `ONE_REDIRECT_URI` and `ONE_PERMISSION_SET` into `.env`;
   - the setup page shows the **client secret once**. Copy it into `ONE_CLIENT_SECRET` in `.env`
     yourself; the CLI never sees it. If you lose it, make a new one in One's dashboard.
3. **Check `.env`** against the settings below. Every line is explained inside `.env.example` too.
   It stays on your computer; never commit it.
4. **Start it**
   ```
   npm start
   ```
   Open http://localhost:3000, press Connect with One, and pick your apps and their levels. The
   people who use Petri never see any of these settings: they only sign in with One.

## Settings (`petri/.env`)

The server reads `petri/.env` when it starts: one `NAME=value` per line, no quotes. A setting already
set in your shell wins over the same one in the file.

**Needed: your One Connect app**

| Name | Where it comes from | What it is |
|---|---|---|
| `ONE_CLIENT_ID` | Written by `one connect create` | Your Connect app's id |
| `ONE_CLIENT_SECRET` | You paste it from One's setup page (shown once) | The app's secret. Only the server uses it, to swap a sign-in code for tokens. Treat it like a password |
| `ONE_REDIRECT_URI` | Already in `.env.example`; the CLI writes it too | `http://localhost:3000/api/one/callback`. Must match the app's redirect exactly |
| `ONE_PERMISSION_SET` | Written by `one connect create` | Which apps Petri asks for and at what level, from `ask` in `one.connect.ts` |

`one connect create` may also add an empty `ONE_CONNECT_KEY` line. Petri doesn't use it (it signs in
with tokens, below), so leave it empty or delete it.

**Optional**

| Name | Default | What it changes |
|---|---|---|
| `PETRI_PORT` | `3000` | The port Petri runs on. If you change it, change the port in `ONE_REDIRECT_URI` too, and run `PETRI_PUBLIC_URL=http://localhost:<port> one connect create --env .env` so the app's redirect matches |
| `PETRI_CODE_MODEL` | `opus` | The Claude model your Claude Code writes each video with. Petri refuses anything older than Claude Opus 5.5 |
| `PETRI_CHROME` | `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` | Where Chrome is, if it's somewhere else. Remotion draws every frame in it |
| `PETRI_SECRETS` | Keychain | `file` keeps the key that locks sign-in tokens in `petri/data/seal.key` (readable only by you) instead of the macOS Keychain |
| `FIRECRAWL_API_KEY` | not set | A Firecrawl key, used to read your site only when you have no Firecrawl connection in One. Better to connect Firecrawl in One and leave this out, so Petri holds no app keys |
| `PETRI_ACTOR_IG_TAGS`, `PETRI_ACTOR_IG_REELS`, `PETRI_ACTOR_IG_PROFILES`, `PETRI_ACTOR_IG_POSTS`, `PETRI_ACTOR_TIKTOK` | Apify's Instagram scrapers and `clockworks~tiktok-scraper` | A different Apify actor for one kind of search (still run through your Apify connection in One) |

**Only for testing:** `PETRI_NO_REFRESH=1` stops a second copy of the server from refreshing
sign-ins (only one copy should), and `PETRI_KEEP_CUT=1` keeps the work folder of a rough cut.

## How sign-in works

Petri uses One Connect in **token mode**: each person gets an access token and a refresh token.

```
 you (browser)          Petri server (your Mac)                 One                     your apps
 ─────────────          ───────────────────────                 ───                     ─────────
 Connect with One ─▶ /api/one/authorize
                     makes a state + PKCE code, sets a
                     one-time cookie, sends you to One ──────▶ consent page:
                                                               pick apps + levels
 ◀──────────────────────────────────────────────────────────── back to /api/one/callback?code
                     checks the state, then swaps
                     code + client secret + PKCE ────────────▶ token endpoint
                     ◀───────────────────────────────────────── access + refresh token
                     seals both (AES-256-GCM, key in
                     the Keychain) into data/tokens.json

 any step in Petri ─▶ calls an app with the access token ────▶ passthrough API ───────▶ Firecrawl, Apify,
                                                               adds YOUR saved          YouTube, fal ...
                                                               credential, checks
                     ◀───────────────────────────────────────── the level you granted ◀─
```

- The client secret and the tokens never reach the browser. The browser only holds a signed cookie
  that says which local user it is.
- A timer refreshes the access token 10 minutes before it expires, and the refresh token rotates
  each time. Unused for 30 days, or revoked in One, the sign-in ends and you connect again.
- Your app keys stay in One. Petri asks One to make each call, within the levels you picked.

## How a video gets made

```
your site ──read──▶ brief + topics ──search──▶ videos + creators ──measure──▶ breakouts
 (Firecrawl)        (you edit them)   (YouTube, TikTok,      (each creator's
                                       Instagram via Apify)   last 30 posts)

a breakout ─▶ their video, broken down ─▶ idea ─▶ script ─▶ voice or your take ─▶ storyboard ─▶ your video
              (every moment measured)                                                        (Remotion)
```

**Copy the format, change the message.** What was measured in their video decides how yours is made:

| In theirs | Yours |
|---|---|
| A real person talking (a tenth of the video or more) | You film that part (teleprompter, your own voice). Your Claude Code builds everything around your take in Remotion |
| Nobody needed on camera | Your Claude Code writes the whole video as Remotion code, drawn like theirs |
| Some person, some not | You film the person part; Claude Code and Remotion do the rest |
| You'd rather not film a part that needs a person | An AI presenter (fal), clearly labelled not recommended |
| Something code truly can't draw (a photoreal place, a product photo) | An AI shot (fal) for that one frame, its still approved before anything is paid for |
| No voice, only music | No voice in yours either: music and your words on screen |

There are no fixed scenes: Petri sends your Claude Code one prompt (their video measured moment by
moment, your product, script, voice timing, your app's colours, fonts and screens) and it writes one
complete Remotion file. Petri bundles it and draws a still of every frame; any error goes back to
Claude Code to fix (up to 3 times), then Claude Code looks at its own stills once and polishes. Petri
writes videos with Claude Opus 5.5 or newer and stops with a clear message if your Claude Code answers
with a weaker model (set `PETRI_CODE_MODEL` to choose another). The file is kept in
`petri/video/made/` (not in git), and "ask for a change" edits the same file.

A **breakout** is one video at 5x or more its creator's own average (the middle of their last 30
posts), from a creator who averages 300+ views over 5+ posts, with 0.5%+ liked and at least one
comment.

Everything is saved as JSON under `petri/data/` (not in git). Every search is kept.

## Safety

- The server listens on 127.0.0.1 and ::1 only. Calls that change anything must come from Petri's
  own page: requests from other sites or other localhost ports are refused.
- Sign-in tokens are sealed per user. `data/` is 0700 and `tokens.json` is 0600.
- Claude Code runs with no tools; it only reads what Petri sends it.
- Never in git: `.env`, `data/` (sessions, sign-ins, reads, searches, makes, media), renders.

## Design

The design language is One's brand book: Forest, Stone, Ink, Lavender, Mint; Roboto Serif,
Instrument Sans, JetBrains Mono.
