# Make yours v11 · the shared contract

One video = one Remotion project, drawn from one **storyboard** (a JSON "board").
Three parts meet here; each part owns its own files and never edits the others'.

| Part | Owns | Gives the others |
|---|---|---|
| Breakdown | `pipelines/breakdown.mjs`, `lib/words.mjs` | `savedBreakdown(uid, id)`, `startBreakdown(uid, host, id, {fresh})`, `breakdownState(uid, host, id)`, `bdFile(uid, name)`, `wordsOf(file)` |
| Engine | `video/**` (Remotion project + `video/render.mjs`) | `renderVideo(...)`, `renderStills(...)`, `video/scenes.json` |
| Board + app | `pipelines/board.mjs`, `server.mjs` routes, `petri/src/live/make/*` | the board JSON, the routes, the screens |

Rules for every part: no installs (Remotion comes from `~/Desktop/ideas/nummo-launch/node_modules` through a symlink), no paid calls, nothing committed. Claude only through `lib/ai.mjs`.

## 1 · Words (lib/words.mjs)

`wordsOf(file) -> Promise<{ w: string, s: number, e: number }[]>`: every spoken word with start and end in seconds, from local whisper-cli (`/opt/homebrew/bin/whisper-cli`, model `~/.cache/whisper/ggml-large-v3-turbo-q5_0.bin`). Free. Cached beside the file as `<file>.words.json`. Works on mp3, wav and mp4.

## 2 · Breakdown (data/breakdowns/<uid>/<id>.json)

```jsonc
{
  "id": "ig-Dd6NIc8CR1t", "at": "ISO", "source": { "file": "<media-relative path>", "secs": 143.2, "w": 720, "h": 1280, "fps": 30 },
  "stats": { "moments": 118, "shots": 71, "avgShot": 2.0, "cutsPer10s": 5.0, "longestHold": 6.1 },
  "moments": [
    { "i": 0, "t": 0.0, "end": 1.4, "cut": true, "thumb": "ig-dd6nic8cr1t/m000.jpg",
      "what": "one plain line: what the viewer sees",
      "kind": "drawn character | person talking | text card | number | chart | app screen | footage | AI footage | screen recording | other",
      "text": "words on screen, short", "motion": "pop | slide | zoom | count | cut | still | other", "people": false, "says": "words spoken during it" }
  ],
  "words": [{ "w": "Your", "s": 0.12, "e": 0.3 }],
  "grammar": {
    "summary": "one paragraph: how this video is built",
    "rules": ["A new picture every 2 s on average; nothing holds longer than 6 s", "..."],
    "recurring": [{ "name": "Two flat drawn characters", "share": 0.7 }],
    "captions": "how words appear on screen", "palette": ["#F2F0E6"], "music": "what plays under it",
    "beats": [{ "label": "Hook", "start": 0, "end": 3.6, "moments": 3, "note": "..." }],
    "kind": "graphics | person | story | mixed", "needsPerson": false,
    "route": "graphics | film | story | avatar", "why": "why that route"
  }
}
```

Thumbs are served at `/api/make/bd/<thumb>`; `bdFile(uid, name)` returns the absolute path or null.

## 3 · The board (stored in the make file as `m.board`)

```jsonc
{
  "v": 1, "at": "ISO", "route": "graphics | film | story | avatar",
  "fps": 30, "w": 1080, "h": 1920, "secs": 107.4,
  "theirs": { "moments": 118, "avgShot": 2.0 },            // the density to match
  "look": {
    "bg": "#0B0B0D", "surface": "#FDFBF1", "ink": "#14152B", "inkOnBg": "#FFFFFF", "muted": "#8F8B80",
    "accent": "#BAB2FF", "accentInk": "#14152B", "action": "#4B55E6", "good": "#13865A", "bad": "#C93C33", "warn": "#B4561C",
    "fonts": { "display": "Geist", "body": "Geist", "numbers": "Geist", "mono": "Geist Mono" },
    "radius": 28, "mode": "dark | light"
  },
  "cast": [{ "id": "alex", "name": "Alex", "skin": "#E9B98F", "hair": "#2B2118", "hairStyle": "curly | short | long | bun | bald", "top": "#4B55E6", "bottom": "#14152B", "extra": "glasses | none" }],
  "audio": {
    "voice": { "key": "voice", "source": "eleven | you" } ,   // or null
    "music": { "key": "music", "gain": 0.12 },                 // or null
    "sfx": true
  },
  "words": [{ "w": "Your", "s": 0.12, "e": 0.3 }],         // the voice's words, for captions and timing
  "captions": { "style": "words | off", "place": "lower | middle" },
  "frames": [
    { "i": 0, "start": 0, "end": 1.9, "beat": "Hook", "scene": "headline",
      "props": { "lines": ["Your paycheck", "isn't the problem."] },
      "captions": false, "enter": "cut | pop | slide | zoom", "theirs": "what their video did here (structure only, never their words)",
      "needs": null }                                        // "ai" (an AI shot must be made) or "you" (their own recording)
  ]
}
```

