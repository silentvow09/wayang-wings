# wayang-wings

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/silentvow09/wayang-wings/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/silentvow09/wayang-wings/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Wayang Wings — Golden Bay Mail Run** is an original flight game in plain JavaScript and canvas. The dawn post must cross a fictional archipelago in one little red mail plane: thread every golden mail ring, dodge the storm cells, catch drifting sky lanterns to top up the tank, then put her down gently on the lit island runway.

Three routes carry the mail from first light to full night — **Golden Bay Dawn** (8 rings over a rose-gold bay), **Volcano Strait** (10 rings past a smoking volcano and its storm cells) and **Lantern Night** (12 rings under the stars, landing by runway lights and PAPI lamps). You fly a chase view over recognisable terrain — sea, palm islands with lit villages, lighthouses, mountain ridges — with the aircraft in frame and a brass-rimmed instrument panel below: altimeter, airspeed and heading gauges, fuel, hull and throttle bars, a compass tape, wind readout and a route-progress strip with every ring ticked off. Rings pay 100 points times your combo (a dead-centre thread adds 50), storm hits cost hull and break the combo, near misses pay 25, and a gentle touchdown banks a bonus for fuel, hull and daylight to spare. Stall her and she sinks; run the tank dry, clip an island, or let darkness close in and the mail run ends in the bay.

Controls: arrow keys or A/D to bank, ↑/↓ to climb and dive, or simply move the mouse; W/S for throttle (Shift full, Ctrl idle); P or Esc pauses, M mutes, R restarts, Enter advances. Everything is drawn with canvas gradients and shapes — no image files, no dependencies, no network — and all sound (propeller drone, wind, ring chimes, thunder, fanfares) is synthesised live with WebAudio.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step and no dependencies — Node 22 and a browser are all you need. (Opening `game/index.html` straight from disk works too.)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
