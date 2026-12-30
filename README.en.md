<div align="center">

# recap-globe

**Ask Claude Code or Codex. Get your year of travel as a vertical globe video.**

<img src="docs/demo.gif" width="240" alt="Sample video">

[日本語](README.md) · English

</div>

```text
make my 2026 travel recap
```

- Give it your trips in two ways: **drop files** or **connect an API**. The agent collects and checks them with you
- 1080×1920, 60 fps MP4, ready for Reels, TikTok and X
- Comes with a tune the program plays itself, so it is safe to post
- Rendering needs no API key and costs nothing extra

## Start

You need [Claude Code](https://claude.com/claude-code) or [Codex](https://developers.openai.com/codex), [Node.js](https://nodejs.org/) 20+, and Google Chrome or Edge.

```bash
git clone https://github.com/chaenmasahiro0425/recap-globe.git
cd recap-globe
```

Open `claude` or `codex` there and ask: "Make my 2026 travel recap. I live in Tokyo." The skill is included, so there is nothing to set up. You get a list to check, then `recap-2026.mp4`.

> **Codex** will ask to run outside its sandbox, because rendering starts Chrome. Approve it to continue.

## Two ways to give it your trips

### 📁 A. Drop files into `my-trips/`

| File | How to get it |
|---|---|
| 📅 **Google Calendar** (.ics) | Settings → Import & export → Export, then unzip. Flights added from Gmail are read too |
| 📷 **Photos** (JPEG, HEIC on a Mac) | Photos with a location find their city. Put the others, and videos, in `my-trips/photos/<city>/` |
| 📍 **Google Maps Timeline** (.json) | Android: Settings → Location → Timeline → Export. iPhone: Maps settings → Export Timeline data |
| 📄 **Spreadsheet** (.csv) | Two columns: `date` and `city`. **Add a row for the day you came home, too** ([example](examples/trips.csv)) |

### 🔌 B. Connect an API

- **Connector / MCP**: connect Google Calendar or Gmail to Claude Code or Codex, and the agent looks for flights and bookings. The most accurate way
- **Secret iCal address**: on a computer, Google Calendar settings → your calendar → "Secret address in iCal format". Paste it into `my-trips/calendar-url.txt`
- **Google Calendar API**: save an `events.list` response as `my-trips/calendar.json`. It is read as it is

The secret address works like a password. Put it in the file, not in the chat. Git ignores everything in `my-trips/`.

## Without an AI

```bash
npm run make -- my-trips --list    # only list the trips
npm run make -- my-trips           # make the video
```

A 15-second video takes about a minute the first time (it loads satellite images) and 20 seconds after that on an Apple silicon Mac. Or use the page: `npm start`, or https://chaenmasahiro0425.github.io/recap-globe/, which also has a sample.

<img src="docs/app.png" alt="The app">

## Good to know

- On the page, HEIC cannot be shown and photos without a location need "+ photo"
- If `my-trips/trips.json` exists, it alone decides the route ([example](examples/trips.json))
- Calendars often keep cancelled or changed flights. Check the list
- The final trip home is added for you. Remove it if you did not go home
- Distances are great-circle distances between cities, not the exact route flown
- The video is made on your computer. The only network traffic is satellite images from NASA and the calendar address you wrote yourself. NASA's servers can see which map areas were requested
- **What an AI agent reads, such as your trip list or mail, goes to the company that runs it.** Use "Without an AI" to avoid that
- The video shows cities and months. **Post it after you are back**

## Code

`.claude/skills/recap-globe` agent instructions (Codex reads the same through `.agents/skills`) · `src/make.js` folder to MP4 through a hidden Chrome · `web/parse.js` files to one route · `web/engine.js` draws any moment of the film · `web/beat.js` music · `web/export.js` MP4 via WebCodecs. Run `npm test`.

## License

Code: [MIT](LICENSE). Uses MapLibre GL JS (BSD-3), exifr (MIT), mp4-muxer (MIT), flag-icons (MIT), Bebas Neue (OFL), NASA Blue Marble via [NASA GIBS](https://earthdata.nasa.gov/gibs), Natural Earth and OurAirports (public domain).

Made by [Chaen](https://x.com/masahirochaen)
