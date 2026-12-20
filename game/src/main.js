// Wayang Wings — Golden Bay Mail Run. Game state, flight model, input and
// the main loop. Steer the little red mail plane through golden rings over
// an archipelago at dawn, dodge storm cells, catch fuel lanterns, and land
// on the island runway — three routes, plain JavaScript, no dependencies.
(function () {
  'use strict';
  var WW = window.WW = window.WW || {};
  var clamp = WW.clamp;
  var lerp = WW.lerp;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var sound = new WW.SoundEngine();
  var params = new URLSearchParams(window.location.search);
  var SEED = parseInt(params.get('seed') || '20261220', 10) || 20261220;
  var SHOT = params.get('shot');
  var TEST = params.get('test');

  var W = 1280, H = 720;
  function resize() {
    W = Math.min(window.innerWidth || 1280, 1920);
    H = Math.min(window.innerHeight || 720, 1200);
    canvas.width = W;
    canvas.height = H;
  }
  window.addEventListener('resize', resize);
  resize();

  function loadBest() {
    try { return parseInt(window.localStorage.getItem('wayang-wings-best') || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function saveBest(v) {
    try { window.localStorage.setItem('wayang-wings-best', String(v)); } catch (e) { /* private mode */ }
  }

  var st = {
    mode: 'title',           // title | flying | paused | routeDone | gameover | victory
    phase: 'rings',          // rings | landing
    time: 0,
    routeIndex: 0,
    route: WW.ROUTES[0],
    palette: WW.ROUTES[0].palette,
    objects: [],
    runway: null,
    courseLength: 1,
    dist: 0,
    plane: { lx: 0, alt: 150, speed: 112, throttle: 0.55, bank: 0, pitch: 0, bankLag: 0, pitchLag: 0, heading: 90, vspeed: 0 },
    score: 0, best: loadBest(), combo: 1,
    ringsHit: 0, ringsTotal: 0, ringsPassed: 0,
    totalRingsHit: 0, totalRings: 0,
    fuel: 100, hull: 100,
    timeLeft: 150, elapsed: 0, totalElapsed: 0, totalTimeText: '0:00',
    wind: 0, shake: 0, flash: 0,
    message: null, popups: [],
    endReason: ''
  };
  WW.game = st;

  function say(text, sub, seconds) {
    st.message = { text: text, sub: sub || '', until: st.time + (seconds || 2.6) };
  }
  function popup(text, color, size) {
    st.popups.push({ text: text, color: color || '#ffd166', size: size || 27, x: W / 2, y: H * 0.4, born: st.time });
    if (st.popups.length > 6) st.popups.shift();
  }

  function setupRoute(index) {
    st.routeIndex = index;
    st.route = WW.ROUTES[index];
    st.palette = st.route.palette;
    var course = WW.buildCourse(index, SEED);
    st.objects = course.objects;
    st.runway = course.runway;
    st.courseLength = course.length;
    st.dist = 0;
    st.phase = 'rings';
    st.ringsHit = 0;
    st.ringsPassed = 0;
    st.ringsTotal = st.route.rings;
    st.fuel = st.route.fuel;
    st.hull = Math.min(100, st.hull + 25);
    st.timeLeft = st.route.parSeconds;
    st.elapsed = 0;
    st.combo = 1;
    st.plane.lx = 0;
    st.plane.alt = 150;
    st.plane.speed = 112;
    st.plane.throttle = 0.55;
    st.plane.bank = 0;
    st.plane.pitch = 0;
    st.wind = st.route.wind;
  }

  function startGame() {
    st.score = 0;
    st.totalRingsHit = 0;
    st.totalRings = WW.ROUTES.reduce(function (sum, r) { return sum + r.rings; }, 0);
    st.totalElapsed = 0;
    st.hull = 100;
    setupRoute(0);
    st.mode = 'flying';
    say(st.route.name, 'Thread the golden mail rings — W/S throttle, arrows or mouse to steer', 3.4);
    sound.unlock();
    sound.click();
  }

  function nextRoute() {
    setupRoute(st.routeIndex + 1);
    st.mode = 'flying';
    say(st.route.name, st.routeIndex === 2 ? 'Lanterns lit — mind the storms' : 'Volcano on the strait — mind the storm cells', 3.2);
    sound.click();
  }

  function endGame(reason) {
    st.mode = 'gameover';
    st.endReason = reason;
    if (st.score > st.best) { st.best = st.score; saveBest(st.best); }
    sound.setFlight(0, 0, false);
    sound.fanfare(false);
  }

  function landed() {
    var bonus = Math.round(st.fuel * 4 + st.hull * 3 + Math.max(0, st.timeLeft) * 6);
    st.score += bonus;
    popup('TOUCHDOWN +' + bonus, '#3dff8e', 34);
    sound.fanfare(true);
    sound.setFlight(0, 0, false);
    if (st.routeIndex >= WW.ROUTES.length - 1) {
      st.mode = 'victory';
      var total = Math.round(st.totalElapsed + st.elapsed);
      st.totalTimeText = Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
      if (st.score > st.best) { st.best = st.score; saveBest(st.best); }
    } else {
      st.mode = 'routeDone';
      st.totalElapsed += st.elapsed;
    }
  }

  // ---- input -------------------------------------------------------------
  var keys = {};
  var mouse = { x: 0.5, y: 0.5, activeUntil: -1 };
  window.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase();
    keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) ev.preventDefault();
    sound.unlock();
    if (k === 'm') { popup(sound.toggleMute() ? 'SOUND OFF' : 'SOUND ON', '#bfe8ff', 20); return; }
    if (k === 'p' || k === 'escape') {
      if (st.mode === 'flying') { st.mode = 'paused'; sound.setFlight(0, 0, false); }
      else if (st.mode === 'paused') st.mode = 'flying';
      return;
    }
    if (k === 'r' && (st.mode === 'flying' || st.mode === 'paused' || st.mode === 'gameover')) { startGame(); return; }
    if (k === 'enter' || k === ' ') advance();
  });
  window.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', function (ev) {
    mouse.x = ev.clientX / Math.max(1, window.innerWidth);
    mouse.y = ev.clientY / Math.max(1, window.innerHeight);
    mouse.activeUntil = st.time + 4;
  });
  canvas.addEventListener('click', function () { sound.unlock(); advance(); });
  canvas.addEventListener('touchstart', function (ev) {
    sound.unlock();
    if (st.mode !== 'flying') { advance(); return; }
    var t = ev.touches[0];
    mouse.x = t.clientX / Math.max(1, window.innerWidth);
    mouse.y = t.clientY / Math.max(1, window.innerHeight);
    mouse.activeUntil = st.time + 2;
  }, { passive: true });

  function advance() {
    if (st.mode === 'title' || st.mode === 'gameover' || st.mode === 'victory') startGame();
    else if (st.mode === 'routeDone') nextRoute();
    else if (st.mode === 'paused') st.mode = 'flying';
  }

  function readInput() {
    var bank = 0, pitch = 0;
    if (keys['arrowleft'] || keys['a']) bank -= 1;
    if (keys['arrowright'] || keys['d']) bank += 1;
    if (keys['arrowup']) pitch += 1;
    if (keys['arrowdown']) pitch -= 1;
    if (keys['w']) st.plane.throttle = clamp(st.plane.throttle + 0.012, 0, 1);
    if (keys['s']) st.plane.throttle = clamp(st.plane.throttle - 0.012, 0, 1);
    if (keys['shift']) st.plane.throttle = 1;
    if (keys['control']) st.plane.throttle = 0.08;
    if (bank === 0 && pitch === 0 && st.time < mouse.activeUntil && st.mode === 'flying') {
      bank = clamp((mouse.x - 0.5) * 2.6, -1, 1);
      pitch = clamp((0.52 - mouse.y) * 2.6, -1, 1);
      if (Math.abs(bank) < 0.07) bank = 0;
      if (Math.abs(pitch) < 0.07) pitch = 0;
    }
    return { bank: bank, pitch: pitch };
  }

  // ---- simulation ----------------------------------------------------------
  function crossObject(obj) {
    var plane = st.plane;
    var dx = plane.lx - obj.lx;
    var dy = plane.alt - (obj.alt || 0);
    if (obj.kind === 'ring') {
      obj.done = true;
      st.ringsPassed++;
      if (Math.sqrt(dx * dx + dy * dy) <= obj.radius + 7) {
        obj.hit = true;
        st.ringsHit++;
        st.totalRingsHit++;
        var gained = 100 * st.combo + (Math.sqrt(dx * dx + dy * dy) < 9 ? 50 : 0);
        st.score += gained;
        popup('✉ +' + gained + (st.combo > 1 ? '  ×' + st.combo : ''), '#ffd166', 30);
        st.combo = Math.min(8, st.combo + 1);
        st.fuel = clamp(st.fuel + 3, 0, 100);
        st.flash = Math.max(st.flash, 0.16);
        sound.ringChime(st.combo);
      } else {
        st.combo = 1;
        popup('MISSED RING ' + obj.number, '#ff8a80', 22);
        sound.missBuzz();
      }
      if (st.ringsPassed >= st.ringsTotal && st.phase === 'rings') {
        st.phase = 'landing';
        say('All rings flown — final approach', 'Centre up, sink below 180 ft, slow under 100 kt, land on the lit strip', 4);
      }
    } else if (obj.kind === 'lantern') {
      if (Math.sqrt(dx * dx + dy * dy) <= 32) {
        obj.done = true;
        st.fuel = clamp(st.fuel + 16, 0, 100);
        st.score += 40;
        popup('🏮 +FUEL', '#ffb84d', 24);
        sound.lanternChime();
      } else obj.done = true;
    } else if (obj.kind === 'storm') {
      obj.done = true;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d <= obj.radius + 9) {
        st.hull -= 17;
        st.combo = 1;
        st.shake = 1;
        st.flash = 0.5;
        plane.speed = Math.max(58, plane.speed - 16);
        popup('⚡ STORM HIT — HULL ' + Math.max(0, Math.round(st.hull)) + '%', '#ff8a80', 24);
        sound.thunder();
        if (st.hull <= 0) endGame('A storm cell tore the little plane apart.');
      } else if (d <= obj.radius + 30) {
        st.score += 25;
        popup('CLOSE! +25', '#bfe8ff', 20);
      }
    } else if (obj.kind === 'island') {
      obj.done = true;
      if (Math.abs(dx) < obj.width * 0.3 && plane.alt < obj.height + 10) {
        st.hull -= 34;
        st.shake = 1;
        popup('TERRAIN! HULL ' + Math.max(0, Math.round(st.hull)) + '%', '#ff5147', 26);
        sound.thunder();
        plane.alt = obj.height + 46;
        if (st.hull <= 0) endGame('She clipped an island ridge in the half-light.');
      }
    } else if (obj.kind === 'runway') {
      if (st.phase !== 'landing') return;
      var centred = Math.abs(plane.lx) <= 20;
      var low = plane.alt <= 56 && plane.alt >= 7;
      var slow = plane.speed <= 101;
      if (centred && low && slow) {
        landed();
      } else {
        obj.dist += 980;
        st.courseLength = obj.dist;
        st.fuel = clamp(st.fuel - 6, 0, 100);
        st.timeLeft = Math.max(st.timeLeft, 42);
        var why = !centred ? 'off centreline' : (!low ? (plane.alt > 56 ? 'too high' : 'too low') : 'too fast');
        say('Go around — ' + why, 'Circle back: centre, below 180 ft, under 100 kt', 3.4);
        popup('GO AROUND', '#ffb84d', 26);
        sound.missBuzz();
        if (st.fuel <= 0) endGame('The tank ran dry on the go-around.');
      }
    }
  }

  function step(dt, input) {
    var plane = st.plane;
    st.elapsed += dt;
    st.timeLeft -= dt;
    if (st.timeLeft <= 0) { endGame('Darkness closed over the bay before the mail got home.'); return; }

    // Wind wanders slowly; stronger on later routes.
    st.wind = st.route.wind * Math.sin(st.time * 0.23 + st.routeIndex * 2.1)
      + st.route.wind * 0.45 * Math.sin(st.time * 0.71);

    plane.bank = lerp(plane.bank, input.bank, Math.min(1, dt * 5.2));
    plane.pitch = lerp(plane.pitch, input.pitch, Math.min(1, dt * 4.6));
    plane.bankLag = lerp(plane.bankLag, plane.bank, Math.min(1, dt * 3.2));
    plane.pitchLag = lerp(plane.pitchLag, plane.pitch, Math.min(1, dt * 3.2));

    // Airspeed chases the throttle, trades against climb and dive.
    var targetSpeed = 56 + plane.throttle * 106 - plane.pitch * 13;
    plane.speed = lerp(plane.speed, targetSpeed, Math.min(1, dt * 0.85));
    plane.speed = clamp(plane.speed, 44, 176);

    var stalled = plane.speed < 64;
    plane.vspeed = plane.pitch * (15 + plane.speed * 0.16) - (stalled ? 15 : 0);
    plane.alt += plane.vspeed * dt;
    plane.lx += (plane.bank * (17 + plane.speed * 0.22) + st.wind * 0.55) * dt;
    plane.lx = clamp(plane.lx, -80, 80);
    if (plane.alt > 292) { plane.alt = 292; plane.vspeed = Math.min(0, plane.vspeed); }
    plane.heading = ((90 + plane.bank * 42 + st.wind * 0.5) % 360 + 360) % 360;

    if (plane.alt <= 6) {
      if (st.phase === 'landing' && Math.abs(st.runway.dist - st.dist) < 130 && Math.abs(plane.lx) <= 20 && plane.speed <= 101) {
        landed();
      } else {
        endGame('She settled onto the sea short of the runway.');
      }
      return;
    }

    st.fuel -= (0.4 + plane.throttle * 0.74) * dt;
    if (st.fuel <= 0) {
      st.fuel = 0;
      endGame('The tank ran dry over the water.');
      return;
    }

    var prevDist = st.dist;
    st.dist += plane.speed * 0.56 * dt;   // knots to metres per second, kindly rounded
    for (var i = 0; i < st.objects.length; i++) {
      var obj = st.objects[i];
      if (!obj.done && prevDist < obj.dist && st.dist >= obj.dist) crossObject(obj);
      if (st.mode !== 'flying') return;
    }
    sound.setFlight(plane.throttle, plane.speed, true);
  }

  function stepTitle(dt) {
    // A gentle autopilot behind the title card.
    st.dist += 34 * dt;
    st.plane.bank = Math.sin(st.time * 0.5) * 0.34;
    st.plane.bankLag = st.plane.bank;
    st.plane.pitch = Math.sin(st.time * 0.34 + 1) * 0.3;
    st.plane.pitchLag = st.plane.pitch;
    st.plane.alt = 150 + Math.sin(st.time * 0.34) * 26;
    st.plane.lx = Math.sin(st.time * 0.22) * 22;
    st.plane.heading = 90 + st.plane.bank * 42;
    if (st.dist > 2500) setupRoute(0);
  }

  // ---- screenshot scenes: real game states, frozen for the camera --------
  function setupShot(name) {
    st.time = 12.34;
    st.best = 8420;
    if (name === 'title') {
      setupRoute(0);
      st.mode = 'title';
      st.dist = 700;
      st.score = 0;
      return;
    }
    if (name === 'storm') {
      st.score = 3860; st.totalRingsHit = 11; st.totalRings = 30; st.hull = 83;
      setupRoute(1);
      st.mode = 'flying';
      var ringNear = st.objects.filter(function (o) { return o.kind === 'ring'; })
        .sort(function (a, b) { return a.dist - b.dist; })[4];
      st.dist = ringNear.dist - 285;
      st.ringsHit = 3; st.ringsPassed = 4; st.combo = 3; st.fuel = 64; st.timeLeft = 96;
      st.objects.forEach(function (o) {
        if (o.kind === 'ring' && o.dist < st.dist) { o.done = true; o.hit = o.number !== 2; }
      });
      st.plane.lx = ringNear.lx - 16;
      st.plane.alt = ringNear.alt + 10;
      st.plane.bank = -0.42; st.plane.bankLag = -0.42;
      st.plane.speed = 128; st.plane.throttle = 0.68; st.plane.heading = 72;
      say('Volcano Strait', 'Storm cell ahead — thread ring 5, mind the lightning', 99);
      return;
    }
    if (name === 'landing') {
      st.score = 7940; st.totalRingsHit = 27; st.totalRings = 30; st.hull = 91;
      setupRoute(2);
      st.mode = 'flying';
      st.phase = 'landing';
      st.ringsHit = 11; st.ringsPassed = 12; st.combo = 5; st.fuel = 38; st.timeLeft = 74;
      st.objects.forEach(function (o) {
        if (o.kind === 'ring') { o.done = true; o.hit = o.number !== 7; }
      });
      st.dist = st.runway.dist - 435;
      st.plane.lx = 6; st.plane.alt = 44; st.plane.speed = 93; st.plane.throttle = 0.34;
      st.plane.bank = 0.1; st.plane.bankLag = 0.1; st.plane.pitch = -0.18; st.plane.pitchLag = -0.18;
      st.plane.heading = 94;
      say('Final approach — Lantern Night', 'Centre · below 180 ft · under 100 kt', 99);
      return;
    }
    // cover: dawn, ring three dead ahead, combo running
    st.score = 2150; st.totalRingsHit = 2; st.totalRings = 30; st.hull = 100;
    setupRoute(0);
    st.mode = 'flying';
    var ring3 = st.objects.filter(function (o) { return o.kind === 'ring'; })
      .sort(function (a, b) { return a.dist - b.dist; })[2];
    st.dist = ring3.dist - 198;
    st.ringsHit = 2; st.ringsPassed = 2; st.combo = 3; st.fuel = 81; st.timeLeft = 118;
    st.objects.forEach(function (o) {
      if (o.kind === 'ring' && o.dist < st.dist) { o.done = true; o.hit = true; }
    });
    st.plane.lx = ring3.lx - 14;
    st.plane.alt = ring3.alt + 8;
    st.plane.bank = -0.36; st.plane.bankLag = -0.36;
    st.plane.pitch = 0.16; st.plane.pitchLag = 0.16;
    st.plane.speed = 121; st.plane.throttle = 0.62; st.plane.heading = 75;
    say('Golden Bay Dawn', 'Mail ring 3 ahead — thread the gold hoop', 99);
  }

  // ---- self-test (?test=1): scripted flight through the real simulation --
  function runTest() {
    var results = [];
    function check(name, ok) { results.push((ok ? 'PASS' : 'FAIL') + ' ' + name); }
    startGame();
    check('starts flying route 1', st.mode === 'flying' && st.routeIndex === 0);
    var ring1 = st.objects.filter(function (o) { return o.kind === 'ring'; })[0];
    st.dist = ring1.dist - 30;
    st.plane.lx = ring1.lx; st.plane.alt = ring1.alt; st.plane.speed = 120;
    for (var i = 0; i < 40 && !ring1.done; i++) step(0.05, { bank: 0, pitch: 0 });
    check('ring threaded scores', ring1.hit && st.score >= 100 && st.ringsHit === 1);
    var storm = st.objects.filter(function (o) { return o.kind === 'storm'; })[0];
    var hullBefore = st.hull;
    st.dist = storm.dist - 30; st.plane.lx = storm.lx; st.plane.alt = storm.alt;
    for (i = 0; i < 40 && !storm.done && st.mode === 'flying'; i++) step(0.05, { bank: 0, pitch: 0 });
    check('storm cell damages hull', st.hull < hullBefore);
    st.objects.forEach(function (o) { if (o.kind === 'ring') { o.done = true; } });
    st.ringsPassed = st.ringsTotal; st.phase = 'landing';
    st.dist = st.runway.dist - 40;
    st.plane.lx = 0; st.plane.alt = 40; st.plane.speed = 92; st.plane.throttle = 0.3; st.fuel = 60;
    for (i = 0; i < 60 && st.mode === 'flying'; i++) step(0.05, { bank: 0, pitch: 0 });
    check('gentle touchdown completes route', st.mode === 'routeDone');
    nextRoute();
    check('route 2 begins', st.mode === 'flying' && st.routeIndex === 1);
    st.fuel = 0.01;
    step(0.1, { bank: 0, pitch: 0 });
    check('empty tank ends the run', st.mode === 'gameover');
    var passed = results.every(function (r) { return r.indexOf('PASS') === 0; });
    var pre = document.createElement('pre');
    pre.id = 'test-result';
    pre.textContent = 'WAYANG-WINGS-TEST ' + (passed ? 'PASS' : 'FAIL') + '\n' + results.join('\n');
    document.body.appendChild(pre);
    document.title = 'WAYANG-WINGS-TEST ' + (passed ? 'PASS' : 'FAIL');
    return passed;
  }

  // ---- main loop -----------------------------------------------------------
  setupRoute(0);
  st.mode = 'title';
  st.dist = 900;

  if (TEST) {
    runTest();
    WW.Render.draw(ctx, W, H, st);
  } else if (SHOT) {
    setupShot(SHOT);
    WW.Render.draw(ctx, W, H, st);
    document.title = 'Wayang Wings — ' + SHOT;
  } else {
    var last = performance.now();
    var frame = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      st.time += dt;
      st.shake = Math.max(0, st.shake - dt * 1.8);
      st.flash = Math.max(0, st.flash - dt * 1.4);
      st.popups = st.popups.filter(function (p) { return st.time - p.born < 1.6; });
      if (st.mode === 'flying') step(dt, readInput());
      else if (st.mode === 'title') stepTitle(dt);
      WW.Render.draw(ctx, W, H, st);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
})();
