// 메인의 유리 폴더 네 개. 폴더를 누르면 안의 서류가 올라오고 아래에 그 폴더의 목록이 나온다.
// 뒤판의 무늬는 이미지가 아니라 노이즈로 그린다. (Glass Folder Cards 컴포넌트를 React 없이 옮긴 것)
(() => {
  const folders = [...document.querySelectorAll(".gf-root")];
  if (!folders.length) return;

  /* ---------- 열고 닫기 ---------- */
  function setOpen(target) {
    for (const f of folders) {
      const open = f === target;
      const button = f.querySelector(".gf-hit");
      // 닫은 직후에는 마우스가 올라가 있어도 들리지 않게 해서 완전히 닫힌 모습을 보여 준다.
      f.toggleAttribute("data-shut", !open && f.hasAttribute("data-open"));
      f.toggleAttribute("data-open", open);
      f.querySelector(".gf-state").textContent = open ? "닫기" : "열기";
      button.setAttribute("aria-expanded", open);
      f.querySelector(".gf-files").inert = !open;
      document.getElementById(button.getAttribute("aria-controls")).hidden = !open;
    }
  }
  folders.forEach((f) => {
    // 서류가 아닌 곳이면 앞면이든 뒤판이든 눌러서 열고 닫는다.
    f.addEventListener("click", (e) => { if (!e.target.closest(".gf-sheet")) setOpen(f.hasAttribute("data-open") ? null : f); });
    f.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !f.hasAttribute("data-open")) return;
      setOpen(null);
      f.querySelector(".gf-hit").focus();
    });

    // 포인터를 따라 폴더가 살짝 기울고 유리의 빛이 움직인다.
    let raf = 0, x = 0, y = 0;
    const write = () => { raf = 0; f.style.setProperty("--gf-px", x.toFixed(3)); f.style.setProperty("--gf-py", y.toFixed(3)); };
    const queue = () => { if (!raf) raf = requestAnimationFrame(write); };
    f.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = f.getBoundingClientRect();
      x = ((e.clientX - r.left) / r.width) * 2 - 1;
      y = ((e.clientY - r.top) / r.height) * 2 - 1;
      queue();
    });
    f.addEventListener("pointerleave", () => { x = y = 0; queue(); f.removeAttribute("data-shut"); });
  });
  // 폴더 바깥의 빈 곳을 눌러도 닫힌다.
  document.querySelector("#work").addEventListener("click", (e) => { if (!e.target.closest(".gf-root, .panel")) setOpen(null); });
  setOpen(null);   // 처음에는 모든 폴더를 닫아 둔다.

  /* ---------- 증명서 이미지의 빛 ---------- */
  // 마우스 위치를 이미지마다 그 이미지 기준 좌표로 넘긴다. 빛을 그리는 일은 CSS가 한다.
  {
    const cards = [...document.querySelectorAll(".cert-pic")];
    let mx = -999, my = -999, waiting = false;
    const place = () => {
      waiting = false;
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--x", (mx - r.left).toFixed(1)); c.style.setProperty("--y", (my - r.top).toFixed(1)); c.style.setProperty("--xp", (mx / innerWidth).toFixed(3));
      }
    };
    const ask = () => { if (!waiting && cards[0].offsetParent) { waiting = true; requestAnimationFrame(place); } };
    document.addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; ask(); }, { passive: true });
    document.addEventListener("scroll", ask, { passive: true });
  }

  /* ---------- 증명서 크게 보기 ---------- */
  const viewer = document.querySelector("#viewer"), big = viewer.querySelector("img");
  document.querySelectorAll("a.zoom").forEach((a) => a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    big.src = a.href;
    big.alt = a.dataset.title + " 증명서";
    document.querySelector("#viewer-title").textContent = a.dataset.title;
    viewer.showModal();
    viewer.scrollTop = 0;
  }));
  viewer.addEventListener("click", (e) => { if (e.target === viewer || e.target.closest("button")) viewer.close(); });

  /* ---------- 뒤판 무늬 ---------- */
  const ART = {
    ember: { colors: ["#07090c", "#16252c", "#3d5f68", "#1a1416", "#a3201a", "#ef4a2b", "#ff8a5c"], scale: 0.62, warp: 3.2, angle: -0.5, gloss: 0.55, veins: 0.6 },
    verdant: { colors: ["#070b08", "#173024", "#4f7a5a", "#141812", "#a7843a", "#e9cf87", "#fbf3d6"], scale: 0.7, warp: 3.4, angle: 2.1, gloss: 0.5, veins: 0.5 },
    lagoon: { colors: ["#05080d", "#0e2236", "#1f5f8b", "#101820", "#1c8fd6", "#5cc8f5", "#e6f7ff"], scale: 0.66, warp: 3.0, angle: 1.1, gloss: 0.5, veins: 0.45 },
    aurora: { streak: true, colors: ["#f4efe9", "#e9c2b8", "#c2433f", "#2a1e2a", "#22395e", "#6f97c2", "#e5edf4"], scale: 0.7, warp: 1.4, angle: -0.62, gloss: 0.18, veins: 0 },
  };
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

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

  function makeFbm(seed) {
    const r = rng(seed), perm = new Uint8Array(512), grad = new Float32Array(512);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; grad[i * 2] = Math.cos(a); grad[i * 2 + 1] = Math.sin(a); }
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      const dot = (h, dx, dy) => grad[h * 2] * dx + grad[h * 2 + 1] * dy;
      const d00 = dot(perm[X + perm[Y]], xf, yf), d10 = dot(perm[X + 1 + perm[Y]], xf - 1, yf);
      const d01 = dot(perm[X + perm[Y + 1]], xf, yf - 1), d11 = dot(perm[X + 1 + perm[Y + 1]], xf - 1, yf - 1);
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      return d00 + u * (d10 - d00) + v * (d01 - d00 + u * (d11 - d01 - d10 + d00));
    };
    return (x, y, octaves) => {
      let sum = 0, amp = 0.5;
      for (let i = 0; i < octaves; i++) {
        sum += amp * noise(x, y);
        [x, y] = [1.6 * x + 1.2 * y + 7.1, -1.2 * x + 1.6 * y + 3.3];
        amp *= 0.5;
      }
      return sum;
    };
  }

  // 노이즈를 두 번 접어 높이로 삼고 기울기로 빛을 계산한다. 줄 단위로 나눠 그려 화면이 끊기지 않게 한다.
  function* paint(w, h, art, seed) {
    const stops = art.colors.map(rgb), last = stops.length - 1, m = Math.min(w, h);
    const fbm = makeFbm(seed * 977 + 13), r = rng(seed + 1);
    const ox = r() * 50, oy = r() * 50, angle = art.angle + (r() - 0.5) * 0.5, ca = Math.cos(angle), sa = Math.sin(angle);
    const F = new Float32Array(w * h), Q = new Float32Array(w * h), k0 = art.warp;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = (x - w / 2) / m, v = (y - h / 2) / m;
        let px = (u * ca - v * sa) * art.scale, py = (u * sa + v * ca) * art.scale;
        if (art.streak) { px *= 0.14; py *= 2.2; }
        px += ox; py += oy;
        const qx = fbm(px, py, 3), qy = fbm(px + 5.2, py + 1.3, 3);
        const rx = fbm(px + k0 * qx + 1.7, py + k0 * qy + 9.2, 3), ry = fbm(px + k0 * qx + 8.3, py + k0 * qy + 2.8, 3);
        F[y * w + x] = fbm(px + k0 * rx, py + k0 * ry, 4);
        Q[y * w + x] = Math.hypot(qx, qy);
      }
      yield;
    }
    const sorted = Float32Array.from(F).sort();
    const lo = sorted[Math.floor(F.length * 0.02)], k = 1 / (sorted[Math.floor(F.length * 0.98)] - lo || 1);
    const slope = k * m * 0.012, out = new ImageData(w, h), px = out.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, t = Math.min(1, Math.max(0, (F[i] - lo) * k));
      const j = Math.min(last - 1, Math.floor(t * last));
      let f = t * last - j;
      f = f * f * (3 - 2 * f);
      const gx = (F[x < w - 1 ? i + 1 : i] - F[x ? i - 1 : i]) * slope, gy = (F[y < h - 1 ? i + w : i] - F[y ? i - w : i]) * slope;
      const nd = (gx * 0.55 + gy * 0.65 + 0.52) / Math.sqrt(gx * gx + gy * gy + 1);
      const spec = Math.pow(Math.max(0, nd), 24) * art.gloss * 255;
      const vein = art.veins * Math.max(0, 1 - Math.abs(Q[i] - 0.42) * 14) * 0.6;
      const lit = (0.82 + 0.28 * nd) * (1 + 0.035 * Math.sin(t * 150 + Q[i] * 24)) * (1 - vein);
      for (let c = 0; c < 3; c++) px[i * 4 + c] = (stops[j][c] + (stops[j + 1][c] - stops[j][c]) * f) * lit + spec;
      px[i * 4 + 3] = 255;
    }
    return out;
  }

  const jobs = [...document.querySelectorAll("canvas.gf-art")];
  let job = null, canvas = null;
  function tick() {
    const until = performance.now() + 7;
    while (performance.now() < until) {
      if (!job) {
        canvas = jobs.shift();
        if (!canvas) return;
        canvas.width = 364; canvas.height = 296;
        job = paint(364, 296, ART[canvas.dataset.art], +canvas.dataset.seed);
      }
      const { done, value } = job.next();
      if (done) { canvas.getContext("2d").putImageData(value, 0, 0); canvas.setAttribute("data-ready", ""); job = null; }
    }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    requestAnimationFrame(tick);
  }, { rootMargin: "800px" }).observe(folders[0]);
})();
