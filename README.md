# Petri, by One

Paste your site. Petri finds the short videos that broke out in your niche, shows you why each one
worked, and helps you make yours: idea, script, voice or your own take, storyboard, and a finished
video rendered on your Mac.

Petri runs on your own apps through [One](https://withone.ai). You sign in with One and choose what
each app may do. Petri never holds an API key for your apps, and everything runs on your computer:
there is no hosted server, worker or edge function.

```
petri/                 the app's pages: React + Vite (src/screens/v12 is the current design)
petri/connect/         one.connect.ts: the One Connect app Petri asks for (apps and access levels)
petri-connect/         the server: sign-in with One, site read, search, finds, creators, make, results
petri-connect/video/   Remotion: bundles and renders the file your Claude Code writes for each video
```

## What you need

| Tool | Why | Get it |
|---|---|---|
| macOS | Sign-in tokens are sealed with a key kept in the Keychain | Elsewhere, set `PETRI_SECRETS=file` (untested) |
| Node 20 or newer | Runs the server and the app | nodejs.org |
| ffmpeg | Frames, thumbnails, cuts | `brew install ffmpeg` |
| Remotion | Draws and renders your video, on this Mac | `cd petri-connect/video && npm install` (step 1 below) |
| Google Chrome | Remotion records each frame in it | `brew install --cask google-chrome`, or set `PETRI_CHROME` to another Chrome |
| Claude Code, signed in | Reads sites, breaks videos down, writes scripts and storyboards, on your own Claude plan | `npm install -g @anthropic-ai/claude-code`, then run `claude` once to sign in |
| whisper.cpp and a model | Hears every word of a voice or your own take, on this Mac | `brew install whisper-cpp`, then put `ggml-large-v3-turbo-q5_0.bin` in `~/.cache/whisper/` |
| A One account and its CLI | Your apps, connected once in One | withone.ai, then `npm install -g @withone/cli` |
| One's Connect SDK | The sign-in routes and the client that calls One | Step 2 below |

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
   git clone https://github.com/krish221997/petri.git && cd petri
   (cd petri && npm install)
   (cd petri-connect/video && npm install)
   ```
2. **One's Connect SDK.** The server loads its build from a folder named `connect` next to this
   repo:
   ```
   cd .. && git clone https://github.com/withoneai/connect.git && cd connect
   npm install && npm run build && cd ../petri
   ```
   Keep it somewhere else and set `PETRI_CONNECT_SDK=/path/to/connect/dist` in `petri-connect/.env`.
3. **Create your One Connect app.** It is defined in `petri/connect/one.connect.ts`. This opens
   One's setup page; approve it there, and the CLI writes the app's id and secret into the file:
   ```
   cp petri-connect/.env.example petri-connect/.env
   cd petri/connect && one connect create --env ../../petri-connect/.env && cd ../..
   ```
4. **Check `petri-connect/.env`** against the table below. It stays on your computer; never commit
   it.
5. **Start it**
   ```
   cd petri && npm start
   ```
   Open http://localhost:3000, press Connect with One, and pick your apps and their levels.

## Settings (`petri-connect/.env`)

| Name | Needed | What it is |
|---|---|---|
| `ONE_CLIENT_ID` | yes | Your One Connect app's id (written by `one connect create`) |
| `ONE_CLIENT_SECRET` | yes | Its secret. Only the server uses it, when it swaps a sign-in code for tokens |
| `ONE_REDIRECT_URI` | yes | `http://localhost:3000/api/one/callback` (must match the app's redirect) |
| `ONE_PERMISSION_SET` | no | A saved set of apps and levels, if your app has more than one |
| `FIRECRAWL_API_KEY` | no | Reads sites when you have no Firecrawl connection in One |
| `PETRI_PORT` | no | Default 3000 (change the redirect to match) |
| `PETRI_CONNECT_SDK` | no | Where the Connect SDK build is, if not next to this repo |
| `PETRI_CODE_MODEL` | no | The Claude model that writes each video (default `opus`; must be Opus 5.5 or newer) |
| `PETRI_CHROME` | no | Path to the Chrome Remotion renders with, when it isn't in /Applications |
| `PETRI_SECRETS` | no | `file` keeps the sealing key in `petri-connect/data/seal.key` (0600) instead of the Keychain |

`one connect create` may also write a connect key. Petri doesn't use it: it signs in with tokens
(below).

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
`petri-connect/video/made/` (not in git), and "ask for a change" edits the same file.

A **breakout** is one video at 5x or more its creator's own average (the middle of their last 30
posts), from a creator who averages 300+ views over 5+ posts, with 0.5%+ liked and at least one
comment.

Everything is saved as JSON under `petri-connect/data/` (not in git). Every search is kept.

## Safety

- The server listens on 127.0.0.1 and ::1 only. Calls that change anything must come from Petri's
  own page: requests from other sites or other localhost ports are refused.
- Sign-in tokens are sealed per user. `data/` is 0700 and `tokens.json` is 0600.
- Claude Code runs with no tools; it only reads what Petri sends it.
- Never in git: `.env`, `data/` (sessions, sign-ins, reads, searches, makes, media), renders.

## For design work

`npm run proto` in `petri/` serves the design prototype on http://127.0.0.1:5830/v12. The design
language is One's brand book: Forest, Stone, Ink, Lavender, Mint; Roboto Serif, Instrument Sans,
JetBrains Mono.
