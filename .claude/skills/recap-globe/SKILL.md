---
name: recap-globe
description: Collects a year of trips from whatever the user has (calendar export, booking emails, photos, notes, spreadsheets) and writes trips.json for recap-globe, which turns it into a vertical globe video. Use for "make my 2026 recap video", "year in travel video", "1年の旅を動画にして", "2026年の振り返りを地球儀で".
---

# recap-globe

Goal: a correct `trips.json`, then a video the user is happy to post.

1. Ask which year, which city is home, and which sources you may read. Read only those.
2. Collect every leg. Good sources, in order of trust:
   1. Airline and rail booking confirmations
   2. Calendar events that name a flight or train
   3. Photo GPS (`exiftool -csv -GPSLatitude# -GPSLongitude# -DateTimeOriginal <folder>`)
   4. Hotel bookings and notes
3. Clean up. Drop cancelled and rebooked trips. Merge the same flight found in two places. If two sources disagree, show both and ask. Never invent a trip.
4. Show the list as a table (date, from, to, mode, source) and let the user remove anything private.
5. Write `trips.json`:

```json
{ "trips": [
  { "date": "2026-02-03", "from": "HND", "to": "ICN", "mode": "flight" },
  { "date": "2026-04-04", "from": "Tokyo", "to": "Kyoto", "mode": "train" },
  { "date": "2026-07-18", "to": { "name": "Lungern", "cc": "ch", "lat": 46.786, "lng": 8.16 }, "mode": "flight" }
] }
```

   - `date`: YYYY-MM-DD, or YYYY-MM when the day is unknown
   - `from` / `to`: airport code, city name, or an object with coordinates for small places. `from` is optional
   - `mode`: `flight` or `train`
   - No names, booking numbers, addresses or prices. The file does not need them
6. Run `npm start`, tell the user to drop `trips.json` on the page, add photos with "+ photo", then press "Save video".

Do not post the video or commit `trips.json`. Remind the user to post trips after they are back.
