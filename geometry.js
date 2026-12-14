// Flat cut-outs, using one local coordinate system for the cover and the contact print.
(() => {
  'use strict';
  const D = window.d3,
    q = (s) => document.querySelector(s);
  const section = q('#intro'),
    stage = q('.hero-frame'),
    ctl = q('#gesture'),
    canvas = q('#art'),
    footer = q('footer'),
    end = q('#motif');
  const ctx = canvas.getContext('2d'),
    outro = end.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const influence = D.scaleLinear().domain([0, 1]).range([1, 0.0]).clamp(true);
  const dragX = D.scaleLinear().domain([-1.21, 1.21]).range([-0.285, 0.285]).clamp(true);
  const dragY = D.scaleLinear().domain([-1.05, 1.05]).range([-0.25, 0.25]).clamp(true);
  const T = Math.PI * 2,
    { sin, cos } = Math,
    clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let bg, mint, lagoon, cyan, jade, sea, white, light;
  let w, h, fw, fh, dpr, phone, u, x0, y0, areaTop, areaHeight, footEdge;
  let ctx2,
    scale,
    sec = 0,
    clock = 0,
    last = 0,
    paused = motion.matches,
    visible = true,
    footerSeen = false,
    dirty = true;
  let scene = 0,
    old = 0,
    mix = 1,
    dx = 0,
    dy = 0,
    ax = 0,
    ay = 0,
    px = 0,
    py = 0,
    x = 0,
    y = 0,
    active = false,
    power = 0;
  let down = null,
    skip = false,
    origin = [0, 0],
    scroll = 0,
    leave = 0,
    footProgress = 1,
    lastLabel = -1,
    stops = [0, 0.5, 1],
    turn = 0,
    bx = 0,
    by = 0,
    footerHover = 0,
    footerTarget = 0;

  let tiles;
  function colors() {
    light = !document.documentElement.classList.contains('dark');
    [bg, mint, lagoon, cyan, jade, sea, white] = light
      ? ['#f6faf8', '#53dec2', '#008980', '#0796a5', '#2dc6ad', '#114d52', '#132c31']
      : ['#081517', '#61ebce', '#069688', '#0cabb9', '#19cbb0', '#104449', '#e6f1e9'];
    dirty = true;
  }
  function surface(el, c, width, height) {
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    phone = w <= 820;
    fw = footer.clientWidth;
    fh = footer.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2.5);
    surface(canvas, ctx, w, h);
    surface(end, outro, fw, fh);
    const bound = stage.getBoundingClientRect(),
      handle = ctl.getBoundingClientRect();
    areaTop = handle.top - bound.top;
    areaHeight = handle.height;
    footEdge = footer.querySelector('.end').offsetTop;
    if (phone) {
      u = Math.min(w / 4.65, areaHeight / 4.53);
      x0 = w * 0.48 - u * 2.4;
      y0 = handle.top - bound.top + handle.height * 0.5 - 2 * u;
    } else {
      const top = q('header').offsetHeight,
        bottom = q('.hero-foot').getBoundingClientRect().top - bound.top;
      u = Math.min(w * 0.117, (bottom - top) * 0.211);
      x0 = w * 0.728 - u * 2.35;
      y0 = (top + bottom) / 2 - u * 2;
    }
    u = Math.max(Math.round(u * dpr) / dpr, 1);
    tiles = D.cross(D.range(-2, Math.ceil((w - x0) / (0.332 * u)) + 2), D.range(-1, 13));
    dirty = true;
    progress();
  }
  // All drawing commands here are flat fills or strokes. No images, filters or lights.
  function rect(x, y, w, h, c) {
    ctx2.fillStyle = c;
    ctx2.fillRect(x, y, w, h);
  }
  function circle(x, y, r, c, stroke = 0) {
    if (r <= 0) return;
    ctx2.beginPath();
    ctx2.arc(x, y, r, 0, T);
    if (stroke) {
      ctx2.strokeStyle = c;
      ctx2.lineWidth = stroke / scale;
      ctx2.stroke();
    } else {
      ctx2.fillStyle = c;
      ctx2.fill();
    }
  }
  function sector(x, y, r, q, n, c, hole = 0) {
    const a = (T * q) / 4,
      b = (T * (q + n)) / 4;
    ctx2.beginPath();
    ctx2.arc(x, y, r, a, b);
    if (hole) ctx2.arc(x, y, hole, b, a, true);
    else ctx2.lineTo(x, y);
    ctx2.closePath();
    ctx2.fillStyle = c;
    ctx2.fill();
  }
  function local(x, y, angle, fn) {
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(angle);
    fn();
    ctx2.restore();
  }
  function line(x1, y1, x2, y2, c, width = 1) {
    ctx2.strokeStyle = c;
    ctx2.lineWidth = width / scale;
    ctx2.beginPath();
    ctx2.moveTo(x1, y1);
    ctx2.lineTo(x2, y2);
    ctx2.stroke();
  }
  function reg(x, y, d, c) {
    line(x - d / 2, y, x + d / 2, y, c, 1.1);
    line(x, y - d / 2, x, y + d / 2, c, 1.1);
  }
  function rings(x, y, r, ri, q, n, num, c, fill = 0.48) {
    const step = (r - ri) / num;
    for (let i = 0; i < num; i++) sector(x, y, r - i * step, q, n, c, r - (i + fill) * step);
  }
  function pattern(x, y, w, h, n, r, c, balls = true, phase = 0) {
    const cols = n,
      rows = Math.round((h / w) * cols);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const xx = x + ((i + 0.5) * w) / cols,
          yy = y + ((j + 0.5) * h) / rows;
        const a = r * (1 + 0.19 * sin(i * 0.78 + j * 0.65 + phase)) * (1 + 0.9 * near(xx, yy));
        if (balls) circle(xx, yy, a, c);
        else rect(xx - a, yy - a, a * 2, a * 2, c);
      }
  }
  function striped(x, y, r, a, c, count = 22, fill = 0.46) {
    local(x, y, a, () => {
      ctx2.beginPath();
      ctx2.arc(0, 0, r, 0, T);
      ctx2.clip();
      const step = (r * 2) / count;
      for (let i = 0; i < count; i++)
        rect(-r, -r + i * step + (step * (1 - fill)) / 2, r * 2, step * fill, c);
    });
  }
  function near(x, y, r = 1.4) {
    return power * influence(((px - x) ** 2 + (py - y) ** 2) / (r * r)) ** 2;
  }
  function stepMotion(t) {
    const f = t / 6.4,
      k = Math.floor(f);
    return ((k + D.easeCubicInOut(clamp((f - k - 0.76) / 0.24, 0, 1))) * T) / 4;
  }
  // Scroll supplies the phase. Clock time only moves details within the current pose.
  const ramp = (value, start, end) => clamp((value - start) / (end - start), 0, 1);
  const ease = (value, start = 0, end = 1) => D.easeSinInOut(ramp(value, start, end));
  function piece(cx, cy, amount, vx, vy, spin, fn) {
    if (amount >= 1) return;
    if (amount <= 0) {
      fn();
      return;
    }
    const size = 1 - amount;
    local(cx + amount * vx, cy + amount * vy, amount * spin, () => {
      ctx2.scale(size, size);
      ctx2.translate(-cx, -cy);
      fn();
    });
  }
  // No. 1 — a four-row print. Each motif can move within its own cell.
  function print(t, split = 0) {
    const step = stepMotion(t + 1.24);
    const drift = Math.sin(t * 0.76) * 0.06;
    const col = 2.15;
    const hoverRing = near(col - 1.1, 3);
    // Line widths and the pivot respond separately so dragging works even when paused.
    const drag = dragX(dx),
      lift = dragY(dy);
    local(col, 2, 0, () => {
      // The four quadrants hinge independently, staggered from the outside in.
      piece(-1, -1, ease(split, 0.0, 0.81), -0.47, -0.23, -T / 4, () => {
        sector(0, 0, 2, 2, 1, jade);
        sector(0, 0, 1 - 0.29 * near(col - 1.15, 0.92), 2, 1, bg);
      });
      piece(0.5, -1, ease(split, 0.09, 0.7), 0.45, -0.47, T / 4, () => {
        rect(0, -2, 1, 2, sea);
        sector(0, -1, 1, 3, 1, mint);
      });
      piece(1.5, -0.5, ease(split, 0.02, 0.61), 1.31, -0.62, -T / 4, () => {
        rect(1, -1, 1, 1, lagoon);
        sector(1, 0, 1, 3, 1, cyan);
      });
      piece(-1, 1, ease(split, 0.05, 0.8), -0.58, 0.3, T / 4, () => {
        rings(0, 0, 2, 1, 1, 1, 12, cyan, 0.55 + drift + hoverRing * 0.27);
        sector(0, 0, 1, 1, 1, mint);
      });
      piece(1, 1, ease(split, 0, 0.73), 1.26, 0.23, -T / 5, () => {
        rect(0, 0, 2, 2, lagoon);
        sector(0, 0, 1, 0, 1, bg);
        sector(2, 0, 1, 1, 1, mint);
        rect(1, 1, 1, 1, sea);
        sector(0, 2, 1, 3, 1, jade);
        local(
          1.5,
          1.5,
          step * 0.5 + dx * 0.79 + near(col + 1.5, 3.5) * 0.8 + sin(t * 0.49) * 0.15 + split * T * 0.47,
          () => {
            for (let i = 0; i < 6; i++) {
              ctx2.rotate(T / 12);
              rect(-0.032, -0.355, 0.064, 0.71, white);
            }
          }
        );
      });
      piece(drag, lift, ease(split, 0.34, 0.89), 1.5, -0.08, T * 0.5, () => {
        // A split disc turns in quarter-steps, or follows horizontal drag.
        local(drag, lift, step + dx * 1.53 + dy * 0.66 + near(col, 2) * 0.78 + turn, () => {
          sector(0, 0, 0.53, 0, 2, jade);
          sector(0, 0, 0.53, 2, 2, white);
        });
      });
      piece(1.5, -1.5, ease(split, 0.04, 0.68), 0.98, 0.28, T * 0.4, () => {
        // Divided sun
        local(1.5, -1.5, t * 0.137 + dy + near(col + 1.5, 0.5), () => {
          sector(0, 0, 0.5, 1, 2, white);
          sector(0, 0, 0.5, 3, 2, cyan);
        });
      });
    });
    piece(4.68, 1.35, ease(split, 0.0, 0.67), 1.37, 0.58, 0.0, () => {
      // The outer column continues beyond the edge.

      rect(col + 2, 0, Math.max(1, (w - x0) / u - col - 1.6), 1, sea);
      sector(col + 2, 1, 1, 3, 1, jade);
      rect(col + 2, 1, Math.max(1, (w - x0) / u - col - 1.6), 1, lagoon);
      sector(col + 3, 2, 1, 2, 1, bg);
      striped(col + 2.5, 2.5, 0.5, T / 8 + drift + dy * 0.6, white, 10, 0.42);

      // Keep the trim patterned when more columns fit on very wide or short screens.
      const edge = col + 3;
      if (x0 + u * edge < w + u * 0.12) {
        for (let i = 0; x0 + u * (edge + i - 0.1) < w; i++) {
          const p = edge + i;
          rect(p, 0, 1, 1, i % 2 ? mint : sea);
          rect(p, 1, 1, 1, i % 2 ? sea : jade);
          sector(p, 1, 1, 3, 1, i % 2 ? lagoon : cyan);
          sector(p, 1, 1, 0, 1, i % 2 ? white : bg);
          if (i % 2 === 0) pattern(p + 0.16, 2.15, 0.68, 0.68, 4, 0.044, lagoon, false, t);
        }
      }
    });
    piece(0.43, 0.3, ease(split, 0.33, 0.74), 0.32, 0.24, T / 4, () => {
      pattern(col - 2, 0.025, 0.55, 0.55, 5, 0.022, mint, true, t);
    });
    reg(col - 1.96, 3.94, 0.12 * (1 - split), mint);
    piece(col - 2.6, 2, ease(split, 0.03, 0.72), -1, 0, 0, () => {
      if (phone && x0 + col * u > 3 * u) {
        circle(col - 2.68, 2, 0.49, cyan);
        rect(col - 3.18, 2.5, 1, 1, sea);
        sector(col - 2.18, 3.5, 1, 2, 1, mint);
      }
    });
  }
  // No. 2 — an asymmetrical study of disks and squares.
  function orbits(t, enter = 1, exit = 0) {
    // Offset each layer so that a readable silhouette survives a scrub in either direction.
    const separate = (a, b, delay = 0) => 1 - ease(enter, a, b) + ease(exit, delay, 0.62 + delay);

    const shift = 0.088 * sin(t * 0.65);
    const offset = dx * 0.38;
    // Intersecting circles lie on a common baseline with the square.
    const cx = 3.67 + offset,
      cy = 2 + dy * 0.17;
    piece(2.7, 1.98, separate(0.27, 0.91, 0.06), 0.9, 0.18, T / 4, () => {
      rect(1.15, 0.43, 3.1, 3.1, sea);
      rect(1.15, 0.43, 1.55, 1.55, jade);
    });
    piece(cx, cy, separate(0.17, 0.78, 0.17), 0.22, 0.03, T / 4, () => {
      circle(cx, cy, 1.83, cyan);
    });
    piece(cx, cy, separate(0.27, 0.87, 0.24), 0, 0, 0, () => {
      circle(cx, cy, 1.16 + shift, lagoon);
      circle(cx, cy, 0.63, mint);
    });
    piece(cx, cy, separate(0.14, 0.74, 0.175), 0, 0, T * 0.57, () => {
      circle(cx, cy, 2.08, light ? sea : mint, 1.15);
      local(cx, cy, t * 0.28 + turn + dx * 0.96, () => {
        circle(-2.08, 0, 0.094, white);
        rect(2.02, -0.06, 0.12, 0.12, white);
      });
    });
    piece(1.15, 2.04, separate(0.265, 0.85), -0.28, 0.06, T / 3, () => {
      local(1.15, 2.04 + shift * 0.66 + dy * 0.18, -T / 8 + dx * 0.5 + turn * 0.21, () => {
        circle(0, 0, 0.99, bg);
        striped(0, 0, 0.99, sin(t * 0.32) * 0.13 + near(1.25, 2) * 0.75, white, 21, 0.4);
      });
    });
    piece(2.3, 3.15, separate(0.44, 0.93, 0.09), -0.32, 0.43, T * 0.37, () => {
      local(2.3 + offset, 3.15 + shift, stepMotion(t + 0.3) + dy * 0.44, () => {
        rect(-0.68, -0.68, 1.36, 1.36, mint);
        circle(0, 0, 0.465, bg);
        rect(-0.135, -0.135, 0.27, 0.27, jade);
      });
    });
    piece(0.5, 0.5, separate(0.53, 0.96, 0), 0, 0.24, -T / 4, () => {
      pattern(0.2, 0.25, 0.61, 0.58, 5, 0.032, cyan, false, t);
    });
    reg(0.21, 3.91, 0.13 * enter * (1 - exit), white);
  }
  // No. 3 — a kinetic halftone made from circles and squares.
  function halftone(t, assemble = 1, exit = 0) {
    const size = 0.332;
    for (let [i, j] of tiles) {
      const col = (i + 0.36) * size,
        row = (j + 0.5) * size;
      const delay = clamp(0.16 + col * 0.087 + 0.041 * sin(j * 0.91), 0.08, 0.58);
      const depth =
        ease(assemble, delay, delay + 0.42) * (1 - ease(exit, 0.53 - delay * 0.85, 1 - delay * 0.83));
      if (depth <= 0.001) continue;
      const xx = col + (1 - depth) * (0.45 + 0.28 * sin(j * 1.12)),
        yy = row + (1 - depth) * 0.28 * cos(i * 0.68);

      const a = xx - 2.5 - dx,
        b = yy - 2 - dy;
      const n = near(xx, yy, 1.8);
      const z = Math.hypot(a, b);
      const field = cos(
        3.8 * z - t * 1.15 + cos(b * 2.5 + t * 0.41) * 0.78 + sin(a * 1.2 - t * 0.3) * 0.87 - turn
      );
      const f = clamp(0.48 + 0.48 * field + n * 0.6, 0, 1);
      const border =
        clamp((xx + 0.48) * 1.45, 0, 1) * clamp(Math.min(yy + 0.31, 4.31 - yy) * 1.34, 0, 1);
      if (border <= 0) continue;
      const v = depth * border * (0.18 + f * 0.78),
        r = 0.5 * size * v;
      const c = n > 0.48 ? white : [sea, lagoon, cyan, jade, mint][Math.round(f * 4)];
      const radius = clamp(0.5 + sin(a * 1.57 + b * 0.97 + t * 0.35) * 2.5, 0, 1) * r;
      if (radius === r) circle(xx, yy, r, c);
      else if (radius === 0 || !ctx2.roundRect) rect(xx - r, yy - r, r * 2, r * 2, c);
      else {
        ctx2.fillStyle = c;
        ctx2.beginPath();
        ctx2.roundRect(xx - r, yy - r, r * 2, r * 2, radius);
        ctx2.fill();
      }
    }
  }
  // The small dwell around each composition keeps it easy to stop on a complete poster.
  function position() {
    const [a, b, c] = stops;
    const fraction = scroll < b ? ramp(scroll, a, b) : 1 + ramp(scroll, b, c);
    const segment = Math.floor(fraction);
    return (scene + segment + ramp(fraction - segment, 0.055, 0.93)) % 3;
  }
  function poster(value, t) {
    const from = Math.floor(value);
    const p = value - from;
    if (from === 0) {
      if (p > 0.16) orbits(t, p, 0);
      print(t, p);
    } else if (from === 1) {
      if (p > 0.04) halftone(t, p);
      orbits(t, 1, p);
    } else {
      halftone(t, 1, p);
      if (p > 0.04) print(t, 1 - p);
    }
  }
  function cover() {
    ctx2 = ctx;
    scale = u;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    if (phone) {
      ctx.rect(0, areaTop, w, areaHeight);
    } else {
      ctx.rect(0, 0, w, h);
    }
    ctx.clip();
    // Align with actual screen pixels, keeping adjoining tiles free of hairline seams.
    const snap = (value) => Math.round(value * dpr) / dpr;
    ctx.translate(snap(x0 + u * 0.035 * x), snap(y0 + u * 0.035 * y + u * 0.11 * leave));
    ctx.scale(u, u);
    turn = T * (scroll + leave * 0.14) + dx * 0.36;
    const t = clock;
    if (mix < 1) {
      poster(old, t);
      ctx.beginPath();
      ctx.arc(...origin, Math.max(10, w / u) * D.easeCubicInOut(mix), 0, T);
      ctx.clip();
      ctx.fillStyle = bg;
      ctx.fillRect(-w / u, -h / u, (2 * w) / u, (2 * h) / u);
    }
    poster(position(), t);
    ctx.restore();
  }
  function contact() {
    const narrow = fw <= 700;
    const edge = footEdge;
    const size = narrow ? Math.min(fw * 0.218, 69) : Math.min(fw * 0.095, (fh - 166) * 0.34);
    ctx2 = outro;
    scale = size;
    const t = sec;
    const arrival = narrow ? ease(footProgress, 0.53, 1) : footProgress;
    outro.clearRect(0, 0, fw, fh);
    outro.save();
    outro.translate(
      narrow ? fw * 0.5 - size * 2 : fw * 0.765 - size * 2,
      narrow ? edge - 89 - size : edge * 0.54 - size
    );
    outro.scale(size, size);
    piece(1, 1, 1 - ease(arrival, 0.04, 0.8), -0.77, 0.3, -T / 4, () => {
      sector(2, 2, 2, 2, 1, jade);
      sector(2, 2, 1, 2, 1, bg);
    });
    piece(3, 1, 1 - ease(arrival, 0.15, 0.86), 0.65, -0.49, T / 4, () => {
      sector(2, 0, 2, 0, 1, sea);
    });
    striped(
      2,
      1,
      0.93 * ease(arrival, 0.1, 0.93),
      -T / 8 + sin(t * 0.65) * 0.29 + footerHover,
      white,
      21,
      0.4
    );
    piece(3.5, 1.5, 1 - ease(arrival, 0.25, 0.99), 0.46, -0.56, T / 3, () => {
      local(3.5, 1.5, stepMotion(sec) + footerHover, () => {
        rect(-0.5, -0.5, 1, 1, cyan);
        sector(-0.5, -0.5, 1, 0, 1, mint);
      });
    });
    circle(0.25, 0.255, 0.165 * ease(arrival, 0.03, 0.76), lagoon);
    outro.restore();
  }
  function tick(ts) {
    if ((!visible && !footerSeen) || document.hidden || (!dirty && paused)) {
      last = ts;
      return;
    }
    if (!dirty && ts - last < 1000 / 46) return;
    const dt = Math.min(0.1, (ts - last) * 0.001);
    last = ts;
    const amount = paused ? 1 : 1 - Math.exp(-dt * 9);
    const follow = (a, b) => a + (b - a) * amount;
    if (visible) {
      if (!paused) {
        clock += dt;
        mix = clamp(mix + dt * 1.65, 0, 1);
      }
      dx = follow(dx, ax);
      dy = follow(dy, ay);
      x = follow(x, bx);
      y = follow(y, by);
      power = follow(power, active && !paused ? 1 : 0);
      cover();
    }
    if (footerSeen) {
      if (!paused) sec += dt;
      footerHover = follow(footerHover, footerTarget);
      contact();
    }
    dirty = false;
  }
  const title = ['圓弧拼圖', '圓與方', '幾何網點'];
  function label() {
    const shown = Math.round(position()) % 3;
    if (lastLabel === shown) return;
    lastLabel = shown;
    q('.art-index b').textContent = String(shown + 1).padStart(2, '0');
    q('.art-index').setAttribute('aria-label', title[shown] + '，第 ' + (shown + 1) + ' 款，共 3 款');
  }
  function change(n = 1, pos = [2.5, 2]) {
    old = position();
    const stop = Math.round(scroll * 2);
    // Manual selection anchors one stop without scrolling or changing the other two stops.
    stops = [0, 0.5, 1];
    stops[stop] = scroll;
    scene = (Math.round(old) + n - stop + 6) % 3;
    ax = ay = 0;
    origin = pos;
    mix = paused ? 1 : 0;
    dirty = true;
    label();
  }
  function toggle(p) {
    paused = p;
    dirty = true;
    if (paused) {
      mix = 1;
      active = false;
      power = 0;
    }
    q('.play').setAttribute('aria-label', paused ? '播放動畫' : '暫停動畫');
    q('.play svg').innerHTML = paused
      ? '<path d="M6 4v16l14-8Z" fill="currentColor"/>'
      : '<path d="M8 5v14m8-14v14" stroke-width="3"/>';
    const root = document.documentElement;
    if (p) {
      // Keep the current viewport stable when pausing halfway through a transition.
      const used = clamp(
        -section.getBoundingClientRect().top,
        0,
        section.offsetHeight - stage.offsetHeight
      );
      section.style.setProperty('--travel', used + 'px');
      footProgress = 1;
    }
    q('#drag-label').lastChild.textContent = p ? ' 拖曳圖形' : ' 捲動或拖曳';
    root.classList.toggle('still', p);
    root.classList.toggle('playing', !p);
    if (!p) progress();
    label();
  }
  const point = (e) => {
    const [x, y] = D.pointer(e, stage);
    return [(x - x0) / u, (y - y0) / u];
  };
  D.select('.art-steps .prev').on('click', () => change(-1));
  D.select('.art-steps .next').on('click', () => change());
  D.select('.play').on('click', () => toggle(!paused));
  D.select(ctl)
    .on('pointerdown', function (e) {
      if (e.button !== 0) return;
      skip = false;
      down = [e.clientX, e.clientY, ax, ay];
      this.setPointerCapture(e.pointerId);
    })
    .on('pointermove', (e) => {
      [px, py] = point(e);
      active = true;
      if (!down) return;
      const vx = e.clientX - down[0],
        vy = e.clientY - down[1];
      if (Math.hypot(vx, vy) > 4) skip = true;
      ax = clamp(down[2] + vx / u, -1.21, 1.21);
      ay = clamp(down[3] + vy / u, -1.05, 1.05);
      dirty = true;
    })
    .on('pointerup pointercancel lostpointercapture', () => {
      down = null;
      active = false;
    })
    .on('pointerleave', () => {
      active = false;
    })
    .on('click', (e) => {
      if (!skip || !e.detail) change(1, e.detail ? point(e) : undefined);
      skip = false;
    })
    .on('keydown', (e) => {
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      ax = clamp(ax + (e.key === 'ArrowRight' ? 0.23 : e.key === 'ArrowLeft' ? -0.23 : 0), -1.21, 1.21);
      ay = clamp(ay + (e.key === 'ArrowUp' ? -0.23 : e.key === 'ArrowDown' ? 0.23 : 0), -1.05, 1.05);
      dirty = true;
    });
  D.select(stage)
    .on('pointermove', (e) => {
      if (paused || e.pointerType === 'touch') return;
      const p = D.pointer(e, stage);
      bx = (p[0] / w) * 2 - 1;
      by = (p[1] / h) * 2 - 1;
    })
    .on('pointerleave', () => {
      bx = by = 0;
    });
  D.select(footer)
    .on('pointermove', (e) => {
      if (paused) return;
      footerTarget = (D.pointer(e, footer)[0] / fw - 0.5) * 1.85;
    })
    .on('pointerleave', () => {
      footerTarget = 0;
    });
  function progress() {
    if (paused) return;
    const box = section.getBoundingClientRect();
    const range = Math.max(1, box.height - h);
    const y = -box.top;
    const next = clamp(y / range, 0, 1);
    const tail = clamp((y - range) / h, 0, 1);
    const contact = footer.getBoundingClientRect();
    const reach = clamp((innerHeight - contact.top) / Math.min(innerHeight, contact.height), 0, 1);
    if (next !== scroll || leave !== tail || reach !== footProgress) {
      scroll = next;
      leave = tail;
      footProgress = reach;
      dirty = true;
      label();
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(footer);
  ro.observe(stage);
  ro.observe(ctl);
  const io = new IntersectionObserver((entries) => {
    for (const e of entries)
      if (e.target === stage) visible = e.isIntersecting;
      else footerSeen = e.isIntersecting;
    dirty = true;
    progress();
  });
  io.observe(footer);
  io.observe(stage);
  new MutationObserver(colors).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  window.addEventListener('scroll', progress, { passive: true });
  window.addEventListener('resize', resize);
  motion.addEventListener('change', (e) => toggle(e.matches));
  colors();
  resize();
  toggle(paused);
  cover();
  D.timer(tick);
})();
