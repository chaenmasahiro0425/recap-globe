<div align="center">

# recap-globe

**Drop the files you already have. Get your year of travel as a vertical globe video.**

<img src="docs/demo.gif" width="240" alt="Sample video">

[日本語](README.md) · English

</div>

- **Free. No sign-up, no API key**
- **Your files never leave the browser.** There is no server to upload to
- 1080×1920 MP4, ready for Reels, TikTok and X
- Comes with a tune the browser plays itself, so it is safe to post

## Use it

**In the browser:** https://chaenmasahiro0425.github.io/recap-globe/ (Chrome or Edge on a computer). Press "Try with a sample" first.

**On your machine:** Node.js 20 or later, nothing else to install.

```bash
git clone https://github.com/chaenmasahiro0425/recap-globe.git
cd recap-globe
npm start
```

1. **Drop** your files on the page. You can mix them
2. **Check** the list of cities. Remove what you do not want to share
3. **Save.** A 30-second video takes about two minutes on an Apple silicon Mac

<img src="docs/app.png" alt="The app">

## Files it reads

| File | How to get it |
|---|---|
| 📅 **Google Calendar** (.ics) | Settings → Import & export → Export, then unzip. Flights added from Gmail are read too |
| 📷 **Photos** (JPEG) | Any photo that keeps its location. It opens when the plane lands in that city |
| 📍 **Google Maps Timeline** (.json) | Android: Settings → Location → Timeline → Export. iPhone: Maps settings → Export Timeline data |
| 📄 **Spreadsheet** (.csv) | Two columns are enough: `date` and `city` ([example](examples/trips.csv)) |
| 🤖 **Anything else** | Ask an AI to write `trips.json` ([example](examples/trips.json)) |

With **Claude Code**, open this folder and say "make my 2026 travel recap". The [skill](.claude/skills/recap-globe/SKILL.md) is included. With other assistants, paste this and attach your booking emails or notes:

```text
Turn these into one JSON file of my 2026 trips.

{ "trips": [
  { "date": "2026-02-03", "from": "HND", "to": "ICN", "mode": "flight" },
  { "date": "2026-04-04", "from": "Tokyo", "to": "Kyoto", "mode": "train" }
] }

- date is YYYY-MM-DD, or YYYY-MM if the day is unknown
- from and to are airport codes or city names in English
- mode is flight or train
- Leave out cancelled trips and duplicates
- Do not invent trips. Ask me about anything unclear
- No names, booking numbers or prices
```

## Good to know

- HEIC photos give their location, but browsers cannot show them. Export as JPEG
- Photos without a location, and all videos, are left out until you add them to a city with "+ photo"
- The final trip home is added for you. Remove it if you did not go home
- Distances are great-circle distances between cities, not the exact route flown
- The only network traffic is satellite images from NASA. NASA's servers can see which map areas were requested, never your files
- The video shows cities and months. **Post it after you are back**

## Code

`web/parse.js` files to one route · `web/engine.js` draws any moment of the film · `web/beat.js` music · `web/export.js` MP4 via WebCodecs. Run `npm test`.

## License

Code: [MIT](LICENSE). Uses MapLibre GL JS (BSD-3), exifr (MIT), mp4-muxer (MIT), flag-icons (MIT), Bebas Neue (OFL), NASA Blue Marble via [NASA GIBS](https://earthdata.nasa.gov/gibs), Natural Earth and OurAirports (public domain).

Made by [Chaen](https://x.com/masahirochaen)
