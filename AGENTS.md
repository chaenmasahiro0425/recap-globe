# recap-globe

Turns one year of travel into a vertical globe video. Everything runs on the user's computer.

- To make a video for the user, follow `.claude/skills/recap-globe/SKILL.md`.
- `my-trips/` holds the user's private files. Never commit, upload or quote them. Never open or print `my-trips/calendar-url.txt`.
- Code: `web/parse.js` files to one route, `web/engine.js` draws any moment of the film, `web/beat.js` music, `web/export.js` MP4, `src/make.js` runs the page in a hidden Chrome, `src/cli.js` commands.
- No dependencies and no build step. Run `npm test` after changing the parser, and make one short video after changing anything else.
