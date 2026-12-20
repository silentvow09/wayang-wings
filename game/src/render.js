// Wayang Wings — all drawing. A chase view over a dawn archipelago, painted
// fresh every frame on one canvas: gradient sky, glittering sea, volcano and
// palm islands, golden mail rings, storm cells, a lit instrument panel and
// the little red mail plane herself. No image files anywhere.
(function () {
  'use strict';
  var WW = window.WW = window.WW || {};
  var clamp = WW.clamp;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, str, x, y, size, color, align, weight, font) {
    ctx.font = (weight || '700') + ' ' + size + 'px ' + (font || '"Trebuchet MS", Verdana, sans-serif');
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  // ---- scenery -----------------------------------------------------------

  function drawSky(ctx, W, H, st) {
    var p = st.palette;
    var horizon = st.horizonY;
    var sky = ctx.createLinearGradient(0, 0, 0, horizon + 4);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(0.55, p.skyMid);
    sky.addColorStop(1, p.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizon + 4);

    // Stars fade in on the night route (and a few at dawn).
    if (p.stars > 0) {
      var rng = WW.makeRng(4242);
      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < 150; i++) {
        var sx = rng() * W, sy = rng() * horizon * 0.82, sr = rng() * 1.5 + 0.4;
        ctx.globalAlpha = p.stars * (0.35 + 0.65 * Math.abs(Math.sin(st.time * 0.7 + i)));
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 6.284); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Sun (or moon) with a wide halo, drifting slowly against the heading.
    var sunX = W * 0.72 - (st.plane.heading - 90) * 2.2;
    var sunY = horizon - H * (p.night ? 0.3 : 0.16);
    var halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, H * 0.55);
    halo.addColorStop(0, p.horizonGlow);
    halo.addColorStop(0.25, 'rgba(255,220,170,0.35)');
    halo.addColorStop(1, 'rgba(255,220,170,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, horizon + 4);
    ctx.fillStyle = p.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, p.night ? 26 : 34, 0, 6.284); ctx.fill();
    ctx.fillStyle = p.sunCore;
    ctx.beginPath(); ctx.arc(sunX, sunY, p.night ? 21 : 27, 0, 6.284); ctx.fill();
    if (p.night) {
      ctx.fillStyle = 'rgba(160,170,220,0.5)';
      ctx.beginPath(); ctx.arc(sunX - 7, sunY - 4, 4.5, 0, 6.284); ctx.fill();
      ctx.beginPath(); ctx.arc(sunX + 6, sunY + 7, 3.2, 0, 6.284); ctx.fill();
      ctx.beginPath(); ctx.arc(sunX + 10, sunY - 9, 2.4, 0, 6.284); ctx.fill();
    }
    st._sunX = sunX;

    drawRidge(ctx, W, horizon, H * 0.13, p.farRidge, st.dist * 0.004 + st.plane.lx * 0.35, 11);
    drawRidge(ctx, W, horizon, H * 0.075, p.nearRidge, st.dist * 0.01 + st.plane.lx * 0.8, 29);
  }

  // A jagged mountain silhouette from summed sines — recognisable terrain.
  function drawRidge(ctx, W, horizon, height, color, offset, seed) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-4, horizon + 2);
    for (var x = -4; x <= W + 8; x += 14) {
      var t = (x + offset * 14) / W;
      var y = horizon - height * (0.45
        + 0.34 * Math.sin(t * 9.1 + seed)
        + 0.22 * Math.sin(t * 23.7 + seed * 2.3)
        + 0.12 * Math.sin(t * 51.3 + seed * 4.1));
      ctx.lineTo(x, Math.min(y, horizon - 2));
    }
    ctx.lineTo(W + 4, horizon + 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawSea(ctx, W, H, st) {
    var p = st.palette;
    var horizon = st.horizonY;
    var sea = ctx.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, p.seaTop);
    sea.addColorStop(0.28, p.seaMid);
    sea.addColorStop(1, p.seaDeep);
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, W, H - horizon);

    // Sun glitter path on the water.
    var gx = st._sunX || W * 0.72;
    var rng = WW.makeRng(99);
    for (var i = 0; i < 90; i++) {
      var t = rng();
      var y = horizon + 6 + t * t * (H - horizon - 70);
      var spread = 26 + t * 190;
      var x = gx + (rng() * 2 - 1) * spread + Math.sin(st.time * 2 + i * 1.7) * 6;
      var len = 8 + t * 46 * rng();
      ctx.strokeStyle = p.night ? 'rgba(210,220,255,0.5)' : 'rgba(255,226,170,0.55)';
      ctx.lineWidth = 1 + t * 2;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }

    // Moving wave strokes give the sense of speed over water.
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    for (var j = 0; j < 26; j++) {
      var phase = ((j * 173.3 + st.dist * 2.6) % 900) / 900;
      var wy = horizon + 10 + phase * phase * (H - horizon - 60);
      var wx = ((j * 389.7 - st.plane.lx * 6) % (W + 240) + W + 240) % (W + 240) - 120;
      var wl = 14 + phase * 90;
      ctx.lineWidth = 1 + phase * 2.2;
      ctx.beginPath(); ctx.moveTo(wx - wl / 2, wy); ctx.lineTo(wx + wl / 2, wy); ctx.stroke();
    }
  }

  // Project a world object to the screen. dz is metres ahead of the plane.
  function project(st, W, H, obj) {
    var dz = obj.dist - st.dist;
    var focal = H * 1.18;
    var s = focal / Math.max(18, dz + 72);
    return {
      dz: dz, s: s,
      x: W / 2 + (obj.lx - st.plane.lx) * s,
      y: st.horizonY - ((obj.alt || 0) - st.plane.alt) * s * 0.94
    };
  }

  function drawIsland(ctx, W, H, st, obj, pr) {
    var p = st.palette;
    var w = obj.width * pr.s, h = obj.height * pr.s;
    if (w < 6) return;
    var baseY = st.horizonY + st.plane.alt * pr.s * 0.94;
    var x = pr.x, topY = baseY - h;

    // Sandy shore ellipse, then the green cone of the island.
    ctx.fillStyle = p.sand;
    ctx.beginPath(); ctx.ellipse(x, baseY, w * 0.62, Math.max(3, h * 0.13), 0, 0, 6.284); ctx.fill();
    var grad = ctx.createLinearGradient(x - w / 2, baseY, x + w / 2, topY);
    grad.addColorStop(0, p.islandDark);
    grad.addColorStop(0.55, p.island);
    grad.addColorStop(1, p.islandDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, baseY);
    ctx.quadraticCurveTo(x - w * 0.18, topY + h * 0.25, x, topY);
    ctx.quadraticCurveTo(x + w * 0.22, topY + h * 0.3, x + w / 2, baseY);
    ctx.closePath(); ctx.fill();
    // Terrace contours so the cone reads as farmed hillside, not a blob.
    ctx.strokeStyle = 'rgba(255,240,200,0.22)';
    ctx.lineWidth = Math.max(1, w * 0.006);
    for (var tc = 1; tc <= 3; tc++) {
      var tt = tc / 4;
      ctx.beginPath();
      ctx.ellipse(x, baseY - h * tt * 0.82, w * 0.5 * (1 - tt * 0.72), Math.max(2, h * 0.07), 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    if (obj.volcano) {
      // Crater glow and a smoke plume.
      ctx.fillStyle = '#3a2c33';
      ctx.beginPath(); ctx.ellipse(x, topY + h * 0.03, w * 0.13, h * 0.07, 0, 0, 6.284); ctx.fill();
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath(); ctx.ellipse(x, topY + h * 0.03, w * 0.075, h * 0.04, 0, 0, 6.284); ctx.fill();
      ctx.fillStyle = 'rgba(240,240,245,0.55)';
      for (var i = 0; i < 5; i++) {
        var sy = topY - h * (0.12 + i * 0.16);
        var sx = x + Math.sin(st.time * 0.6 + i * 1.4) * w * 0.03 + i * w * 0.035;
        ctx.beginPath(); ctx.arc(sx, sy, w * (0.05 + i * 0.022), 0, 6.284); ctx.fill();
      }
    }

    // Palm silhouettes and lit village houses on nearer islands.
    if (w > 90) {
      var rng = WW.makeRng(Math.floor(obj.seed * 1000) + 5);
      ctx.strokeStyle = p.islandDark;
      ctx.lineWidth = Math.max(1.4, w * 0.008);
      for (var tI = 0; tI < 6; tI++) {
        var tx = x + (rng() * 2 - 1) * w * 0.34;
        var ty = baseY - h * (0.18 + rng() * 0.4);
        var th = h * (0.16 + rng() * 0.12);
        ctx.beginPath(); ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + th * 0.18, ty - th * 0.6, tx + th * 0.34, ty - th);
        ctx.stroke();
        for (var f = 0; f < 5; f++) {
          var a = -2.6 + f * 0.62;
          ctx.beginPath(); ctx.moveTo(tx + th * 0.34, ty - th);
          ctx.quadraticCurveTo(
            tx + th * 0.34 + Math.cos(a) * th * 0.5, ty - th + Math.sin(a) * th * 0.34 - th * 0.12,
            tx + th * 0.34 + Math.cos(a) * th * 0.78, ty - th + Math.sin(a) * th * 0.5 + th * 0.16);
          ctx.stroke();
        }
      }
      for (var hs = 0; hs < obj.houses; hs++) {
        var hx = x + (rng() * 2 - 1) * w * 0.3;
        var hy = baseY - h * (0.1 + rng() * 0.16);
        var hw = w * 0.055, hh = hw * 0.72;
        ctx.fillStyle = p.night ? '#2a2f55' : '#f7ead2';
        ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
        ctx.fillStyle = '#a8433a';
        ctx.beginPath();
        ctx.moveTo(hx - hw * 0.62, hy - hh); ctx.lineTo(hx, hy - hh * 1.55); ctx.lineTo(hx + hw * 0.62, hy - hh);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd977';
        ctx.fillRect(hx - hw * 0.16, hy - hh * 0.62, hw * 0.32, hh * 0.4);
      }
    }

    if (obj.lighthouse && w > 60) {
      var lx2 = x + w * 0.3, ly2 = baseY - h * 0.32, lh = h * 0.52, lw = Math.max(4, w * 0.035);
      ctx.fillStyle = '#f4f1e8';
      ctx.fillRect(lx2 - lw / 2, ly2 - lh, lw, lh);
      ctx.fillStyle = '#c33d31';
      ctx.fillRect(lx2 - lw / 2, ly2 - lh * 0.72, lw, lh * 0.16);
      ctx.fillRect(lx2 - lw / 2, ly2 - lh * 0.36, lw, lh * 0.16);
      var beam = 0.35 + 0.65 * Math.abs(Math.sin(st.time * 0.9 + obj.seed));
      var bg = ctx.createRadialGradient(lx2, ly2 - lh, 1, lx2, ly2 - lh, w * 0.3);
      bg.addColorStop(0, 'rgba(255,240,180,' + (0.75 * beam) + ')');
      bg.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(lx2, ly2 - lh, w * 0.3, 0, 6.284); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(lx2, ly2 - lh, lw * 0.42, 0, 6.284); ctx.fill();
    }
  }

  function drawRunway(ctx, W, H, st, obj, pr) {
    var p = st.palette;
    var s = pr.s;
    var baseY = st.horizonY + st.plane.alt * s * 0.94;
    var w = obj.width * s;
    if (w < 8) return;
    // The runway island.
    ctx.fillStyle = p.sand;
    ctx.beginPath(); ctx.ellipse(pr.x, baseY, w * 0.66, Math.max(4, 16 * s), 0, 0, 6.284); ctx.fill();
    ctx.fillStyle = p.island;
    ctx.beginPath(); ctx.ellipse(pr.x, baseY - 6 * s, w * 0.58, Math.max(4, 20 * s), 0, 0, 6.284); ctx.fill();

    // Strip in perspective: near edge wide, far edge narrow, centreline dashes.
    var stripW = Math.max(6, 34 * s), stripL = Math.max(14, 150 * s);
    var nearY = baseY + 4 * s, farY = baseY - stripL * 0.34;
    ctx.fillStyle = '#33383f';
    ctx.beginPath();
    ctx.moveTo(pr.x - stripW / 2, nearY);
    ctx.lineTo(pr.x - stripW * 0.16, farY);
    ctx.lineTo(pr.x + stripW * 0.16, farY);
    ctx.lineTo(pr.x + stripW / 2, nearY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1, 1.6 * s);
    for (var i = 0; i < 6; i++) {
      var t0 = i / 6, t1 = t0 + 0.09;
      var y0 = nearY + (farY - nearY) * t0, y1 = nearY + (farY - nearY) * t1;
      ctx.beginPath(); ctx.moveTo(pr.x, y0); ctx.lineTo(pr.x, y1); ctx.stroke();
    }
    // Threshold bars and edge lights, lit amber.
    ctx.fillStyle = '#ffffff';
    for (var b = -2; b <= 2; b++) {
      if (b === 0) continue;
      ctx.fillRect(pr.x + b * stripW * 0.17 - stripW * 0.035, nearY - 3 * s, stripW * 0.07, Math.max(2, 7 * s));
    }
    for (var e = 0; e <= 6; e++) {
      var et = e / 6;
      var ey = nearY + (farY - nearY) * et;
      var ex = stripW * (0.5 - 0.34 * et) + 3 * s;
      var glow = 0.6 + 0.4 * Math.sin(st.time * 5 - e * 1.1);
      ctx.fillStyle = 'rgba(255,196,80,' + glow + ')';
      ctx.beginPath(); ctx.arc(pr.x - ex, ey, Math.max(1.6, 2.4 * s), 0, 6.284); ctx.fill();
      ctx.beginPath(); ctx.arc(pr.x + ex, ey, Math.max(1.6, 2.4 * s), 0, 6.284); ctx.fill();
    }
    // PAPI-style approach lights: two red, two white when on glidepath.
    var onPath = st.plane.alt < 70;
    for (var q = 0; q < 4; q++) {
      ctx.fillStyle = (q < 2) === onPath ? '#ff5147' : '#ffffff';
      ctx.beginPath();
      ctx.arc(pr.x - stripW * 0.72 + q * Math.max(4, 5 * s), nearY - 2 * s, Math.max(1.8, 2.6 * s), 0, 6.284);
      ctx.fill();
    }
    if (pr.dz < 1400 && pr.dz > 0) {
      text(ctx, 'RUNWAY ' + Math.round(pr.dz) + ' m', pr.x, farY - 26, 15, '#ffe9a8', 'center');
    }
  }

  function drawCloud(ctx, st, obj, pr, dark) {
    var p = st.palette;
    var w = Math.min(obj.width * pr.s, dark ? 360 : 300);
    if (w < 8 || pr.dz < (dark ? 55 : 150)) return;
    ctx.save();
    ctx.globalAlpha = dark ? 0.96 : clamp(0.3 + pr.dz / 900, 0.3, 0.82);
    var rng = WW.makeRng(Math.floor(obj.seed * 977) + 3);
    for (var i = 0; i < 7; i++) {
      var cx = pr.x + (rng() * 2 - 1) * w * 0.42;
      var cy = pr.y + (rng() * 2 - 1) * w * 0.11;
      var r = w * (0.16 + rng() * 0.15);
      ctx.fillStyle = dark ? 'rgba(52,56,84,0.94)' : p.cloud;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.284); ctx.fill();
    }
    ctx.fillStyle = dark ? 'rgba(30,32,54,0.8)' : p.cloudShade;
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y + w * 0.09, w * 0.4, w * 0.1, 0, 0, 6.284); ctx.fill();
    ctx.restore();
  }

  function drawStorm(ctx, st, obj, pr) {
    drawCloud(ctx, st, { width: obj.radius * 2.5, seed: obj.seed }, pr, true);
    var w = obj.radius * 2.5 * pr.s;
    // Rain shaft under the cell.
    ctx.strokeStyle = 'rgba(170,200,235,0.4)';
    ctx.lineWidth = Math.max(1, pr.s * 0.9);
    var rng = WW.makeRng(Math.floor(obj.seed * 331));
    for (var i = 0; i < 16; i++) {
      var rx = pr.x + (rng() * 2 - 1) * w * 0.4;
      var ry = pr.y + w * 0.16 + rng() * w * 0.3;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - w * 0.03, ry + w * 0.14); ctx.stroke();
    }
    // Lightning flicker.
    var flick = Math.sin(st.time * 7 + obj.flash * 9) + Math.sin(st.time * 23 + obj.flash);
    if (flick > 1.55) {
      ctx.strokeStyle = 'rgba(255,244,170,0.95)';
      ctx.lineWidth = Math.max(1.4, pr.s * 1.6);
      ctx.beginPath();
      var lx3 = pr.x + w * 0.08, ly3 = pr.y + w * 0.12;
      ctx.moveTo(lx3, ly3);
      ctx.lineTo(lx3 - w * 0.07, ly3 + w * 0.22);
      ctx.lineTo(lx3 + w * 0.02, ly3 + w * 0.24);
      ctx.lineTo(lx3 - w * 0.09, ly3 + w * 0.48);
      ctx.stroke();
    }
    if (pr.dz < 900 && pr.dz > 0) {
      text(ctx, '⚠ STORM', pr.x, pr.y - w * 0.34, 14, '#ffd166', 'center');
    }
  }

  function drawRing(ctx, st, obj, pr, isNext) {
    var r = obj.radius * pr.s;
    if (r < 4) return;
    var pulse = isNext ? 1 + 0.035 * Math.sin(st.time * 5) : 1;
    r *= pulse;
    // Glow, then the golden hoop with rotating mail-seal dashes.
    var glow = ctx.createRadialGradient(pr.x, pr.y, r * 0.6, pr.x, pr.y, r * 1.45);
    glow.addColorStop(0, 'rgba(255,205,80,0)');
    glow.addColorStop(0.75, isNext ? 'rgba(255,205,80,0.4)' : 'rgba(255,205,80,0.18)');
    glow.addColorStop(1, 'rgba(255,205,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, r * 1.45, 0, 6.284); ctx.fill();

    ctx.lineWidth = Math.max(2.5, r * 0.09);
    ctx.strokeStyle = obj.done ? (obj.hit ? 'rgba(140,255,190,0.85)' : 'rgba(255,120,110,0.7)') : '#ffcf5c';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, r, 0, 6.284); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,214,0.95)';
    ctx.lineWidth = Math.max(1.2, r * 0.035);
    ctx.beginPath(); ctx.arc(pr.x, pr.y, r * 0.93, 0, 6.284); ctx.stroke();

    // Rotating seal beads around the hoop.
    ctx.fillStyle = '#fff2cf';
    for (var i = 0; i < 10; i++) {
      var a = obj.spin + st.time * 0.9 + i * 0.6283;
      ctx.beginPath();
      ctx.arc(pr.x + Math.cos(a) * r, pr.y + Math.sin(a) * r, Math.max(1.6, r * 0.045), 0, 6.284);
      ctx.fill();
    }
    // Envelope glyph at the top of the hoop and its number.
    if (r > 26) {
      var ew = r * 0.34, eh = ew * 0.66, ex = pr.x, ey = pr.y - r;
      ctx.fillStyle = '#fff7e0';
      roundRect(ctx, ex - ew / 2, ey - eh / 2, ew, eh, 3); ctx.fill();
      ctx.strokeStyle = '#c98a2d'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - ew / 2, ey - eh / 2); ctx.lineTo(ex, ey + eh * 0.12); ctx.lineTo(ex + ew / 2, ey - eh / 2);
      ctx.stroke();
      text(ctx, String(obj.number), pr.x, pr.y, Math.min(30, r * 0.42), 'rgba(255,240,200,0.92)', 'center', '800', 'Georgia, serif');
    }
    if (isNext && pr.dz > 0) {
      text(ctx, 'MAIL RING ' + obj.number + ' · ' + Math.round(pr.dz) + ' m', pr.x, pr.y - r - 24, 15, '#ffe9a8', 'center');
    }
  }

  function drawLantern(ctx, st, obj, pr) {
    if (obj.done) return;
    var s = pr.s;
    var bobY = Math.sin(st.time * 1.6 + obj.bob) * 4 * Math.min(1, s);
    var w = Math.max(5, 7.5 * s), h = w * 1.25;
    var glow = ctx.createRadialGradient(pr.x, pr.y + bobY, 1, pr.x, pr.y + bobY, w * 2.6);
    glow.addColorStop(0, 'rgba(255,190,90,0.75)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(pr.x, pr.y + bobY, w * 2.6, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    roundRect(ctx, pr.x - w / 2, pr.y + bobY - h / 2, w, h, w * 0.32); ctx.fill();
    ctx.fillStyle = '#ffe3ae';
    roundRect(ctx, pr.x - w * 0.3, pr.y + bobY - h * 0.32, w * 0.6, h * 0.64, w * 0.2); ctx.fill();
    ctx.fillStyle = '#8a5a20';
    ctx.fillRect(pr.x - w * 0.34, pr.y + bobY - h / 2 - 2, w * 0.68, 3);
    if (pr.dz < 700 && pr.dz > 0 && s > 0.7) {
      text(ctx, '+FUEL', pr.x, pr.y + bobY - h - 12, 12, '#ffd98f', 'center');
    }
  }

  function drawBirds(ctx, W, H, st) {
    ctx.strokeStyle = st.palette.night ? 'rgba(200,210,255,0.7)' : 'rgba(40,50,80,0.75)';
    ctx.lineWidth = 2;
    for (var flock = 0; flock < 2; flock++) {
      var baseX = ((st.time * (26 + flock * 9) + flock * 620) % (W + 360)) - 180;
      var baseY = H * (0.2 + flock * 0.11) + Math.sin(st.time * 0.8 + flock * 2) * 12;
      for (var i = 0; i < 6; i++) {
        var bx = baseX + (i % 3) * 34 - Math.floor(i / 3) * 18;
        var by = baseY + Math.floor(i / 3) * 20 + (i % 3) * 5;
        var flap = Math.sin(st.time * 9 + i * 1.3) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by + flap);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
        ctx.stroke();
      }
    }
  }

  // ---- the plane ---------------------------------------------------------

  function drawPlane(ctx, W, H, st) {
    var plane = st.plane;
    var scale = clamp(H / 560, 0.72, 1.25);
    var x = W / 2 + plane.bankLag * 46 * scale + (st.shake ? (Math.random() * 2 - 1) * st.shake * 7 : 0);
    var y = H * 0.615 - plane.pitchLag * 26 * scale + Math.sin(st.time * 2.1) * 2.4 * scale
      + (st.shake ? (Math.random() * 2 - 1) * st.shake * 5 : 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(plane.bank * 0.62);
    ctx.scale(scale, scale);

    // Soft shadow-glow under the fuselage.
    ctx.fillStyle = 'rgba(10,16,40,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 58, 128, 15, 0, 0, 6.284); ctx.fill();

    // Tailplane and fin, painted teal with a gold sun disc.
    ctx.fillStyle = '#14666b';
    ctx.beginPath();
    ctx.moveTo(-52, 6); ctx.lineTo(-118, 30); ctx.lineTo(-112, 42); ctx.lineTo(-40, 26);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(52, 6); ctx.lineTo(118, 30); ctx.lineTo(112, 42); ctx.lineTo(40, 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0e4d52';
    ctx.beginPath();
    ctx.moveTo(-7, -4); ctx.quadraticCurveTo(-4, -52, 12, -58);
    ctx.quadraticCurveTo(20, -30, 15, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath(); ctx.arc(6, -34, 8.5, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#c33d31';
    ctx.beginPath(); ctx.arc(6, -34, 4.6, 0, 6.284); ctx.fill();

    // Main wing: broad, slightly swept, red tips and cream roundels.
    var wingGrad = ctx.createLinearGradient(-190, 0, 190, 0);
    wingGrad.addColorStop(0, '#8f2a24');
    wingGrad.addColorStop(0.18, '#c33d31');
    wingGrad.addColorStop(0.5, '#e05244');
    wingGrad.addColorStop(0.82, '#c33d31');
    wingGrad.addColorStop(1, '#8f2a24');
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(-196, 26);
    ctx.quadraticCurveTo(-120, 2, -34, -2);
    ctx.lineTo(34, -2);
    ctx.quadraticCurveTo(120, 2, 196, 26);
    ctx.quadraticCurveTo(198, 40, 182, 42);
    ctx.quadraticCurveTo(90, 26, 30, 24);
    ctx.lineTo(-30, 24);
    ctx.quadraticCurveTo(-90, 26, -182, 42);
    ctx.quadraticCurveTo(-198, 40, -196, 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,20,16,0.55)';
    ctx.lineWidth = 1.6; ctx.stroke();
    // Aileron lines and navigation lights.
    ctx.strokeStyle = 'rgba(255,220,190,0.5)';
    ctx.beginPath(); ctx.moveTo(-168, 30); ctx.quadraticCurveTo(-100, 16, -44, 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(168, 30); ctx.quadraticCurveTo(100, 16, 44, 13); ctx.stroke();
    var blink = Math.sin(st.time * 4.2) > 0.55;
    ctx.fillStyle = '#ff5147';
    ctx.beginPath(); ctx.arc(-192, 32, blink ? 5 : 3.4, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#3dff8e';
    ctx.beginPath(); ctx.arc(192, 32, blink ? 5 : 3.4, 0, 6.284); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,214,0.92)';
    ctx.beginPath(); ctx.ellipse(-128, 24, 17, 6.5, -0.1, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.ellipse(128, 24, 17, 6.5, 0.1, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#14666b';
    ctx.beginPath(); ctx.ellipse(-128, 24, 8, 3.4, -0.1, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.ellipse(128, 24, 8, 3.4, 0.1, 0, 6.284); ctx.fill();

    // Fuselage: cream belly, red spine, mail sacks strapped behind the seat.
    var bodyGrad = ctx.createLinearGradient(0, -34, 0, 46);
    bodyGrad.addColorStop(0, '#f6e7c8');
    bodyGrad.addColorStop(0.45, '#e8cf9f');
    bodyGrad.addColorStop(1, '#b98d57');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-30, 34);
    ctx.quadraticCurveTo(-36, -6, -20, -26);
    ctx.quadraticCurveTo(0, -38, 20, -26);
    ctx.quadraticCurveTo(36, -6, 30, 34);
    ctx.quadraticCurveTo(0, 50, -30, 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c33d31';
    ctx.beginPath();
    ctx.moveTo(-20, -24);
    ctx.quadraticCurveTo(0, -37, 20, -24);
    ctx.quadraticCurveTo(12, -12, 0, -12);
    ctx.quadraticCurveTo(-12, -12, -20, -24);
    ctx.closePath(); ctx.fill();
    // Gold cheatline.
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-31, 12); ctx.quadraticCurveTo(0, 22, 31, 12); ctx.stroke();

    // Canopy with the pilot's silhouette and a scarf streaming in the wind.
    var canopy = ctx.createLinearGradient(-16, -30, 16, 2);
    canopy.addColorStop(0, 'rgba(190,235,255,0.96)');
    canopy.addColorStop(0.5, 'rgba(90,160,205,0.92)');
    canopy.addColorStop(1, 'rgba(40,90,140,0.95)');
    ctx.fillStyle = canopy;
    ctx.beginPath(); ctx.ellipse(0, -12, 18, 18, 0, 0, 6.284); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#e8b58c';
    ctx.beginPath(); ctx.arc(0, -15, 7.2, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#6b4226';
    ctx.beginPath(); ctx.arc(0, -17.5, 7.4, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-7.4, -18.5, 14.8, 3);
    ctx.fillStyle = 'rgba(30,40,60,0.9)';
    ctx.fillRect(-6.4, -15.5, 12.8, 3.2);
    ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.quadraticCurveTo(-24 - plane.bank * 12, -8 + Math.sin(st.time * 7) * 3, -40 - plane.bank * 16, -2 + Math.sin(st.time * 7 + 1) * 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-4, -16, 11, 3.6, 4.7); ctx.stroke();

    // Mail sacks either side of the rear fuselage.
    ctx.fillStyle = '#a8763e';
    ctx.beginPath(); ctx.ellipse(-35, 22, 12, 15, 0.35, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.ellipse(35, 22, 12, 15, -0.35, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.fillRect(-41, 15, 12, 8); ctx.fillRect(29, 15, 12, 8);
    ctx.strokeStyle = '#c98a2d'; ctx.lineWidth = 1.2;
    ctx.strokeRect(-41, 15, 12, 8); ctx.strokeRect(29, 15, 12, 8);

    // Propeller blur disc at the nose (below, in chase view) + spinner.
    ctx.save();
    ctx.translate(0, 40);
    ctx.fillStyle = 'rgba(230,238,248,0.16)';
    ctx.beginPath(); ctx.ellipse(0, 0, 58, 11, 0, 0, 6.284); ctx.fill();
    ctx.strokeStyle = 'rgba(240,246,255,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 58, 11, 0, 0, 6.284); ctx.stroke();
    var pa = st.time * (14 + plane.throttle * 30);
    ctx.strokeStyle = 'rgba(70,50,36,0.75)'; ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(pa) * -54, Math.sin(pa) * -9.5);
    ctx.lineTo(Math.cos(pa) * 54, Math.sin(pa) * 9.5);
    ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.284); ctx.fill();
    ctx.restore();

    // Landing gear struts and wheels.
    ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-24, 34); ctx.lineTo(-38, 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, 34); ctx.lineTo(38, 56); ctx.stroke();
    ctx.fillStyle = '#26262b';
    ctx.beginPath(); ctx.ellipse(-40, 60, 8, 10, 0, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.ellipse(40, 60, 8, 10, 0, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#c9ccd4';
    ctx.beginPath(); ctx.arc(-40, 60, 3.4, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.arc(40, 60, 3.4, 0, 6.284); ctx.fill();

    ctx.restore();
  }

  // ---- HUD ---------------------------------------------------------------

  function gauge(ctx, x, y, r, label, value, min, max, unit, danger) {
    ctx.fillStyle = '#141a2e';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.fill();
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,184,0.75)'; ctx.lineWidth = 1.4;
    for (var i = 0; i <= 10; i++) {
      var a = Math.PI * 0.75 + i * (Math.PI * 1.5 / 10);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
      ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
      ctx.stroke();
    }
    var t = clamp((value - min) / (max - min), 0, 1);
    var na = Math.PI * 0.75 + t * Math.PI * 1.5;
    ctx.strokeStyle = danger ? '#ff5147' : '#ffd166';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(na) * r * 0.74, y + Math.sin(na) * r * 0.74); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.284); ctx.fill();
    text(ctx, label, x, y + r * 0.52, 10, '#cdbb8a', 'center', '800');
    text(ctx, Math.round(value) + unit, x, y - r * 0.42, 13, danger ? '#ff8a80' : '#fff3d6', 'center', '800');
  }

  function bar(ctx, x, y, w, h, t, color, label, valueText) {
    ctx.fillStyle = 'rgba(10,14,30,0.82)';
    roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = color;
    if (t > 0.01) { roundRect(ctx, x + 1.5, y + 1.5, (w - 3) * clamp(t, 0, 1), h - 3, (h - 3) / 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,233,184,0.55)'; ctx.lineWidth = 1;
    roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
    text(ctx, label, x, y - 9, 10, '#e8dcc0', 'left', '800');
    text(ctx, valueText, x + w, y - 9, 11, '#fff3d6', 'right', '800');
  }

  function drawPanel(ctx, W, H, st) {
    var panelH = clamp(H * 0.2, 84, 118);
    var top = H - panelH;
    var grad = ctx.createLinearGradient(0, top, 0, H);
    grad.addColorStop(0, 'rgba(38,28,34,0.94)');
    grad.addColorStop(0.12, 'rgba(52,36,36,0.96)');
    grad.addColorStop(1, 'rgba(24,18,26,0.98)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, W, panelH);
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(0, top, W, 2.5);
    ctx.fillStyle = 'rgba(255,233,184,0.25)';
    ctx.fillRect(0, top + 4, W, 1);

    var cy = top + panelH * 0.54;
    var r = panelH * 0.36;
    var plane = st.plane;
    gauge(ctx, 74, cy, r, 'ALT · FT', plane.alt * 3.281, 0, 1000, '', plane.alt < 42);
    gauge(ctx, 74 + r * 2 + 34, cy, r, 'SPEED · KT', plane.speed, 40, 180, '', plane.speed < 64);
    gauge(ctx, 74 + (r * 2 + 34) * 2, cy, r, 'HEADING', plane.heading, 0, 360, '°', false);

    // Fuel, hull and throttle in the middle of the panel.
    var midX = W / 2 - 150;
    bar(ctx, midX, top + 30, 300, 13, st.fuel / 100, st.fuel < 22 ? '#ff5147' : '#ffb84d',
      'FUEL', Math.round(st.fuel) + '%');
    bar(ctx, midX, top + 62, 300, 13, st.hull / 100, st.hull < 30 ? '#ff5147' : '#3dff8e',
      'HULL', Math.round(st.hull) + '%');
    if (panelH > 96) {
      bar(ctx, midX, top + 94, 300, 11, plane.throttle, '#6fd3e7',
        'THROTTLE  W/S', Math.round(plane.throttle * 100) + '%');
    }

    // Route progress strip with ring ticks and the plane's position.
    var px = W - 330, pw = 292, py = top + 34;
    text(ctx, st.route.short + ' · MAIL RUN', px, py - 14, 11, '#e8dcc0', 'left', '800');
    text(ctx, st.ringsHit + '/' + st.ringsTotal + ' RINGS', px + pw, py - 14, 11, '#ffd166', 'right', '800');
    ctx.fillStyle = 'rgba(10,14,30,0.85)';
    roundRect(ctx, px, py, pw, 12, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.5)';
    roundRect(ctx, px, py, pw, 12, 6); ctx.stroke();
    var prog = clamp(st.dist / st.courseLength, 0, 1);
    ctx.fillStyle = '#ffcf5c';
    if (prog > 0.01) { roundRect(ctx, px + 1.5, py + 1.5, (pw - 3) * prog, 9, 4.5); ctx.fill(); }
    for (var i = 0; i < st.objects.length; i++) {
      var o = st.objects[i];
      if (o.kind !== 'ring') continue;
      var tx = px + pw * clamp(o.dist / st.courseLength, 0, 1);
      ctx.fillStyle = o.done ? (o.hit ? '#3dff8e' : '#ff5147') : '#fff2cf';
      ctx.beginPath(); ctx.arc(tx, py + 6, 3.4, 0, 6.284); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(px + pw * prog, py - 5); ctx.lineTo(px + pw * prog - 5, py - 13); ctx.lineTo(px + pw * prog + 5, py - 13);
    ctx.closePath(); ctx.fill();
    text(ctx, '✈ RUNWAY', px + pw, py + 26, 10, '#cdbb8a', 'right', '800');
    var mins = Math.max(0, Math.floor(st.timeLeft / 60));
    var secs = Math.max(0, Math.floor(st.timeLeft % 60));
    text(ctx, 'DAYLIGHT ' + mins + ':' + (secs < 10 ? '0' : '') + secs, px, py + 26, 12,
      st.timeLeft < 25 ? '#ff8a80' : '#fff3d6', 'left', '800');
  }

  function drawCompass(ctx, W, st) {
    var w = Math.min(460, W * 0.42), x = W / 2 - w / 2, y = 14;
    ctx.fillStyle = 'rgba(12,16,36,0.72)';
    roundRect(ctx, x, y, w, 34, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.55)'; ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, 34, 9); ctx.stroke();
    var heading = st.plane.heading;
    var names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    for (var d = -60; d <= 60; d += 5) {
      var deg = ((Math.round((heading + d) / 5) * 5) % 360 + 360) % 360;
      var tx = W / 2 + d * (w / 130);
      if (deg % 45 === 0) {
        text(ctx, names[deg], tx, y + 17, 15, deg === 0 ? '#ffd166' : '#fff3d6', 'center', '800');
      } else if (deg % 30 === 0) {
        ctx.fillStyle = 'rgba(255,243,214,0.8)';
        ctx.fillRect(tx - 1, y + 9, 2, 8);
        text(ctx, String(deg / 10), tx, y + 25, 10, 'rgba(255,243,214,0.8)', 'center', '700');
      } else {
        ctx.fillStyle = 'rgba(255,243,214,0.4)';
        ctx.fillRect(tx - 0.5, y + 12, 1, 5);
      }
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(W / 2, y + 3); ctx.lineTo(W / 2 - 6, y - 5); ctx.lineTo(W / 2 + 6, y - 5);
    ctx.closePath(); ctx.fill();
    text(ctx, 'HDG ' + String(Math.round(heading)).padStart(3, '0') + '°', W / 2, y + 52, 12, '#ffe9b8', 'center', '800');
  }

  function drawTopHud(ctx, W, st) {
    // Score card, top left.
    ctx.fillStyle = 'rgba(12,16,36,0.72)';
    roundRect(ctx, 16, 14, 232, 76, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.55)'; ctx.lineWidth = 1.2;
    roundRect(ctx, 16, 14, 232, 76, 11); ctx.stroke();
    text(ctx, '✉ SCORE', 32, 34, 12, '#cdbb8a', 'left', '800');
    text(ctx, String(st.score).padStart(6, '0'), 32, 62, 30, '#fff3d6', 'left', '800', 'Georgia, serif');
    if (st.combo > 1) {
      text(ctx, 'COMBO ×' + st.combo, 232, 34, 14, '#ffd166', 'right', '800');
    }
    text(ctx, 'BEST ' + st.best, 232, 62, 12, '#cdbb8a', 'right', '700');

    // Wind and route card, top right.
    ctx.fillStyle = 'rgba(12,16,36,0.72)';
    roundRect(ctx, W - 248, 14, 232, 76, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.55)';
    roundRect(ctx, W - 248, 14, 232, 76, 11); ctx.stroke();
    text(ctx, st.route.name.toUpperCase(), W - 32, 34, 12.5, '#ffe9b8', 'right', '800');
    var windDir = st.wind >= 0 ? 'EAST' : 'WEST';
    text(ctx, 'WIND ' + Math.abs(st.wind).toFixed(0) + ' KT ' + windDir, W - 32, 58, 14, '#bfe8ff', 'right', '800');
    text(ctx, st.phase === 'landing' ? 'FINAL APPROACH' : 'THREAD THE GOLD RINGS', W - 32, 79, 10.5, '#cdbb8a', 'right', '700');
  }

  function drawWarnings(ctx, W, H, st) {
    var warnings = [];
    if (st.mode === 'flying') {
      if (st.plane.speed < 64) warnings.push(['STALL — NOSE DOWN · THROTTLE UP', '#ff5147']);
      if (st.fuel < 22 && st.fuel > 0) warnings.push(['LOW FUEL — CATCH A LANTERN', '#ffb84d']);
      if (st.plane.alt < 34 && st.phase === 'rings') warnings.push(['PULL UP — SEA AHEAD', '#ff8a80']);
      if (st.phase === 'landing') warnings.push(['LAND: CENTRE · BELOW 180 FT · UNDER 100 KT', '#3dff8e']);
    }
    for (var i = 0; i < warnings.length; i++) {
      var y = H * 0.34 + i * 34;
      var w = ctx.measureText(warnings[i][0]).width;
      ctx.font = '800 16px "Trebuchet MS", Verdana, sans-serif';
      w = ctx.measureText(warnings[i][0]).width + 36;
      ctx.fillStyle = 'rgba(20,10,16,0.78)';
      roundRect(ctx, W / 2 - w / 2, y - 15, w, 30, 8); ctx.fill();
      ctx.strokeStyle = warnings[i][1]; ctx.lineWidth = 1.4;
      roundRect(ctx, W / 2 - w / 2, y - 15, w, 30, 8); ctx.stroke();
      text(ctx, warnings[i][0], W / 2, y + 1, 16, warnings[i][1], 'center', '800');
    }
  }

  function drawPopups(ctx, st) {
    for (var i = 0; i < st.popups.length; i++) {
      var pop = st.popups[i];
      var age = st.time - pop.born;
      if (age < 0 || age > 1.5) continue;
      ctx.globalAlpha = 1 - age / 1.5;
      text(ctx, pop.text, pop.x, pop.y - age * 46, pop.size || 26, pop.color || '#ffd166', 'center', '800', 'Georgia, serif');
      ctx.globalAlpha = 1;
    }
  }

  function drawMessage(ctx, W, H, st) {
    if (!st.message || st.time > st.message.until) return;
    var remain = st.message.until - st.time;
    ctx.globalAlpha = clamp(remain / 0.5, 0, 1);
    text(ctx, st.message.text, W / 2, H * 0.195, 37, '#fff3d6', 'center', '800', 'Georgia, serif');
    if (st.message.sub) text(ctx, st.message.sub, W / 2, H * 0.195 + 35, 16, '#ffe9b8', 'center', '700');
    ctx.globalAlpha = 1;
  }

  // ---- screens -----------------------------------------------------------

  function card(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(13,17,40,0.88)';
    roundRect(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 18); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,184,0.35)'; ctx.lineWidth = 1;
    roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 13); ctx.stroke();
  }

  function drawTitle(ctx, W, H, st) {
    var w = Math.min(604, W * 0.56), h = Math.min(H - 152, 344);
    var x = 42, y = Math.max(34, (H - h) / 2 - 34);
    card(ctx, x, y, w, h);
    text(ctx, '✉  WAYANG WINGS', x + 34, y + 46, 41, '#ffd166', 'left', '800', 'Georgia, serif');
    text(ctx, 'Golden Bay Mail Run', x + 36, y + 82, 23, '#fff3d6', 'left', '700', 'Georgia, serif');
    text(ctx, 'The dawn post must cross the archipelago. Thread every golden', x + 38, y + 112, 15, '#e8dcc0', 'left', '600');
    text(ctx, 'mail ring, dodge the storm cells, catch sky lanterns for fuel,', x + 38, y + 133, 15, '#e8dcc0', 'left', '600');
    text(ctx, 'then put her down gently on the island runway.', x + 38, y + 154, 15, '#e8dcc0', 'left', '600');

    var lines = [
      ['STEER', 'Arrows / A D · climb & dive ↑ ↓ · or mouse'],
      ['THROTTLE', 'W / S  (Shift = full, Ctrl = idle)'],
      ['PAUSE · MUTE · RESTART', 'P or Esc  ·  M  ·  R']
    ];
    for (var i = 0; i < lines.length; i++) {
      text(ctx, lines[i][0], x + 36, y + 186 + i * 26, 11.5, '#ffd166', 'left', '800');
      text(ctx, lines[i][1], x + 196, y + 186 + i * 26, 13.5, '#fff3d6', 'left', '600');
    }
    text(ctx, '3 ROUTES · DAWN → VOLCANO STRAIT → LANTERN NIGHT', x + 36, y + h - 58, 12, '#bfe8ff', 'left', '800');
    var pulse = 0.75 + 0.25 * Math.sin(st.time * 3.4);
    ctx.globalAlpha = pulse;
    text(ctx, '▶  PRESS ENTER OR CLICK TO FLY', x + 36, y + h - 28, 18, '#3dff8e', 'left', '800');
    ctx.globalAlpha = 1;
  }

  function drawEndCard(ctx, W, H, st, title, subtitle, rows, prompt) {
    ctx.fillStyle = 'rgba(6,8,24,0.45)';
    ctx.fillRect(0, 0, W, H);
    var w = Math.min(560, W * 0.6), h = 330;
    var x = W / 2 - w / 2, y = H / 2 - h / 2 - 30;
    card(ctx, x, y, w, h);
    text(ctx, title, W / 2, y + 56, 40, '#ffd166', 'center', '800', 'Georgia, serif');
    text(ctx, subtitle, W / 2, y + 96, 16.5, '#fff3d6', 'center', '600');
    for (var i = 0; i < rows.length; i++) {
      text(ctx, rows[i][0], x + 70, y + 140 + i * 32, 14, '#cdbb8a', 'left', '800');
      text(ctx, rows[i][1], x + w - 70, y + 140 + i * 32, 17, '#fff3d6', 'right', '800');
    }
    var pulse = 0.75 + 0.25 * Math.sin(st.time * 3.4);
    ctx.globalAlpha = pulse;
    text(ctx, prompt, W / 2, y + h - 34, 18, '#3dff8e', 'center', '800');
    ctx.globalAlpha = 1;
  }

  // ---- whole frame ---------------------------------------------------------

  function draw(ctx, W, H, st) {
    st.horizonY = H * 0.5 + clamp((st.plane.alt - 150) * 0.1, -16, 16) + st.plane.pitchLag * 20;
    ctx.save();
    if (st.shake > 0.02) {
      ctx.translate((Math.random() * 2 - 1) * st.shake * 6, (Math.random() * 2 - 1) * st.shake * 4);
    }
    drawSky(ctx, W, H, st);
    drawSea(ctx, W, H, st);
    drawBirds(ctx, W, H, st);

    var nextRing = null;
    for (var n = 0; n < st.objects.length; n++) {
      var no = st.objects[n];
      if (no.kind === 'ring' && !no.done && no.dist > st.dist - 10) {
        if (!nextRing || no.dist < nextRing.dist) nextRing = no;
      }
    }

    // Far to near, so nearer furniture paints over farther.
    for (var i = 0; i < st.objects.length; i++) {
      var obj = st.objects[i];
      var pr = project(st, W, H, obj);
      if (pr.dz < -60 || pr.dz > 2700) continue;
      if (pr.x < -W * 0.7 || pr.x > W * 1.7) continue;
      if (obj.kind === 'island') drawIsland(ctx, W, H, st, obj, pr);
      else if (obj.kind === 'runway') drawRunway(ctx, W, H, st, obj, pr);
      else if (obj.kind === 'cloud') drawCloud(ctx, st, obj, pr, false);
      else if (obj.kind === 'storm') drawStorm(ctx, st, obj, pr);
      else if (obj.kind === 'lantern') drawLantern(ctx, st, obj, pr);
      else if (obj.kind === 'ring') drawRing(ctx, st, obj, pr, obj === nextRing);
    }

    // Off-centre guidance arrow toward the next ring or the runway.
    if (st.mode === 'flying') {
      var target = st.phase === 'landing' ? st.runway : nextRing;
      if (target && target.dist > st.dist) {
        var tp = project(st, W, H, target);
        var ax = clamp(tp.x, 70, W - 70), ay = clamp(tp.y, 120, H - 190);
        if (Math.abs(tp.x - ax) > 4 || Math.abs(tp.y - ay) > 4) {
          var ang = Math.atan2(tp.y - ay, tp.x - ax);
          ctx.save();
          ctx.translate(ax, ay); ctx.rotate(ang);
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.moveTo(16, 0); ctx.lineTo(-8, -9); ctx.lineTo(-3, 0); ctx.lineTo(-8, 9);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    }

    drawPlane(ctx, W, H, st);
    ctx.restore();

    // Vignette.
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(4,6,20,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    if (st.flash > 0) {
      ctx.fillStyle = 'rgba(255,240,200,' + clamp(st.flash, 0, 0.55) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    if (st.mode !== 'title') {
      drawTopHud(ctx, W, st);
      drawCompass(ctx, W, st);
    }
    drawWarnings(ctx, W, H, st);
    drawPopups(ctx, st);
    drawMessage(ctx, W, H, st);
    drawPanel(ctx, W, H, st);

    if (st.mode === 'title') drawTitle(ctx, W, H, st);
    else if (st.mode === 'paused') {
      drawEndCard(ctx, W, H, st, 'Paused', 'The mail can wait a moment.', [
        ['ROUTE', st.route.name], ['SCORE', String(st.score)],
        ['RINGS', st.ringsHit + ' / ' + st.ringsTotal], ['FUEL', Math.round(st.fuel) + '%']
      ], 'P OR ESC TO KEEP FLYING');
    } else if (st.mode === 'routeDone') {
      drawEndCard(ctx, W, H, st, 'Route Delivered!', st.route.name + ' — every letter home.', [
        ['SCORE', String(st.score)], ['RINGS THREADED', st.ringsHit + ' / ' + st.ringsTotal],
        ['HULL', Math.round(st.hull) + '%'], ['NEXT', WW.ROUTES[st.routeIndex + 1].name]
      ], 'ENTER — FLY THE NEXT ROUTE');
    } else if (st.mode === 'gameover') {
      drawEndCard(ctx, W, H, st, 'Down in the Bay', st.endReason || 'The mail run ends here.', [
        ['SCORE', String(st.score)], ['RINGS THREADED', st.totalRingsHit + ' / ' + st.totalRings],
        ['ROUTE REACHED', st.route.name], ['BEST SCORE', String(st.best)]
      ], 'ENTER — FLY AGAIN');
    } else if (st.mode === 'victory') {
      drawEndCard(ctx, W, H, st, 'All Mail Delivered! ✉', 'Three routes, one little red plane, every letter home.', [
        ['FINAL SCORE', String(st.score)], ['RINGS THREADED', st.totalRingsHit + ' / ' + st.totalRings],
        ['TIME', st.totalTimeText], ['BEST SCORE', String(st.best)]
      ], 'ENTER — FLY THE POST AGAIN');
    }
  }

  WW.Render = { draw: draw, project: project };
})();
