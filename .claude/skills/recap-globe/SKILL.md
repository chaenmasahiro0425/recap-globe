---
name: recap-globe
description: Makes a vertical globe video of one year of travel (MP4), end to end. Collects the trips from files the user drops in my-trips/ or from connected services (Google Calendar, Gmail), checks them with the user, then renders the video with one command. Use for "make my 2026 travel recap", "year in travel video", "2026年の旅の動画を作って", "1年の振り返りを地球儀で".
---

# recap-globe

You do the whole job: collect, check with the user, render, look at the result. The user should not have to open the app. Speak the user's language.

Run commands in the recap-globe repository (its package.json is named `recap-globe`). If you are elsewhere, clone `https://github.com/chaenmasahiro0425/recap-globe` first. Needs Node.js 20+ and Google Chrome or Edge. There is nothing to install.

## 1. Choose how to get the trips

Look in `my-trips/` first. If it has files, go with A and say so. If it only has README.md, ask once: files or connect? Also ask the year and home city if you cannot tell.

**A. Files.** The user puts any of these in `my-trips/`: calendar `.ics`, Google Maps Timeline `.json`, `.csv` with `date,city`, photos. Go to step 2.

**B. Connect.** Use what is already connected. Read only what you need, and never change, send or delete anything.
- *Calendar connector or MCP (Google Calendar etc.)*: search the year for flights, trains and hotels. Search several words, such as `Flight to`, `フライト`, `新幹線`, `Hotel`, `Stay at`, and the user's airlines. Follow every page of results.
- *Mail connector or MCP (Gmail etc.)*: search the year for booking confirmations, e-tickets, and also cancellations and changes.
- *A Google CLI or API access the user already has*: save the Calendar API `events.list` response as `my-trips/calendar.json`. recap-globe reads that format as it is.
- *Nothing connected*: ask the user to put the calendar's secret iCal address in `my-trips/calendar-url.txt` themselves (Google Calendar on a computer: Settings, the calendar's name, "Secret address in iCal format"). It works like a password. Do not ask for it in chat, open the file, or print it.

From connectors, write what you found to `my-trips/trips.json` (format below). Keep it to dates, places and mode.

## 2. List the trips

**Codex: every `node src/cli.js make` command has to run outside the sandbox**, because the sandbox does not let Chrome start on a Mac. Ask for that approval on the first try and tell the user why: it starts a hidden Chrome, opens a local port and downloads satellite images from NASA. Do not look for a workaround inside the sandbox. If approval is refused, give the user the command to run in their own terminal.

```bash
node src/cli.js make my-trips --year 2026 --home Tokyo --list --save
```

This prints the trips and saves them to `my-trips/trips.json` if that file is not there yet. From then on `trips.json` decides the route and the other files only add photos. To start over from the files, move `trips.json` away.

`note: Could not find on the map` lists places that were left out of the route. Never skip it: tell the user, and add each one to `trips.json` with a name, country code and coordinates, or with a bigger city nearby if the user prefers.

## 3. Check with the user. Do not skip this

Show a short table: date, from, to, mode. Point out anything odd: a city visited for zero days, two trips on the same day, a gap, a missing way home (for example Rome in May straight to Seoul in September: ask when they came back, and add that row), a booking that was cancelled or changed, "way home, added". Where two sources disagree, show both. Never invent a trip. Ask what to fix and what to keep private, then edit `trips.json` and list again.

```json
{ "year": "2026", "home": "Tokyo", "comeHome": false, "trips": [
  { "date": "2026-02-03", "from": "HND", "to": "ICN", "mode": "flight" },
  { "date": "2026-04-04", "from": "Tokyo", "to": "Kyoto", "mode": "train" },
  { "date": "2026-07-18", "to": { "name": "Lungern", "ja": "ルンゲルン", "cc": "ch", "lat": 46.786, "lng": 8.16 }, "mode": "flight" }
] }
```

- `date`: YYYY-MM-DD, or YYYY-MM if the day is unknown
- `from`, `to`: airport code, city name in English or Japanese, or name + country code + coordinates for a small place. `from` can be left out
- `mode`: `flight` or `train` (any ground travel)
- `comeHome: false`: do not add a trip home at the end

## 4. Photos (optional, but they make the video)

Photos with a location go to their city by themselves. Put the others, and all videos, in `my-trips/photos/<city>/`. Up to three per stop. Copy, do not move, the user's originals. HEIC is converted on a Mac.

## 5. Render

```bash
node src/cli.js make my-trips --lang en --out recap-2026.mp4
```

`--lang ja` for Japanese labels. Also `--title "2026 RECAP"`, `--subtitle "EVERYWHERE I WENT"`, `--music song.mp3`, `--fps 30`. Allow a few minutes. An existing file is never replaced: read the `saved:` line for the real name. All options: `node src/cli.js make --help`.

If Chrome is missing, run `npm start` and tell the user to drop `trips.json` on the page.

## 6. Look at it before you hand it over

If `ffmpeg` is there, make a contact sheet, open it, and check the title, city names, photos and the final numbers against the list:

```bash
ffmpeg -v error -y -i recap-2026.mp4 -vf "fps=1/2,scale=180:-1,tile=8x4" -frames:v 1 .cache/check.jpg
```

Then give the user the file path, the totals and what you left out. Do not post the video anywhere. Do not commit anything from `my-trips/`. Mention that a travel video is best posted after coming home.
