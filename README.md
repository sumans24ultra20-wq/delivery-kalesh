# Delivery Kalesh: Gully Rush

A Hinglish scooter-delivery racing game for the browser. Parcel uthao, chai piyo, rivals ko punch maaro, aur full kalesh machao. Built with vanilla JavaScript and Canvas 2D — no build step, no framework, and no runtime dependencies.

## Run it

```bash
npm start
```

Open `http://127.0.0.1:4173/`.

- Change port: `PORT=8080 npm start`
- Play from another device on the same network: `HOST=0.0.0.0 npm start`
- Any static file server works too, as long as `index.html` is served from the project root.

Node 20+ is recommended (developed on Node 26). There is nothing to install.

## How to play

Pick a mode, rider name, team, city, route, time of day, and difficulty. Then:

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | `A` / `D` or `←` / `→` | Left / Right buttons |
| Brake | `S` / `↓` | Brake button |
| Punch | `Space` / `F` | Punch button |
| Chai nitro | `Shift` / `N` | Chai button |
| Pause | `Esc` / `P` | Pause button |

**Delivery Race** — grab the parcel and cross the finish line before anyone else. If you cross empty-handed, you lose.

**Kalesh Deathmatch** — 75 seconds, no finish line. Whoever holds the parcel longest wins.

**Road rules**
- Auto, car, taxi, truck, bus, and cow are all hazards. Hitting traffic or going off-road kills your speed.
- Punch a nearby rival to make them drop the parcel.
- **Chai** = temporary nitro boost. **Jugaad** = shield that absorbs crashes.
- The parcel respawns ahead if it is left far behind.
- Settings and personal bests are saved in `localStorage` (`dk_settings_v1`, `dk_bests_v1`).

## Project structure

```
index.html          Single-page shell: home, setup, game, results
css/
  base.css          Fonts, design tokens, reset, shared buttons
  home.css          Home hero, live demo poster, how-to section
  setup.css         Race setup form and option cards
  game.css          HUD, countdown, pause overlay, touch controls
  results.css       Results banner, stats, standings
js/
  main.js           App controller: screens, form, lifecycle, HUD, results
  game.js           RAF game loop, keyboard input, audio/HUD wiring
  attract.js        Live demo race on the home page
  sim.js            Pure race/deathmatch simulation and bot AI
  track.js          Seeded road, scenery, traffic, pickup generation
  renderer.js       Pseudo-3D road renderer
  backdrop.js       Procedural sky, skyline and city landmarks
  fx-layer.js       Speed lines, dust, confetti, damage flash, scrims
  audio.js          Procedural WebAudio engine, music loop and SFX
  data.js           Cities, routes, brands, modes, copy, helpers
  sprites/          Procedural Canvas sprites (buildings, racers, vehicles…)
assets/fonts/       Local WOFF2 fonts (Bangers, Chakra Petch)
server.mjs          Dependency-free static dev server
tests/              Node test runner suites
```

## Tests

```bash
npm test
```

The suites cover:
- deterministic route/world generation for every city and route,
- full headless races and deathmatches with sanity checks on standings,
- the empty-handed finish rule (player is always ranked last and loses),
- parcel respawn behavior,
- Canvas renderer smoke coverage for race/deathmatch, day/night and both cities using a fake 2D context,
- static server routing, headers, missing files, and path traversal protection.

## Notes

- Audio starts only after the first game interaction, because browsers require a user gesture before WebAudio can play.
- The game pauses automatically if the tab loses visibility.
- Touch controls appear automatically on coarse-pointer devices.
- Everything visual is drawn or generated at runtime; the only binary assets are the local WOFF2 fonts.
