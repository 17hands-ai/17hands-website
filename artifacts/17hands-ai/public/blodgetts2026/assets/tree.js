// Painted Christmas tree. A visible brush paints the tree with thick, bristly strokes, sweeping
// left and right from the top down; then the garland and the star. Geometry and bristles come
// from a seeded random generator, so a redraw (resize, replay) paints the exact same tree.
//
//   const tree = PaintedTree.create(canvas, brushEl, { onDone });
//   tree.play();      // animate (or finish at once when reduced motion is preferred)
//   tree.finish();    // jump to the finished painting
(() => {
  "use strict";

  // Logical drawing space; the canvas scales it to its CSS size.
  const W = 1000;
  const H = 1170;
  const CX = 500;

  const GREENS = ["#163f2a", "#1d5236", "#256643", "#2f7a4f", "#3a8c5c", "#4f9e68", "#6cb27b"];
  const TRUNK = ["#3b2416", "#4d2f1c", "#5e3a22", "#6f4729"];
  const ROSE = ["#e0a786", "#eab89a", "#c98b69", "#f3cdb4"];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** A stroke: points along a path plus its bristles. `body` is a soft underpaint for coverage. */
  function makeStroke(rand, points, width, palette, opts = {}) {
    const count = opts.bristles || Math.max(8, Math.round(width / 4));
    const bristles = Array.from({ length: count }, (_, i) => ({
      off: ((i + rand() * 0.8) / count - 0.5) * width,
      color: palette[Math.floor(rand() * palette.length)],
      alpha: 0.45 + rand() * 0.5,
      lw: 2.5 + rand() * (width / 6),
      phase: rand() * Math.PI * 2,
      freq: 0.25 + rand() * 0.6,
    }));
    return { points, width, bristles, body: opts.body, bodyAlpha: opts.bodyAlpha ?? 0.35 };
  }

  /** Points along a branch sweep from x0 to x1 at height y, drooping toward the tips. */
  function sweep(rand, y, halfWidth, leftToRight, droop) {
    const pts = [];
    const steps = Math.max(6, Math.round((halfWidth * 2) / 9));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = leftToRight ? t : 1 - t;
      const dx = (u * 2 - 1) * halfWidth;
      const edge = Math.abs(dx) / Math.max(halfWidth, 1);
      pts.push({ x: CX + dx + (rand() - 0.5) * 4, y: y + droop * edge * edge + Math.sin(t * 9 + y) * 2.5 });
    }
    return pts;
  }

  function buildPainting(seed = 2026) {
    const rand = rng(seed);
    const strokes = [];

    // Trunk: a few upward strokes, painted first so the branches cover its top.
    for (let i = 0; i < 4; i++) {
      const x = CX - 36 + i * 24 + (rand() - 0.5) * 6;
      const pts = [];
      for (let y = 1110; y >= 930; y -= 9) pts.push({ x: x + Math.sin(y / 40 + i) * 3, y });
      strokes.push(makeStroke(rand, pts, 34, TRUNK, { body: "#3b2416" }));
    }

    // Three tiers of branches, each widening as it goes down and overlapping the next.
    const tiers = [
      { top: 205, bottom: 455, from: 16, to: 225 },
      { top: 440, bottom: 725, from: 105, to: 335 },
      { top: 705, bottom: 1015, from: 165, to: 450 },
    ];
    let leftToRight = true;
    for (const tier of tiers) {
      for (let y = tier.top; y <= tier.bottom; y += 30) {
        const t = (y - tier.top) / (tier.bottom - tier.top);
        const half = tier.from + (tier.to - tier.from) * Math.pow(t, 0.9) + (rand() - 0.5) * 18;
        strokes.push(makeStroke(rand, sweep(rand, y, half, leftToRight, 26 + t * 30), 48, GREENS, { body: "#1d5236" }));
        leftToRight = !leftToRight;
      }
    }

    // Highlights: short light strokes on the branch tips, catching the light from the left.
    for (const tier of tiers) {
      for (let k = 0; k < 4; k++) {
        const y = tier.top + (tier.bottom - tier.top) * (0.35 + k * 0.17);
        const t = (y - tier.top) / (tier.bottom - tier.top);
        const half = tier.from + (tier.to - tier.from) * t;
        const x0 = CX - half * (0.85 - rand() * 0.15);
        const pts = [];
        for (let i = 0; i <= 8; i++) pts.push({ x: x0 + i * 13, y: y + 22 - i * 1.5 + (rand() - 0.5) * 3 });
        strokes.push(makeStroke(rand, pts, 16, ["#6cb27b", "#8cc690", "#4f9e68"], { bristles: 7 }));
      }
    }

    // Garland: rose-gold swoops across the tiers.
    const garlands = [
      { y: 400, a: 150, b: -120 },
      { y: 650, a: -250, b: 230 },
      { y: 905, a: 340, b: -330 },
    ];
    for (const g of garlands) {
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        pts.push({ x: CX + g.a + (g.b - g.a) * t, y: g.y - 40 + Math.sin(t * Math.PI) * 55 + t * 60 });
      }
      strokes.push(makeStroke(rand, pts, 12, ROSE, { bristles: 6 }));
    }

    // Star: five long rays from the centre outward, then shorter rays between them.
    const star = { x: CX, y: 150 };
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < 5; k++) {
        const angle = -Math.PI / 2 + (k * 2 * Math.PI) / 5 + (pass ? Math.PI / 5 : 0);
        const reach = pass ? 32 : 70;
        const pts = [];
        for (let i = 0; i <= 10; i++) pts.push({ x: star.x + Math.cos(angle) * (i / 10) * reach, y: star.y + Math.sin(angle) * (i / 10) * reach });
        strokes.push(makeStroke(rand, pts, pass ? 20 : 30, ROSE, { body: "#e0a786", bodyAlpha: 0.7, bristles: 9 }));
      }
    }

    return strokes;
  }

  function drawSegment(ctx, stroke, i) {
    const a = stroke.points[i - 1];
    const b = stroke.points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const n = stroke.points.length;
    // The brush runs dry over the last fifth of a stroke.
    const dry = i > n * 0.8 ? 1 - (i - n * 0.8) / (n * 0.2) : 1;

    if (stroke.body) {
      ctx.globalAlpha = stroke.bodyAlpha * dry;
      ctx.strokeStyle = stroke.body;
      ctx.lineWidth = stroke.width * 0.75;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const br of stroke.bristles) {
      const wobble = 0.65 + 0.35 * Math.sin(i * br.freq + br.phase);
      const alpha = br.alpha * wobble * dry;
      if (alpha < 0.08) continue;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = br.color;
      ctx.lineWidth = br.lw;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * br.off, a.y + ny * br.off);
      ctx.lineTo(b.x + nx * br.off, b.y + ny * br.off);
      ctx.stroke();
    }
  }

  function create(canvas, brush, options = {}) {
    const ctx = canvas.getContext("2d");
    const strokes = buildPainting();
    const total = strokes.reduce((sum, s) => sum + s.points.length - 1, 0);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const DURATION_MS = options.duration || 6500;
    let scale = 1;
    let frame = 0;
    let done = false;
    let painted = 0; // segments drawn so far

    function size() {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.width * (H / W) * ratio);
      scale = rect.width / W;
      ctx.setTransform((canvas.width / W), 0, 0, (canvas.height / H), 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }

    /** Draw segments [from, to) in painting order. */
    function drawRange(from, to) {
      let index = 0;
      for (const stroke of strokes) {
        const segments = stroke.points.length - 1;
        if (index + segments <= from) {
          index += segments;
          continue;
        }
        for (let i = 1; i <= segments; i++, index++) {
          if (index < from) continue;
          if (index >= to) return;
          drawSegment(ctx, stroke, i);
        }
      }
    }

    function pointAt(segment) {
      let index = 0;
      for (const stroke of strokes) {
        const segments = stroke.points.length - 1;
        if (segment < index + segments) {
          const p = stroke.points[segment - index + 1];
          const q = stroke.points[segment - index];
          return { x: p.x, y: p.y, dir: Math.sign(p.x - q.x) || 1 };
        }
        index += segments;
      }
      return null;
    }

    function moveBrush(segment) {
      if (!brush) return;
      const p = pointAt(segment);
      if (!p) return (brush.hidden = true);
      brush.hidden = false;
      // The brush tip sits at the element's bottom-left corner; lean it with the stroke direction.
      brush.style.transform = `translate(${p.x * scale}px, ${p.y * scale}px) rotate(${p.dir > 0 ? -18 : 8}deg)`;
    }

    function finish() {
      cancelAnimationFrame(frame);
      size();
      ctx.clearRect(0, 0, W, H);
      drawRange(0, total);
      painted = total;
      if (brush) brush.hidden = true;
      if (!done) {
        done = true;
        options.onDone && options.onDone();
      }
    }

    function play() {
      cancelAnimationFrame(frame);
      done = false;
      painted = 0;
      size();
      ctx.clearRect(0, 0, W, H);
      options.onStart && options.onStart();
      if (reduceMotion) return finish();
      const start = performance.now();
      const step = (now) => {
        const target = Math.min(total, Math.round(((now - start) / DURATION_MS) * total));
        if (target > painted) {
          drawRange(painted, target);
          painted = target;
          moveBrush(painted - 1);
        }
        if (painted >= total) return finish();
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    // A resize mid-painting jumps to the end rather than restarting; a finished tree is redrawn crisp.
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => done && finish(), 150);
    });

    return { play, finish, get done() { return done; }, size: { width: W, height: H } };
  }

  window.PaintedTree = { create, WIDTH: W, HEIGHT: H };
})();
