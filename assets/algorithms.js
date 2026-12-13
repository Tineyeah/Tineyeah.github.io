/**
 * Algorithmic Visualizations Engine
 * 1) Header 3D Möbius-Ribbon Monogram
 * 2) Three Research Pillar Live Spatial Vignettes (Voronoi, Behavioral Flow Field, Digital Twin Wave)
 * 3) Five Full-Screen Interactive "Meet Me" Algorithmic Scenes (Boids, Voronoi, Game of Life, DFS, Force-Directed Graph)
 */

window.ALGO_ENGINE = (function () {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ========================================================================
     1. TOP-LEFT 3D MÖBIUS-RIBBON MONOGRAM
     ======================================================================== */
  function initMonogram(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const size = 88;
    let rot = 0;
    let speed = 0.75;
    let targetSpeed = 0.75;

    const parent = canvas.closest(".glass-monogram");
    if (parent) {
      parent.addEventListener("mouseenter", () => { targetSpeed = 2.6; });
      parent.addEventListener("mouseleave", () => { targetSpeed = 0.75; });
    }

    function draw() {
      requestAnimationFrame(draw);
      if (!reducedMotion) {
        speed += (targetSpeed - speed) * 0.08;
        rot += 0.014 * speed;
      }

      ctx.clearRect(0, 0, size, size);
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const rgb = isDark ? "238, 234, 225" : "27, 30, 31";
      const accentRgb = isDark ? "143, 185, 204" : "37, 70, 83";

      const steps = 48;
      const bands = 5;
      const R = 21;
      const halfW = 7.2;
      const pts = [];

      for (let i = 0; i < steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const twist = u * 0.5 + rot * 0.6;
        for (let j = 0; j < bands; j++) {
          const v = ((j / (bands - 1)) - 0.5) * 2 * halfW;
          const x0 = (R + v * Math.cos(twist)) * Math.cos(u);
          const y0 = (R + v * Math.cos(twist)) * Math.sin(u);
          const z0 = v * Math.sin(twist);

          // Tilt & orbit projection
          const cA = Math.cos(rot * 0.45);
          const sA = Math.sin(rot * 0.45);
          const x1 = x0 * cA - z0 * sA;
          const z1 = x0 * sA + z0 * cA;
          const tilt = 0.68;
          const y2 = y0 * Math.cos(tilt) - z1 * Math.sin(tilt);
          const z2 = y0 * Math.sin(tilt) + z1 * Math.cos(tilt);

          pts.push({
            x: size * 0.5 + x1 * 1.12,
            y: size * 0.5 + y2 * 1.12,
            z: z2,
            edge: j === 0 || j === bands - 1
          });
        }
      }

      pts.sort((a, b) => a.z - b.z);
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k];
        const depth = Math.max(0, Math.min(1, (p.z + 24) / 48));
        const r = 0.65 + depth * 1.25;
        const alpha = 0.16 + depth * 0.72;
        ctx.fillStyle = `rgba(${p.edge ? accentRgb : rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    draw();
  }

  /* ========================================================================
     2. THREE RESEARCH PILLAR MICRO-ALGORITHMIC VIGNETTES
     ======================================================================== */
  let vignetteRafId = null;
  function initResearchVignettes() {
    if (vignetteRafId) {
      cancelAnimationFrame(vignetteRafId);
      vignetteRafId = null;
    }
    const canvases = document.querySelectorAll(".pillar-vignette");
    if (!canvases.length) return;

    const states = [];
    canvases.forEach((canvas) => {
      const kind = canvas.dataset.algo;
      const ctx = canvas.getContext("2d");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 260;
      const h = canvas.clientHeight || 112;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const st = { canvas, ctx, kind, w, h, nodes: [], particles: [] };

      if (kind === "voronoi") {
        for (let i = 0; i < 14; i++) {
          st.nodes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35
          });
        }
      } else if (kind === "flow") {
        for (let i = 0; i < 42; i++) {
          st.particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            age: Math.random() * 100
          });
        }
      } else if (kind === "twin") {
        for (let i = 0; i < 24; i++) {
          st.nodes.push({
            x: (i / 23) * (w + 20) - 10,
            phase: i * 0.42
          });
        }
      }
      states.push(st);
    });

    let t = 0;
    function tick() {
      vignetteRafId = requestAnimationFrame(tick);
      if (reducedMotion && t > 0.1) return;
      t += 0.018;

      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const accent = isDark ? "143, 185, 204" : "37, 70, 83";
      const seal = isDark ? "204, 96, 86" : "158, 59, 51";

      states.forEach((st) => {
        const { ctx, w, h, kind } = st;
        ctx.clearRect(0, 0, w, h);

        if (kind === "voronoi") {
          const pts = st.nodes;
          pts.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 10 || p.x > w - 10) p.vx *= -1;
            if (p.y < 10 || p.y > h - 10) p.vy *= -1;
          });
          // Proximity spatial graph approximating dual Delaunay/Voronoi districts
          ctx.lineWidth = 0.85;
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
              if (d < 86) {
                ctx.strokeStyle = `rgba(${accent}, ${(0.28 * (1 - d / 86)).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(pts[i].x, pts[i].y);
                ctx.lineTo(pts[j].x, pts[j].y);
                ctx.stroke();
              }
            }
          }
          pts.forEach((p, idx) => {
            ctx.fillStyle = idx % 4 === 0 ? `rgba(${seal}, 0.72)` : `rgba(${accent}, 0.65)`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, idx % 4 === 0 ? 3 : 2.1, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (kind === "flow") {
          // Curl-like behavioral flow lines
          st.particles.forEach((p, idx) => {
            const angle = Math.sin(p.x * 0.018 + t * 0.7) * 1.4 + Math.cos(p.y * 0.025 - t * 0.5) * 1.1;
            const nx = p.x + Math.cos(angle) * 1.15;
            const ny = p.y + Math.sin(angle) * 1.15;

            ctx.strokeStyle = idx % 6 === 0 ? `rgba(${seal}, 0.42)` : `rgba(${accent}, 0.34)`;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(nx + Math.cos(angle) * 9, ny + Math.sin(angle) * 9);
            ctx.stroke();

            p.x = nx;
            p.y = ny;
            p.age += 1;
            if (p.x < 0 || p.x > w || p.y < 0 || p.y > h || p.age > 150) {
              p.x = Math.random() * w;
              p.y = Math.random() * h;
              p.age = 0;
            }
          });
        } else if (kind === "twin") {
          // Layered highway digital twin wave & moving vehicle telemetry pulses
          for (let lane = 0; lane < 3; lane++) {
            const baseY = h * (0.34 + lane * 0.18);
            ctx.beginPath();
            for (let x = 0; x <= w; x += 6) {
              const y = baseY + Math.sin(x * 0.022 + t * (1.2 + lane * 0.25) + lane) * (9 - lane * 1.6);
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `rgba(${accent}, ${(0.2 + lane * 0.12).toFixed(2)})`;
            ctx.lineWidth = 1.1;
            ctx.stroke();

            // Telemetry vehicle pulse traveling along lane
            const px = ((t * (48 + lane * 14) + lane * 90) % (w + 20)) - 10;
            const py = baseY + Math.sin(px * 0.022 + t * (1.2 + lane * 0.25) + lane) * (9 - lane * 1.6);
            ctx.fillStyle = lane === 1 ? `rgba(${seal}, 0.85)` : `rgba(${accent}, 0.88)`;
            ctx.beginPath();
            ctx.arc(px, py, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
    }
    tick();
  }

  /* ========================================================================
     3. FULL-SCREEN "MEET ME" INTERACTIVE ALGORITHMIC SCENES
     ======================================================================== */
  function createStoryEngine(canvas) {
    const ctx = canvas.getContext("2d");
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;
    let currentId = "boids";
    let activeScene = null;
    let rafId = null;
    let running = false;
    const pointer = { x: -999, y: -999, active: false };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (activeScene && activeScene.resize) activeScene.resize(width, height);
    }

    // Soft radial mask behind central editorial text so legibility stays crisp
    function applyCenterVeil() {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      const grad = ctx.createRadialGradient(
        width * 0.5, height * 0.48, Math.min(width, height) * 0.08,
        width * 0.5, height * 0.48, Math.min(width, height) * 0.46
      );
      grad.addColorStop(0, "rgba(0,0,0,0.62)");
      grad.addColorStop(0.65, "rgba(0,0,0,0.22)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    /* --- Scene 1: Boids Flocking (Origami Swallows / Paper Planes) --- */
    function makeBoidsScene() {
      const count = Math.min(130, Math.max(58, Math.floor((width * height) / 11000)));
      const boids = [];
      const waves = [];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 1.4;
        boids.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          scale: 0.72 + Math.random() * 0.58
        });
      }

      return {
        tap(x, y) {
          waves.push({ x, y, r: 6, life: 1 });
          boids.forEach((b) => {
            const dx = b.x - x;
            const dy = b.y - y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 220) {
              const force = (1 - d / 220) * 4.2;
              b.vx += (dx / d) * force;
              b.vy += (dy / d) * force;
            }
          });
        },
        step() {
          ctx.clearRect(0, 0, width, height);
          const margin = 72;

          for (let i = 0; i < boids.length; i++) {
            const b = boids[i];
            let ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0, neighbors = 0;

            for (let j = 0; j < boids.length; j++) {
              if (i === j) continue;
              const o = boids[j];
              const dx = o.x - b.x;
              const dy = o.y - b.y;
              const d = Math.hypot(dx, dy);
              if (d < 78) {
                ax += o.vx; ay += o.vy;
                cx += o.x; cy += o.y;
                neighbors++;
                if (d < 28 && d > 0.1) {
                  sx -= dx / d;
                  sy -= dy / d;
                }
              }
            }

            if (neighbors > 0) {
              b.vx += ((ax / neighbors) - b.vx) * 0.032;
              b.vy += ((ay / neighbors) - b.vy) * 0.032;
              b.vx += ((cx / neighbors) - b.x) * 0.00045;
              b.vy += ((cy / neighbors) - b.y) * 0.00045;
              b.vx += sx * 0.085;
              b.vy += sy * 0.085;
            }

            // Mouse gentle swirl repulsion
            if (pointer.active) {
              const mdx = b.x - pointer.x;
              const mdy = b.y - pointer.y;
              const md = Math.hypot(mdx, mdy);
              if (md < 140 && md > 1) {
                b.vx += (mdx / md) * 0.22;
                b.vy += (mdy / md) * 0.22;
              }
            }

            // Soft boundary banking
            if (b.x < margin) b.vx += 0.16;
            if (b.x > width - margin) b.vx -= 0.16;
            if (b.y < margin) b.vy += 0.16;
            if (b.y > height - margin) b.vy -= 0.16;

            const spd = Math.hypot(b.vx, b.vy) || 1;
            const minS = 1.4, maxS = 3.2;
            if (spd < minS) { b.vx = (b.vx / spd) * minS; b.vy = (b.vy / spd) * minS; }
            if (spd > maxS) { b.vx = (b.vx / spd) * maxS; b.vy = (b.vy / spd) * maxS; }

            b.x += b.vx;
            b.y += b.vy;

            // Shaded origami paper-plane silhouette
            const angle = Math.atan2(b.vy, b.vx);
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(angle);
            ctx.scale(b.scale, b.scale);

            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-8, -6.5);
            ctx.lineTo(-4.5, 0);
            ctx.closePath();
            ctx.fillStyle = "rgba(225, 238, 248, 0.72)";
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-4.5, 0);
            ctx.lineTo(-8, 6.5);
            ctx.closePath();
            ctx.fillStyle = "rgba(154, 189, 214, 0.45)";
            ctx.fill();
            ctx.restore();
          }

          // Click shockwaves
          for (let wIdx = waves.length - 1; wIdx >= 0; wIdx--) {
            const wv = waves[wIdx];
            wv.r += 5.5;
            wv.life -= 0.025;
            if (wv.life <= 0) { waves.splice(wIdx, 1); continue; }
            ctx.strokeStyle = `rgba(186, 224, 248, ${(wv.life * 0.42).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
            ctx.stroke();
          }

          applyCenterVeil();
        }
      };
    }

    /* --- Scene 2: Voronoi Spatial Tessellation (Urban Service Catchments) --- */
    function makeVoronoiScene() {
      const seeds = [];
      const initCount = 26;
      for (let i = 0; i < initCount; i++) {
        seeds.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          pulse: Math.random() * Math.PI * 2,
          civic: i % 5 === 0
        });
      }

      // Compute clipped Voronoi polygon for each seed using half-plane clipping
      function computeCell(idx) {
        const s = seeds[idx];
        let poly = [
          { x: 0, y: 0 },
          { x: width, y: 0 },
          { x: width, y: height },
          { x: 0, y: height }
        ];

        for (let j = 0; j < seeds.length; j++) {
          if (j === idx) continue;
          const o = seeds[j];
          const mx = (s.x + o.x) * 0.5;
          const my = (s.y + o.y) * 0.5;
          const nx = o.x - s.x;
          const ny = o.y - s.y;

          const out = [];
          for (let k = 0; k < poly.length; k++) {
            const a = poly[k];
            const b = poly[(k + 1) % poly.length];
            const da = (a.x - mx) * nx + (a.y - my) * ny;
            const db = (b.x - mx) * nx + (b.y - my) * ny;
            if (da <= 0) out.push(a);
            if ((da <= 0 && db > 0) || (da > 0 && db <= 0)) {
              const t = da / (da - db);
              out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
            }
          }
          poly = out;
          if (!poly.length) break;
        }
        return poly;
      }

      return {
        tap(x, y) {
          if (seeds.length > 42) seeds.shift();
          seeds.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            pulse: 0,
            civic: true
          });
        },
        step() {
          ctx.clearRect(0, 0, width, height);

          seeds.forEach((s) => {
            s.x += s.vx;
            s.y += s.vy;
            s.pulse += 0.03;
            if (s.x < 24 || s.x > width - 24) s.vx *= -1;
            if (s.y < 24 || s.y > height - 24) s.vy *= -1;
            if (pointer.active) {
              const dx = pointer.x - s.x;
              const dy = pointer.y - s.y;
              const d = Math.hypot(dx, dy);
              if (d < 160 && d > 18) {
                s.x -= (dx / d) * 0.28;
                s.y -= (dy / d) * 0.28;
              }
            }
          });

          for (let i = 0; i < seeds.length; i++) {
            const poly = computeCell(i);
            if (poly.length < 3) continue;
            const s = seeds[i];

            ctx.beginPath();
            ctx.moveTo(poly[0].x, poly[0].y);
            for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
            ctx.closePath();

            if (s.civic) {
              ctx.fillStyle = "rgba(143, 185, 204, 0.075)";
              ctx.fill();
            }
            ctx.strokeStyle = "rgba(165, 206, 228, 0.26)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Service hub marker
            const r = s.civic ? 3.5 + Math.sin(s.pulse) * 0.8 : 2.1;
            ctx.fillStyle = s.civic ? "rgba(222, 132, 120, 0.85)" : "rgba(182, 222, 242, 0.68)";
            ctx.beginPath();
            ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
            ctx.fill();
          }

          applyCenterVeil();
        }
      };
    }

    /* --- Scene 3: Conway's Game of Life (Emergent Urban Vibrancy) --- */
    function makeLifeScene() {
      const cellSize = 20;
      let cols = Math.ceil(width / cellSize);
      let rows = Math.ceil(height / cellSize);
      let grid = new Uint8Array(cols * rows);
      let next = new Uint8Array(cols * rows);
      let age = new Float32Array(cols * rows);
      let accum = 0;

      function seedRandom() {
        for (let i = 0; i < grid.length; i++) {
          grid[i] = Math.random() < 0.22 ? 1 : 0;
          age[i] = grid[i] ? 1 : 0;
        }
      }
      seedRandom();

      function stampRPentomino(gx, gy) {
        const pts = [[0, -1], [1, -1], [-1, 0], [0, 0], [0, 1], [-1, 2], [2, 0]];
        pts.forEach(([dx, dy]) => {
          const x = (gx + dx + cols) % cols;
          const y = (gy + dy + rows) % rows;
          grid[y * cols + x] = 1;
          age[y * cols + x] = 1;
        });
      }

      return {
        resize(w, h) {
          cols = Math.ceil(w / cellSize);
          rows = Math.ceil(h / cellSize);
          grid = new Uint8Array(cols * rows);
          next = new Uint8Array(cols * rows);
          age = new Float32Array(cols * rows);
          seedRandom();
        },
        tap(x, y) {
          stampRPentomino(Math.floor(x / cellSize), Math.floor(y / cellSize));
        },
        step(dt) {
          accum += dt;
          if (accum >= 0.16) {
            accum = 0;
            for (let y = 0; y < rows; y++) {
              const ym = ((y - 1 + rows) % rows) * cols;
              const y0 = y * cols;
              const yp = ((y + 1) % rows) * cols;
              for (let x = 0; x < cols; x++) {
                const xm = (x - 1 + cols) % cols;
                const xp = (x + 1) % cols;
                const n =
                  grid[ym + xm] + grid[ym + x] + grid[ym + xp] +
                  grid[y0 + xm] + grid[y0 + xp] +
                  grid[yp + xm] + grid[yp + x] + grid[yp + xp];
                const cur = grid[y0 + x];
                next[y0 + x] = (n === 3 || (cur && n === 2)) ? 1 : 0;
              }
            }
            const tmp = grid;
            grid = next;
            next = tmp;
          }

          ctx.clearRect(0, 0, width, height);
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const idx = y * cols + x;
              if (grid[idx]) {
                age[idx] = Math.min(3, age[idx] + 0.14);
              } else {
                age[idx] = Math.max(0, age[idx] - 0.055);
              }
              const a = age[idx];
              if (a < 0.04) continue;
              const alpha = Math.min(0.42, a * 0.15);
              if (a < 1.2) {
                ctx.fillStyle = `rgba(222, 245, 255, ${(alpha * 1.15).toFixed(3)})`;
              } else if (a < 2.2) {
                ctx.fillStyle = `rgba(143, 196, 232, ${alpha.toFixed(3)})`;
              } else {
                ctx.fillStyle = `rgba(110, 152, 188, ${(alpha * 0.85).toFixed(3)})`;
              }
              ctx.fillRect(x * cellSize + 3, y * cellSize + 3, cellSize - 6, cellSize - 6);
            }
          }

          applyCenterVeil();
        }
      };
    }

    /* --- Scene 4: Depth-First Search (Intelligent Transport Corridor Exploration) --- */
    function makeDfsScene() {
      const gap = 36;
      let cols = 0, rows = 0;
      let visited = new Uint8Array(0);
      let edges = [];
      let stack = [];

      function reset(startCol, startRow) {
        cols = Math.max(8, Math.floor(width / gap));
        rows = Math.max(6, Math.floor(height / gap));
        visited = new Uint8Array(cols * rows);
        edges = [];
        const sc = startCol !== undefined ? Math.max(0, Math.min(cols - 1, startCol)) : Math.floor(cols * 0.18);
        const sr = startRow !== undefined ? Math.max(0, Math.min(rows - 1, startRow)) : Math.floor(rows * 0.25);
        stack = [[sc, sr]];
        visited[sr * cols + sc] = 1;
      }
      reset();

      function coord(c, r) {
        const ox = (width - (cols - 1) * gap) * 0.5;
        const oy = (height - (rows - 1) * gap) * 0.5;
        return [ox + c * gap, oy + r * gap];
      }

      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

      return {
        resize() { reset(); },
        tap(x, y) {
          const ox = (width - (cols - 1) * gap) * 0.5;
          const oy = (height - (rows - 1) * gap) * 0.5;
          reset(Math.round((x - ox) / gap), Math.round((y - oy) / gap));
        },
        step() {
          // Advance 2 DFS steps per frame for crisp pacing
          for (let k = 0; k < 2; k++) {
            if (!stack.length) {
              reset(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows));
              break;
            }
            const [cx, cy] = stack[stack.length - 1];
            const options = [];
            for (let d = 0; d < dirs.length; d++) {
              const nx = cx + dirs[d][0];
              const ny = cy + dirs[d][1];
              if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny * cols + nx]) {
                options.push([nx, ny]);
              }
            }
            if (options.length) {
              const [nx, ny] = options[Math.floor(Math.random() * options.length)];
              visited[ny * cols + nx] = 1;
              edges.push([cx, cy, nx, ny]);
              stack.push([nx, ny]);
            } else {
              stack.pop();
            }
          }

          ctx.clearRect(0, 0, width, height);

          // Visited tree corridors
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = "rgba(133, 191, 255, 0.28)";
          ctx.beginPath();
          for (let i = 0; i < edges.length; i++) {
            const [x1, y1] = coord(edges[i][0], edges[i][1]);
            const [x2, y2] = coord(edges[i][2], edges[i][3]);
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
          }
          ctx.stroke();

          // Active DFS stack path
          if (stack.length > 1) {
            ctx.lineWidth = 2.1;
            ctx.strokeStyle = "rgba(190, 232, 255, 0.72)";
            ctx.beginPath();
            for (let i = 0; i < stack.length; i++) {
              const [sx, sy] = coord(stack[i][0], stack[i][1]);
              if (i === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.stroke();

            const [fx, fy] = coord(stack[stack.length - 1][0], stack[stack.length - 1][1]);
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }

          applyCenterVeil();
        }
      };
    }

    /* --- Scene 5: Force-Directed Knowledge Graph (Interdisciplinary Collaboration) --- */
    function makeNetworkScene() {
      const count = Math.min(72, Math.max(40, Math.floor((width * height) / 18000)));
      const nodes = [];
      const edges = [];
      const pulses = [];

      for (let i = 0; i < count; i++) {
        nodes.push({
          x: width * (0.12 + Math.random() * 0.76),
          y: height * (0.14 + Math.random() * 0.72),
          vx: 0,
          vy: 0,
          r: 2.2 + Math.random() * 2.4
        });
      }

      // Connect each node to 3 nearest neighbors
      for (let i = 0; i < count; i++) {
        const dists = [];
        for (let j = 0; j < count; j++) {
          if (i === j) continue;
          dists.push({ j, d: Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) });
        }
        dists.sort((a, b) => a.d - b.d);
        for (let k = 0; k < 3; k++) {
          const j = dists[k].j;
          if (i < j) edges.push([i, j]);
        }
      }

      for (let p = 0; p < 14; p++) {
        pulses.push({
          edgeIdx: Math.floor(Math.random() * edges.length),
          t: Math.random(),
          speed: 0.008 + Math.random() * 0.012
        });
      }

      return {
        tap(x, y) {
          nodes.forEach((n) => {
            const dx = n.x - x;
            const dy = n.y - y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 260) {
              const imp = (1 - d / 260) * 8.5;
              n.vx += (dx / d) * imp;
              n.vy += (dy / d) * imp;
            }
          });
        },
        step() {
          ctx.clearRect(0, 0, width, height);

          // Repulsion
          for (let i = 0; i < count; i++) {
            for (let j = i + 1; j < count; j++) {
              const dx = nodes[i].x - nodes[j].x;
              const dy = nodes[i].y - nodes[j].y;
              const d2 = dx * dx + dy * dy + 60;
              if (d2 > 22000) continue;
              const f = 140 / d2;
              const d = Math.sqrt(d2);
              nodes[i].vx += (dx / d) * f;
              nodes[i].vy += (dy / d) * f;
              nodes[j].vx -= (dx / d) * f;
              nodes[j].vy -= (dy / d) * f;
            }
          }

          // Hookean spring edges
          edges.forEach(([i, j]) => {
            const a = nodes[i], b = nodes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 1;
            const rest = 115;
            const f = (d - rest) * 0.0022;
            a.vx += (dx / d) * f;
            a.vy += (dy / d) * f;
            b.vx -= (dx / d) * f;
            b.vy -= (dy / d) * f;
          });

          // Integrate with mild center gravity & viscous drag
          nodes.forEach((n) => {
            n.vx += (width * 0.5 - n.x) * 0.00018;
            n.vy += (height * 0.5 - n.y) * 0.00018;
            n.vx *= 0.91;
            n.vy *= 0.91;
            n.x += n.vx;
            n.y += n.vy;
          });

          // Draw edges
          ctx.lineWidth = 1;
          edges.forEach(([i, j]) => {
            const a = nodes[i], b = nodes[j];
            const d = Math.hypot(b.x - a.x, b.y - a.y);
            if (d > 260) return;
            ctx.strokeStyle = `rgba(174, 212, 236, ${(0.28 * (1 - d / 260)).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          });

          // Pointer dynamic links
          if (pointer.active) {
            nodes.forEach((n) => {
              const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
              if (d < 150) {
                ctx.strokeStyle = `rgba(222, 146, 134, ${(0.45 * (1 - d / 150)).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(pointer.x, pointer.y);
                ctx.lineTo(n.x, n.y);
                ctx.stroke();
              }
            });
          }

          // Nodes
          nodes.forEach((n, idx) => {
            ctx.fillStyle = idx % 7 === 0 ? "rgba(226, 144, 132, 0.85)" : "rgba(204, 230, 246, 0.72)";
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
          });

          // Signal pulses traveling along edges
          pulses.forEach((p) => {
            p.t += p.speed;
            if (p.t >= 1) {
              p.t = 0;
              p.edgeIdx = Math.floor(Math.random() * edges.length);
            }
            const [i, j] = edges[p.edgeIdx];
            const a = nodes[i], b = nodes[j];
            const px = a.x + (b.x - a.x) * p.t;
            const py = a.y + (b.y - a.y) * p.t;
            ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
            ctx.beginPath();
            ctx.arc(px, py, 2.3, 0, Math.PI * 2);
            ctx.fill();
          });

          applyCenterVeil();
        }
      };
    }

    const builders = {
      boids: makeBoidsScene,
      voronoi: makeVoronoiScene,
      life: makeLifeScene,
      dfs: makeDfsScene,
      network: makeNetworkScene
    };

    let lastTime = performance.now();
    function loop(now) {
      if (!running) return;
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (activeScene && activeScene.step) activeScene.step(dt);
    }

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    });

    canvas.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      if (activeScene && activeScene.tap) {
        activeScene.tap(e.clientX - rect.left, e.clientY - rect.top);
      }
    });

    window.addEventListener("resize", () => {
      if (running) resize();
    });

    return {
      start(algoId) {
        resize();
        currentId = algoId || "boids";
        activeScene = (builders[currentId] || builders.boids)();
        running = true;
        lastTime = performance.now();
        if (rafId) cancelAnimationFrame(rafId);
        loop(lastTime);
      },
      setScene(algoId) {
        currentId = algoId || "boids";
        activeScene = (builders[currentId] || builders.boids)();
      },
      stop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
      }
    };
  }

  return {
    initMonogram,
    initResearchVignettes,
    createStoryEngine
  };
})();
