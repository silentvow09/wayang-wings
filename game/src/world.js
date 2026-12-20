// Wayang Wings — the world: three mail routes over a fictional archipelago,
// their light, weather and course furniture. Everything is generated from a
// seed, so a route is the same every flight and screenshots are honest.
(function () {
  'use strict';
  var WW = window.WW = window.WW || {};

  // Small deterministic PRNG (mulberry32) so courses never change mid-flight.
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // The three routes. Palettes drive sky, sea, terrain and instrument light.
  var ROUTES = [
    {
      name: 'Route 1 · Golden Bay Dawn',
      short: 'GOLDEN BAY',
      rings: 8,
      storms: 2,
      wind: 2.2,
      fuel: 100,
      parSeconds: 150,
      palette: {
        skyTop: '#2b3a7a', skyMid: '#b85c7e', skyLow: '#ffb36b', horizonGlow: '#ffd9a0',
        sun: '#fff3c4', sunCore: '#fffbe8', seaTop: '#e8906f', seaMid: '#3e6f9e', seaDeep: '#1d3f66',
        farRidge: '#5a4a86', nearRidge: '#3c3568', island: '#2e5d4f', islandDark: '#1f4238',
        sand: '#f2d49b', cloud: 'rgba(255,214,190,0.92)', cloudShade: 'rgba(214,140,160,0.55)',
        stars: 0.25, night: 0
      }
    },
    {
      name: 'Route 2 · Volcano Strait',
      short: 'VOLCANO STRAIT',
      rings: 10,
      storms: 5,
      wind: 4.5,
      fuel: 100,
      parSeconds: 170,
      palette: {
        skyTop: '#3d7dc4', skyMid: '#7fb6dd', skyLow: '#dcefe8', horizonGlow: '#ffffff',
        sun: '#fff8d8', sunCore: '#ffffff', seaTop: '#9fd4d2', seaMid: '#2e7fa8', seaDeep: '#174a73',
        farRidge: '#6d8cae', nearRidge: '#476b8a', island: '#2f7a4e', islandDark: '#1e5636',
        sand: '#f4e2ac', cloud: 'rgba(255,255,255,0.95)', cloudShade: 'rgba(150,180,205,0.5)',
        stars: 0, night: 0
      }
    },
    {
      name: 'Route 3 · Lantern Night',
      short: 'LANTERN NIGHT',
      rings: 12,
      storms: 6,
      wind: 5.5,
      fuel: 100,
      parSeconds: 195,
      palette: {
        skyTop: '#060b2e', skyMid: '#1c2a63', skyLow: '#5b4a8f', horizonGlow: '#c9a6ff',
        sun: '#f4f0ff', sunCore: '#ffffff', seaTop: '#4a5fa8', seaMid: '#1c3568', seaDeep: '#0a1c40',
        farRidge: '#2c3568', nearRidge: '#1b2249', island: '#173f38', islandDark: '#0f2b27',
        sand: '#cbb98d', cloud: 'rgba(120,130,190,0.85)', cloudShade: 'rgba(60,70,130,0.6)',
        stars: 1, night: 1
      }
    }
  ];

  var RING_RADIUS_M = 26;      // a generous hoop for a little mail plane
  var RING_SPACING_M = 460;    // metres between mail rings
  var FIRST_RING_M = 620;      // metres from takeoff to ring one

  // Build one route's course: rings to thread, storm cells to dodge,
  // islands to admire (and not hit), lanterns that top up the tank.
  function buildCourse(routeIndex, seed) {
    var route = ROUTES[routeIndex];
    var rng = makeRng(seed * 7919 + routeIndex * 104729 + 17);
    var objects = [];
    var lx = 0, alt = 150;
    var i, d;

    for (i = 0; i < route.rings; i++) {
      d = FIRST_RING_M + i * RING_SPACING_M;
      lx = clamp(lx + (rng() * 2 - 1) * 46, -52, 52);
      alt = clamp(alt + (rng() * 2 - 1) * 78, 78, 248);
      objects.push({
        kind: 'ring', dist: d, lx: lx, alt: alt, radius: RING_RADIUS_M,
        number: i + 1, done: false, hit: false, spin: rng() * Math.PI * 2
      });
      // A drifting sky lantern near some rings: catch it for fuel.
      if (i % 2 === 1) {
        objects.push({
          kind: 'lantern', dist: d + 215, lx: clamp(lx + (rng() * 2 - 1) * 34, -58, 58),
          alt: clamp(alt + (rng() * 2 - 1) * 46, 66, 262), done: false, bob: rng() * 6.28
        });
      }
    }

    var courseEnd = FIRST_RING_M + route.rings * RING_SPACING_M;
    for (i = 0; i < route.storms; i++) {
      d = 980 + i * ((courseEnd - 700) / Math.max(1, route.storms)) + rng() * 260;
      objects.push({
        kind: 'storm', dist: d, lx: (rng() * 2 - 1) * 56,
        alt: 120 + rng() * 130, radius: 34 + rng() * 12,
        done: false, flash: rng() * 4, seed: rng() * 100
      });
    }

    // Islands scattered either side of the course, a volcano among them.
    for (i = 0; i < 15; i++) {
      d = 240 + i * (courseEnd / 14) + rng() * 320;
      var side = i % 2 === 0 ? -1 : 1;
      objects.push({
        kind: 'island', dist: d, lx: side * (95 + rng() * 150),
        width: 110 + rng() * 140, height: 38 + rng() * 72,
        volcano: routeIndex === 1 && i === 7,
        lighthouse: i % 5 === 3, houses: 2 + Math.floor(rng() * 4),
        seed: rng() * 100, done: false
      });
    }

    // Soft clouds to fly past (pure scenery, no collision).
    for (i = 0; i < 26; i++) {
      objects.push({
        kind: 'cloud', dist: 180 + rng() * courseEnd, lx: (rng() * 2 - 1) * 130,
        alt: 90 + rng() * 230, width: 34 + rng() * 52, seed: rng() * 100, done: false
      });
    }

    // The destination: a lit island runway after the last ring.
    var runway = {
      kind: 'runway', dist: courseEnd + 760, lx: 0, alt: 0,
      width: 190, done: false, seed: 7
    };
    objects.push(runway);

    objects.sort(function (a, b) { return b.dist - a.dist; });
    return { objects: objects, runway: runway, length: runway.dist };
  }

  WW.makeRng = makeRng;
  WW.clamp = clamp;
  WW.lerp = lerp;
  WW.ROUTES = ROUTES;
  WW.buildCourse = buildCourse;
  WW.RING_RADIUS_M = RING_RADIUS_M;
})();
