// PIMM 페이지의 바코드. 글자를 Code 128(B)로 만들고, 구겨진 모양을 TPS로 편 뒤
// 캔버스에 그려진 픽셀을 가로로 훑어 실제로 읽는다. 읽은 값이 맞을 때만 "읽기 성공"이 된다.
(() => {
  const PATTERNS = ("212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 " +
    "112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 " +
    "321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
    "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 " +
    "311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 " +
    "141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 " +
    "121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 " +
    "114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112").split(" ");
  const START_B = 104, STOP = 106;

  function encode(text) {
    const codes = [START_B, ...[...text].map((c) => c.charCodeAt(0) - 32)];
    codes.push(codes.reduce((sum, c, i) => sum + c * Math.max(1, i), 0) % 103, STOP);
    const bars = [];
    let x = 0;
    for (const code of codes) {
      [...PATTERNS[code]].forEach((w, i) => {
        if (i % 2 === 0) bars.push([x, x + +w]);
        x += +w;
      });
    }
    return { bars, modules: x };
  }

  function matchSymbol(widths) {
    const total = widths.reduce((a, b) => a + b, 0);
    let best = -1, bestError = 0.25;
    for (let code = 0; code < 106; code++) {
      let error = 0;
      for (let i = 0; i < 6; i++) {
        const diff = Math.abs((widths[i] * 11) / total - +PATTERNS[code][i]);
        if (diff > 0.7) { error = Infinity; break; }
        error += diff;
      }
      if (error / 11 < bestError) { best = code; bestError = error / 11; }
    }
    return best;
  }

  // 한 줄의 밝기 값에서 Code 128을 읽는다. 체크섬까지 맞아야 글자를 돌려준다.
  function decodeRow(dark) {
    const runs = [];
    let start = dark.indexOf(true);
    if (start < 0) return null;
    for (let i = start + 1; i <= dark.length; i++) {
      if (dark[i] !== dark[i - 1]) { runs.push(i - start); start = i; }
    }
    for (let s = 0; s + 6 < runs.length; s += 2) {
      if (matchSymbol(runs.slice(s, s + 6)) !== START_B) continue;
      const codes = [];
      for (let p = s + 6; p + 6 <= runs.length; p += 6) {
        if (p + 8 >= runs.length && codes.length > 1) {
          const check = codes.pop();
          const sum = codes.reduce((a, c, i) => a + c * (i + 1), START_B) % 103;
          return sum === check ? codes.map((c) => String.fromCharCode(c + 32)).join("") : null;
        }
        const code = matchSymbol(runs.slice(p, p + 6));
        if (code < 0 || code > 102) break;
        codes.push(code);
      }
    }
    return null;
  }

  // ---- TPS: 제어점 16×3개로 (N+3)×(N+3) 선형계를 풀어 역행렬을 한 번만 구해 둔다 ----
  const COLS = 16, ROWS = 3, N = COLS * ROWS;
  const U = (dx, dy) => { const r2 = dx * dx + dy * dy; return r2 ? 0.5 * r2 * Math.log(r2) : 0; };

  function invert(m) {
    const n = m.length;
    const a = m.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      [a[c], a[p]] = [a[p], a[c]];
      const d = a[c][c];
      for (let j = 0; j < 2 * n; j++) a[c][j] /= d;
      for (let r = 0; r < n; r++) {
        const f = a[r][c];
        if (r === c || !f) continue;
        for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[c][j];
      }
    }
    return a.map((row) => row.slice(n));
  }

  if (typeof module !== "undefined") { module.exports = { encode, decodeRow, PATTERNS }; return; }

  const canvas = document.querySelector("#barcode");
  const name = document.querySelector("#name");
  const status = document.querySelector("#read-status");
  const button = document.querySelector("#crumple");
  if (!canvas) return;
  const TEXT = canvas.dataset.text;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const style = getComputedStyle(document.documentElement);
  const INK = style.getPropertyValue("--ink").trim(), RED = style.getPropertyValue("--red").trim();
  const { bars, modules } = encode(TEXT);
  const SAMPLES = 20;

  // 글자마다 자기 막대 아래에 놓는다. 시작 문자가 11칸, 글자 하나가 11칸이다.
  name.replaceChildren(...[...TEXT].map((c, n) => {
    const i = document.createElement("i");
    i.textContent = c;
    i.style.left = ((16.5 + 11 * n) / modules) * 100 + "%";
    i.style.setProperty("--n", n);
    return i;
  }));

  let box, grid, offsets = Array.from({ length: N }, () => [0, 0]), weights, run = 0;

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const c = canvas.getBoundingClientRect(), t = name.getBoundingClientRect();
    canvas.width = Math.round(c.width * dpr);
    canvas.height = Math.round(c.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    box = { x: t.left - c.left, y: c.height * 0.13, w: t.width, h: c.height * 0.76, cw: c.width, ch: c.height, dpr };
    const aspect = box.h / box.w;
    grid = Array.from({ length: N }, (_, i) => [(i % COLS) / (COLS - 1), (Math.floor(i / COLS) / (ROWS - 1)) * aspect]);
    const L = Array.from({ length: N + 3 }, () => new Array(N + 3).fill(0));
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) L[i][j] = U(grid[i][0] - grid[j][0], grid[i][1] - grid[j][1]);
      [1, ...grid[i]].forEach((v, k) => { L[i][N + k] = L[N + k][i] = v; });
    }
    const inv = invert(L);
    // 막대 모서리의 점마다 "제어점 48개를 얼마씩 섞으면 되는지"를 미리 계산한다.
    weights = bars.map((bar) => bar.map((m) => Array.from({ length: SAMPLES }, (_, s) => {
      const x = m / modules, y = (s / (SAMPLES - 1)) * aspect;
      const basis = [...grid.map((g) => U(x - g[0], y - g[1])), 1, x, y];
      const w = new Float64Array(N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N + 3; i++) w[j] += basis[i] * inv[i][j];
      return w;
    })));
  }

  const place = (i, k = 1) => [grid[i][0] + offsets[i][0] * k, grid[i][1] + offsets[i][1] * k];

  function drawBars(k) {
    ctx.clearRect(0, 0, box.cw, box.ch);
    ctx.fillStyle = INK;
    const pts = grid.map((_, i) => place(i, k));
    const at = (w) => {
      let x = 0, y = 0;
      for (let j = 0; j < N; j++) { x += w[j] * pts[j][0]; y += w[j] * pts[j][1]; }
      return [box.x + x * box.w, box.y + y * box.w];
    };
    for (const [left, right] of weights) {
      ctx.beginPath();
      left.forEach((w) => ctx.lineTo(...at(w)));
      for (let s = SAMPLES - 1; s >= 0; s--) ctx.lineTo(...at(right[s]));
      ctx.fill();
    }
  }

  function drawPoints(k, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    const pts = grid.map((_, i) => { const p = place(i, k); return [box.x + p[0] * box.w, box.y + p[1] * box.w]; });
    for (let r = 0; r < ROWS; r++) {
      ctx.beginPath();
      for (let c = 0; c < COLS; c++) ctx.lineTo(...pts[r * COLS + c]);
      ctx.stroke();
    }
    const radius = box.cw < 600 ? 3 : 5;
    for (const [x, y] of pts) {
      ctx.beginPath(); ctx.arc(x, y, radius, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawLaser(t) {
    const y = box.y + box.h * t;
    ctx.save();
    ctx.fillStyle = RED;
    ctx.globalAlpha = 0.16; ctx.fillRect(0, y - 9, box.cw, 18);
    ctx.globalAlpha = 1; ctx.fillRect(0, y - 1.5, box.cw, 3);
    ctx.restore();
  }

  // 막대만 그린 상태에서 가로줄 11개를 훑어 읽는다.
  function decode() {
    drawBars(1);
    for (let i = 0; i < 11; i++) {
      const y = Math.round((box.y + box.h * (0.08 + 0.084 * i)) * box.dpr);
      const px = ctx.getImageData(0, y, canvas.width, 1).data;
      const dark = Array.from({ length: canvas.width }, (_, x) => px[x * 4 + 3] > 127);
      const text = decodeRow(dark);
      if (text) return text;
    }
    return null;
  }

  function show(state, message) {
    status.dataset.state = state;
    status.textContent = message;
    name.dataset.read = state === "ok";
  }

  const tween = (ms, id, frame) => new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      if (id !== run) return done(false);
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      frame(t);
      t < 1 ? requestAnimationFrame(step) : done(true);
    };
    requestAnimationFrame(step);
  });

  async function read(id, allowFix = true) {
    show("busy", "읽는 중");
    if (!calm && !(await tween(520, id, (t) => { drawBars(1); drawLaser(t); }))) return;
    const text = decode();
    if (text === TEXT) return show("ok", "읽기 성공 " + text);
    show("fail", "읽기 실패");
    if (!allowFix) return;
    if (!calm && !(await tween(520, id, (t) => { drawBars(1); drawPoints(1, t); }))) return;
    show("busy", "제어점 48개로 펴는 중");
    if (!calm && !(await tween(1000, id, (t) => {
      const k = Math.pow(1 - t, 3);
      drawBars(k); drawPoints(k, Math.min(1, (1 - t) * 4));
    }))) return;
    offsets.forEach((o) => { o[0] = o[1] = 0; });
    read(id, false);
  }

  // 읽히지 않을 때까지 조금씩 더 구긴다.
  function crumple() {
    const p = Array.from({ length: 6 }, () => Math.random() * 6.28);
    const aspect = box.h / box.w;
    let amp = 0.55;
    do {
      offsets = grid.map(([x, y], i) => {
        const v = y / aspect, row = Math.floor(i / COLS);
        const fold = Math.sin(x * 34 + p[0] + v * 2.4) * 0.018 + Math.sin(x * 19 + p[1] - v * 3) * 0.02;
        const bend = Math.sin(v * 3.1 + x * 5 + p[2]) * 0.022;
        const rise = Math.sin(x * 9 + p[3]) * 0.1 + Math.sin(x * 21 + p[4] + row) * 0.045;
        return [(fold + bend) * amp, rise * amp * aspect];
      });
      amp += 0.12;
    } while (decode() && amp < 3);
  }

  function start() {
    const id = ++run;
    crumple();
    read(id);
  }

  let grab = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    run++;
    grab = { x: e.clientX, y: e.clientY, from: offsets.map((o) => [...o]) };
    const r = canvas.getBoundingClientRect();
    const gx = (e.clientX - r.left - box.x) / box.w, gy = (e.clientY - r.top - box.y) / box.w;
    grab.pull = grid.map((_, i) => { const [x, y] = place(i); return Math.exp(-((x - gx) ** 2) / 0.005 - ((y - gy) ** 2) / 0.09); });
    canvas.setPointerCapture(e.pointerId);
    show("busy", "구기는 중");
    drawBars(1); drawPoints(1, 1);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const limit = (v) => Math.max(-0.16, Math.min(0.16, v));
    const dx = limit((e.clientX - grab.x) / box.w), dy = limit((e.clientY - grab.y) / box.w);
    offsets = grab.from.map((o, i) => [o[0] + dx * grab.pull[i], o[1] + dy * grab.pull[i]]);
    drawBars(1); drawPoints(1, 1);
  });
  const release = () => { if (grab) { grab = null; read(++run); } };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  button.addEventListener("click", start);

  let width = 0;
  new ResizeObserver(() => {
    const w = canvas.clientWidth;
    if (w === width) return;
    const first = !width;
    width = w;
    layout();
    if (first && !calm) return crumple();
    offsets.forEach((o) => { o[0] = o[1] = 0; });
    read(++run, false);
  }).observe(canvas);

  // 화면에 들어왔을 때 처음 한 번 편다.
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || calm) return;
    seen.disconnect();
    setTimeout(() => { if (!run) read(++run); }, 500);
  }, { threshold: 0.6 });
  seen.observe(canvas);
})();