Frames cover 0 to `secs` with no gaps. `start`/`end` are seconds on the voice. Each scene gets the voice words that fall inside its frame (times relative to the frame start) so it can land on the spoken word.

## 4 · Scenes (video/scenes.json is the source of truth; this is the first list)

| scene | for | props |
|---|---|---|
| `headline` | big words alone: hook, turn, payoff | `lines: string[] (1-3)`, `accent?: string`, `tone?: "plain" \| "stage" \| "alert"`, `kicker?: string` |
| `character` | a cast member acting a moment | `who`, `mood: happy \| neutral \| worried \| shocked \| shrug \| thinking \| proud`, `action?: stand \| walk-in \| wave \| point \| hold`, `holds?: payslip \| phone \| coffee \| wallet \| card \| jar \| key \| none`, `bubble?: string`, `label?: string`, `place?: plain \| home \| desk \| street \| shop` |
| `duo` | two cast members, one asks one answers | `left`, `right`, `speaker: left \| right`, `bubble?`, `moodLeft?`, `moodRight?` |
| `counter` | a money number moving | `label`, `from`, `to`, `prefix?`, `suffix?`, `tone?: neutral \| good \| bad`, `bar?: boolean`, `barFrom?`, `barTo?` (0-1), `days?: boolean`, `who?` |
| `number` | one figure that lands | `value: string`, `label`, `sub?`, `tone?: neutral \| good \| bad \| stage` |
| `rule` | a numbered rule / step / tip | `n`, `of`, `title`, `detail?`, `figure?`, `pct?`, `who?` |
| `split` | two things side by side | `left: {label, value, tone?}`, `right: {label, value, tone?}`, `verdict?` |
| `bars` | where money goes | `title`, `total?`, `items: {label, value, display, tone?}[] (2-6)`, `highlight?: index` |
| `ring` | shares of a whole | `title`, `center`, `items: {label, value, display, tone?}[] (2-6)`, `highlight?` |
| `list` | items ticked off | `title`, `items: string[] (2-6)`, `upTo?`, `tick?: boolean` |
| `notification` | a phone alert | `app`, `title`, `body`, `amount?`, `tone?` |
| `calendar` | time through a month | `from`, `to`, `label?`, `who?` |
| `quote` | a line with weight | `text`, `accent?` |
| `screen` | the real app on a phone | `screen: index`, `focus?: top \| middle \| bottom \| whole`, `caption?`, `callout?` |
| `end` | the last card | `line`, `screen`, `app`, `cta` |
| `clip` | footage from outside Remotion (their recording, an AI shot) | `src: asset key`, `from?: seconds`, `fit?: cover \| contain`, `audio?: boolean`, `overlay?: {kind: number \| headline, text}` |

## 5 · Engine API (video/render.mjs)

```js
renderVideo({ board, assets, out, onProgress }) -> Promise<{ file, secs, bytes }>
renderStills({ board, assets, frames: [{ i, at }], outDir, scale }) -> Promise<string[]>   // at = seconds
```

`assets`: `{ voice?: absPath, music?: absPath, screens: absPath[], fonts: [{ family, weight, style, file }], clips: { [key]: absPath } }`.
The engine serves assets itself during a render (a 127.0.0.1 server), caches its bundle, and uses the system Chrome.
