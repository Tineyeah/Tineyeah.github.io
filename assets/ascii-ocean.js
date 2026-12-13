/**
 * Ambient ASCII Twin Whales Ocean
 * Inspired by @不要葱姜蒜 and w-r-s.github.io — tinted in restrained celadon ink.
 */

(function () {
  const canvas = document.getElementById("whale-water");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let height = 0;
  let dpr = 1;

  // Build offscreen silhouette mask of a graceful whale side-profile
  const MASK_W = 240;
  const MASK_H = 120;
  const cells = [];

  function buildWhaleCells() {
    const off = document.createElement("canvas");
    off.width = MASK_W;
    off.height = MASK_H;
    const octx = off.getContext("2d");

    // Layered body shading so luminance maps naturally to ASCII character weight
    octx.clearRect(0, 0, MASK_W, MASK_H);

    // Main body silhouette
    octx.beginPath();
    octx.moveTo(212, 62);
    octx.bezierCurveTo(215, 36, 178, 22, 134, 24);
    octx.bezierCurveTo(94, 26, 62, 44, 34, 54);
    // Upper fluke
    octx.bezierCurveTo(22, 42, 12, 30, 5, 24);
    octx.bezierCurveTo(9, 41, 14, 53, 24, 60);
    // Lower fluke
    octx.bezierCurveTo(13, 66, 8, 79, 4, 92);
    octx.bezierCurveTo(15, 84, 25, 74, 38, 67);
    // Belly curve
    octx.bezierCurveTo(72, 74, 114, 88, 162, 86);
    octx.bezierCurveTo(194, 84, 211, 74, 212, 62);
    octx.closePath();

    const bodyGrad = octx.createLinearGradient(0, 22, 0, 90);
    bodyGrad.addColorStop(0, "rgba(255,255,255,0.95)");
    bodyGrad.addColorStop(0.55, "rgba(215,215,215,0.82)");
    bodyGrad.addColorStop(1, "rgba(130,130,130,0.45)");
    octx.fillStyle = bodyGrad;
    octx.fill();

    // Pectoral fin
    octx.beginPath();
    octx.moveTo(152, 74);
    octx.bezierCurveTo(140, 96, 126, 108, 118, 104);
    octx.bezierCurveTo(123, 92, 130, 80, 138, 74);
    octx.closePath();
    octx.fillStyle = "rgba(195,195,195,0.75)";
    octx.fill();

    // Subtle dorsal ridge highlight
    octx.beginPath();
    octx.moveTo(90, 32);
    octx.quadraticCurveTo(82, 23, 74, 35);
    octx.closePath();
    octx.fillStyle = "rgba(240,240,240,0.85)";
    octx.fill();

    // Eye highlight
    octx.beginPath();
    octx.arc(185, 58, 3.2, 0, Math.PI * 2);
    octx.fillStyle = "rgba(255,255,255,1)";
    octx.fill();

    const img = octx.getImageData(0, 0, MASK_W, MASK_H).data;
    const stepX = 7;
    const stepY = 8;
    const tiers = ["·", ":", ";", "~", "+", "o", "x", "S", "%", "&", "#", "M", "W"];

    for (let y = 0; y < MASK_H; y += stepY) {
      for (let x = 0; x < MASK_W; x += stepX) {
        const idx = (y * MASK_W + x) * 4;
        const lum = img[idx];
        const alpha = img[idx + 3];
        if (alpha < 45) continue;

        const norm = Math.min(1, (lum / 255) * (alpha / 255));
        const isEye = Math.hypot(x - 185, y - 58) < 5;
        const ch = isEye
          ? "●"
          : tiers[Math.min(tiers.length - 1, Math.floor(norm * tiers.length))];

        cells.push({
          nx: (x - MASK_W * 0.5) / MASK_W, // -0.5..0.5
          ny: (y - MASK_H * 0.5) / MASK_H,
          u: x / MASK_W, // 0 at tail, 1 at head
          ch,
          alpha: 0.25 + norm * 0.55
        });
      }
    }
  }

  // Drifting water motes & bubbles
  const motes = [];
  const bubbles = [];
  const ripples = [];

  function initMotes() {
    motes.length = 0;
    const count = Math.min(85, Math.floor((width * height) / 18000));
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.08 - Math.random() * 0.18,
        ch: Math.random() > 0.35 ? "·" : "°",
        a: 0.08 + Math.random() * 0.16
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initMotes();
  }

  function getInkColor() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return isDark ? "143, 185, 204" : "37, 70, 83";
  }

  function drawWhale(cx, cy, scale, angle, flipX, phase, rgb, baseAlpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    if (flipX) ctx.scale(-1, 1);

    const wSpan = 210 * scale;
    const hSpan = 104 * scale;
    ctx.font = `${Math.max(8, Math.round(9.5 * scale))}px "JetBrains Mono", Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      // Quadratic tail-flex undulation (stronger near tail u -> 0)
      const flex = Math.pow(1 - c.u, 2) * Math.sin(phase - c.u * 4.2) * 14 * scale;
      const px = c.nx * wSpan;
      const py = c.ny * hSpan + flex;

      ctx.fillStyle = `rgba(${rgb}, ${(c.alpha * baseAlpha).toFixed(3)})`;
      ctx.fillText(c.ch, px, py);
    }
    ctx.restore();
  }

  // Click anywhere non-interactive spawns an ASCII water ripple
  window.addEventListener("click", (e) => {
    if (reducedMotion) return;
    const dialog = document.getElementById("intro-story");
    if (dialog && dialog.open) return;
    if (e.target.closest("a, button, input, dialog")) return;

    if (ripples.length >= 4) ripples.shift();
    ripples.push({
      x: e.clientX,
      y: e.clientY,
      r: 8,
      maxR: 92,
      life: 1
    });
  });

  let lastFrame = 0;
  let t = 0;

  function render(now) {
    requestAnimationFrame(render);
    if (reducedMotion) return;

    const dialog = document.getElementById("intro-story");
    if (dialog && dialog.open) return;

    // Throttle gently to ~26fps for serene, low-CPU ambient motion
    if (now - lastFrame < 38) return;
    const dt = Math.min(0.06, (now - lastFrame) / 1000 || 0.038);
    lastFrame = now;
    t += dt;

    ctx.clearRect(0, 0, width, height);
    const rgb = getInkColor();
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const whaleOpacity = isDark ? 0.34 : 0.23;

    // 1. Ambient drifting water motes
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx;
      m.y += m.vy;
      if (m.y < -10) { m.y = height + 10; m.x = Math.random() * width; }
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;
      ctx.fillStyle = `rgba(${rgb}, ${(m.a * (isDark ? 1.1 : 0.85)).toFixed(3)})`;
      ctx.fillText(m.ch, m.x, m.y);
    }

    // 2. Left-gutter swimming whale (always on wide screens, subtle on narrow)
    const gutter = Math.max(80, (width - 820) * 0.5);
    const leftX = width >= 960 ? gutter * 0.48 + Math.sin(t * 0.22) * 26 : width * 0.14;
    const leftY = height * 0.46 + Math.cos(t * 0.16) * (height * 0.24);
    const leftAngle = Math.atan2(-Math.sin(t * 0.16) * 0.24, Math.cos(t * 0.22) * 0.08) * 0.14 - 0.18;
    drawWhale(leftX, leftY, width >= 1100 ? 0.92 : 0.68, leftAngle, false, t * 2.4, rgb, whaleOpacity);

    // 3. Right-gutter mirrored companion whale (viewports >= 760px)
    if (width >= 760) {
      const rightX = width >= 960 ? width - gutter * 0.48 + Math.cos(t * 0.19) * 22 : width * 0.86;
      const rightY = height * 0.54 + Math.sin(t * 0.14 + 1.4) * (height * 0.22);
      const rightAngle = Math.cos(t * 0.14 + 1.4) * 0.12 + 0.16;
      drawWhale(rightX, rightY, width >= 1100 ? 0.76 : 0.58, rightAngle, true, t * 2.1 + 1.6, rgb, whaleOpacity * 0.9);
    }

    // Occasional rising bubble glyph
    if (Math.random() < 0.14 && bubbles.length < 22) {
      const fromRight = width >= 760 && Math.random() > 0.5;
      bubbles.push({
        x: (fromRight ? width - gutter * 0.48 : leftX) + (Math.random() - 0.5) * 44,
        y: (fromRight ? height * 0.54 : leftY) - 10,
        vy: -0.45 - Math.random() * 0.4,
        life: 1,
        ch: Math.random() > 0.5 ? "°" : "o"
      });
    }

    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y += b.vy;
      b.x += Math.sin(t * 3 + i) * 0.22;
      b.life -= 0.012;
      if (b.life <= 0) {
        bubbles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(${rgb}, ${(b.life * 0.28).toFixed(3)})`;
      ctx.fillText(b.ch, b.x, b.y);
    }

    // 4. Expanding ASCII current ripples on click
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 2.2;
      rp.life = Math.max(0, 1 - rp.r / rp.maxR);
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      const dots = 18;
      for (let d = 0; d < dots; d++) {
        const a = (d / dots) * Math.PI * 2 + t * 0.4;
        const rx = rp.x + Math.cos(a) * rp.r;
        const ry = rp.y + Math.sin(a) * rp.r * 0.72;
        ctx.fillStyle = `rgba(${rgb}, ${(rp.life * 0.36).toFixed(3)})`;
        ctx.fillText(d % 2 === 0 ? "~" : "·", rx, ry);
      }
    }
  }

  buildWhaleCells();
  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(render);
})();
