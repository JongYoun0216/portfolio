// THU 캡스톤 페이지의 설명 영상과 노선도. 숫자는 모두 당시 저장된 파일에서 뽑은 값이다.
(() => {
  "use strict";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. 질문 하나가 답이 되기까지를 따라가는 설명 영상 ---------- */
  {
    // 500자 조각이 책 앞부분, 공원 60곳, 맨 뒤(색인과 판권)에 각각 몇 개씩 있는지
    const COUNT = [17,22,23,20,14,21,23,20,13,23,22,14,23,23,13,24,19,22,24,22,19,14,20,23,14,22,23,22,12,14,22,21,14,22,14,23,23,23,20,23,24,23,22,23,22,22,24,14,22,23,22,22,23,23,23,23,23,12,24,13,14,55];
    // 공원이 아닌 덩어리 9개의 글자 수 (앞 4개, 뒤 5개)
    const FRONT = [199, 1391, 2555, 2819], BACK = [5937, 5334, 5938, 5611, 3710];
    const PARKS = "Abisko|스웨덴,Abruzzo, Lazio e Molise|이탈리아,Aigüestortes|스페인,La Maddalena|이탈리아,Atlantic Islands of Galicia|스페인,Dolomiti Bellunesi|이탈리아,Berchtesgaden|독일,Black Forest|독일,Brecon Beacons|웨일스,Cairngorms|스코틀랜드,Carpathian|우크라이나,Cinque Terre|이탈리아,Connemara|아일랜드,Curonian Spit|리투아니아,Dartmoor|잉글랜드,Doñana|스페인,Durmitor|몬테네그로,Écrins|프랑스,Etna|이탈리아,Gauja|라트비아,Golfo di Orosei|이탈리아,Hardangervidda|노르웨이,Hohe Tauern|오스트리아,Hortobágy|헝가리,Jostedalsbreen|노르웨이,Jotunheimen|노르웨이,Killarney|아일랜드,Kornati Islands|크로아티아,Lahemaa|에스토니아,Lake District|잉글랜드,Lake Skadar|몬테네그로,Lemmenjoki|핀란드,Loch Lomond|스코틀랜드,Alonissos|그리스,Nordvest-Spitsbergen|노르웨이,Ordesa y Monte Perdido|스페인,Oulanka|핀란드,Paklenica|크로아티아,Peak District|잉글랜드,Pembrokeshire Coast|웨일스,Peneda-Gerês|포르투갈,Picos de Europa|스페인,Pirin|불가리아,Plitvice|크로아티아,Port-Cros|프랑스,Pyrenees|프랑스,Retezat|루마니아,Sarek|스웨덴,Saxon Switzerland|독일,Sierra Nevada|스페인,Slovenský Raj|슬로바키아,Snæfellsjökull|아이슬란드,Snowdonia|웨일스,Swiss National Park|스위스,Tatras|폴란드,Triglav|슬로베니아,Valbona Valley|알바니아,Vatnajökull|아이슬란드,Vikos-Aoös|그리스,Wadden Sea|덴마크"
      .split(/,(?=[^ ])/).map((v) => v.split("|"));
    const DONANA = "0111100111100110001";            // Doñana의 19조각 가운데 공원 이름이 들어 있는 조각
    const PICKED = [5, 13, 17, 24, 30];              // 맨 뒤 55조각 가운데 처음 버전이 고른 자리
    const RANKED = [1,15,50,25,11,17,48,44,51,23,52,58,53,30,38,47,20,16,3,42,45,7,9,31,24];   // Icehotel 질문과 단어가 많이 겹치는 순서
    const ASK = ["책에 나온 공원은 모두 몇 곳이고, 그중 스페인에는 몇 곳인가?", "Icehotel은 무엇으로, 몇 년에 시작했나?"];
    const DUR = [7000, 10000, 9000, 8000, 9500, 9500, 10500, 8500, 10000];

    const story = document.querySelector("#story"), scenes = [...story.querySelectorAll(".sc")], $ = (s) => story.querySelector(s);
    const clamp = (v) => Math.max(0, Math.min(1, v)), sum = (a) => a.reduce((x, y) => x + y, 0), total = sum(COUNT);

    // 책을 앞에서 뒤까지 한 줄로 그린다. 칸의 너비는 분량에 비례한다.
    function makeStrip(el) {
      const share = (list, n) => list.map((v) => [0, n * v / sum(list)]);
      const all = [...share(FRONT, COUNT[0]), ...COUNT.slice(1, 61).map((n, i) => [i + 1, n]), ...share(BACK, COUNT[61])];
      el.innerHTML = all.map(([u, w]) => `<i style="flex-grow:${w.toFixed(2)}"${u ? "" : ' class="ref"'}></i>`).join("");
      const blocks = [...el.children];
      return { blocks, parks: blocks.slice(4, 64) };
    }
    const mark = $("#s2-mark");
    mark.style.left = sum(COUNT.slice(0, 16)) / total * 100 + "%"; mark.style.width = COUNT[16] / total * 100 + "%";
    $("#s2-bits").innerHTML = [...DONANA].map((c) => c === "1" ? "<li></li>" : '<li class="no">?</li>').join("");
    $("#s3-cells").innerHTML = Array.from({ length: 55 }, (_, i) => PICKED.includes(i) ? '<li class="hit"></li>' : "<li></li>").join("");
    const bits = [...$("#s2-bits").children], hits = [...story.querySelectorAll("#s3-cells .hit")];
    const s5 = makeStrip($("#s5-strip")), s7 = makeStrip($("#s7-strip")), s9 = makeStrip($("#s9-strip"));
    const types6 = $("#s6-types"), types9 = $("#s9-types"), rows = $("#s7-rows"), list = $("#s7-list");
    const put = (id, v) => { const el = $(id); if (el.textContent !== String(v)) el.textContent = v; };
    let drawn = "";

    // 장면마다 시간 t(ms)에 맞는 모습을 그린다. 같은 t에는 늘 같은 화면이 나온다.
    const hooks = [
      null,
      (t) => {
        const c = clamp((t - 600) / 2400);
        $("#s2-strip").style.setProperty("--cut", c); put("#s2-n", Math.round(total * c).toLocaleString("ko-KR"));
        bits.forEach((b, i) => b.classList.toggle("in", t >= 4400 + i * 90));
      },
      (t) => hits.forEach((h, i) => h.classList.toggle("go", t >= 2700 + i * 260)),
      null,
      (t) => {
        const n = Math.floor(69 * clamp((t - 500) / 2800));
        s5.blocks.forEach((b, i) => { b.classList.toggle("in", i < n); b.classList.toggle("go", i > 63 && i < 68 && t >= 5700); });
        s5.parks[15].classList.toggle("es", t >= 4300); put("#s5-n", n);
      },
      (t) => {
        const k = t >= 900 && t < 2800 ? Math.floor((t - 900) / 380) : -1;
        [...types6.children].forEach((li, i) => { li.classList.toggle("go", i === k); li.classList.toggle("pick", i === 0 && t >= 3000); });
        types6.classList.toggle("done", t >= 3000);
      },
      (t) => {
        const n = Math.floor(60 * clamp((t - 900) / 7200)), size = story.clientWidth < 640 ? 3 : 6;
        s7.parks.forEach((b, i) => { b.className = i < n ? (PARKS[i][1] === "스페인" ? "es" : "lit") : ""; });
        put("#s7-n", n);
        if (drawn === n + "/" + size) return;
        drawn = n + "/" + size; rows.style.setProperty("--rows", size);
        rows.innerHTML = PARKS.slice(Math.max(0, n - size), n).map((p, i) => `<li${p[1] === "스페인" ? ' class="es"' : ""}><span>${Math.max(0, n - size) + i + 1}</span><span>${p[0]}</span><span>${p[1]}</span></li>`).join("");
        const es = PARKS.slice(0, n).filter((p) => p[1] === "스페인");
        put("#s7-es", es.length); list.innerHTML = es.map((p) => `<li>${p[0]}</li>`).join("");
      },
      (t) => { put("#s8-a", Math.round(60 * clamp((t - 900) / 900))); put("#s8-b", Math.round(6 * clamp((t - 2400) / 700))); },
      (t) => {
        const k = Math.floor(25 * clamp((t - 3000) / 2600)), read = new Set(RANKED.slice(0, k));
        [...types9.children].forEach((li, i) => li.classList.toggle("pick", i === 4 && t >= 1400)); types9.classList.toggle("done", t >= 1400);
        s9.parks.forEach((b, i) => { b.className = read.has(i + 1) ? (i === 0 && t >= 6000 ? "es" : "lit") : t >= 3000 ? "dim" : ""; });
        put("#s9-n", k);
      },
    ];
    const timed = scenes.map((s) => [...s.querySelectorAll("[data-at]")].map((el) => [+el.dataset.at, el]));
    const chapters = [...story.querySelectorAll(".st-chap span")], cap = $("#st-cap"), play = $("#st-play"), prev = $("#st-prev"), next = $("#st-next");
    const segs = scenes.map((s, i) => {
      const b = document.createElement("button"); b.type = "button"; b.innerHTML = "<i></i>";
      b.setAttribute("aria-label", `장면 ${i + 1}: ${s.dataset.title}`); b.addEventListener("click", () => go(i)); $("#st-seg").append(b); return b;
    });

    let cur = -1, t = 0, playing = false, wanted = !still, seen = false, ended = false, raf = 0, last = 0;
    function paint() {
      for (const [at, el] of timed[cur]) el.classList.toggle("in", t >= at);
      hooks[cur]?.(t);
      segs.forEach((b, k) => b.style.setProperty("--f", k < cur ? 1 : k > cur ? 0 : clamp(t / DUR[cur])));
    }
    function showScene(i, at) {
      if (i !== cur) {
        cur = i; const d = scenes[i].dataset;
        scenes.forEach((s, k) => s.classList.toggle("on", k === i));
        put("#st-title", d.title); put("#st-text", d.text); put("#st-chapter", d.chapter); put("#st-count", `${i + 1} / ${scenes.length}`); put("#st-q", ASK[i === 8 ? 1 : 0]);
        chapters.forEach((c) => c.classList.toggle("cur", c.textContent === d.chapter));
        segs.forEach((b, k) => k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
        prev.disabled = i === 0; next.disabled = i === scenes.length - 1;
      }
      t = at; paint();
    }
    function label() { play.textContent = playing ? "멈추기" : ended ? "처음부터 다시 보기" : "재생"; cap.setAttribute("aria-live", playing ? "off" : "polite"); }
    function setPlaying(on) {
      // 다 그려진 장면에서 재생을 시작하면 그 장면을 처음부터, 끝까지 본 뒤라면 첫 장면부터 다시 보여 준다.
      if (on && ended) { ended = false; showScene(0, 0); } else if (on && t >= DUR[cur]) showScene(cur, 0);
      playing = on; label();
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function frame() {
      raf = 0; if (!playing) return;
      // 화면 갱신이 드문 환경에서도 실제 시간대로 가도록 시계를 직접 읽는다. 오래 멈췄다 돌아와도 1초까지만 건너뛴다.
      const now = performance.now(); t += Math.min(Math.max(now - last, 0), 1000); last = now;
      if (t < DUR[cur]) paint();
      else if (cur < scenes.length - 1) showScene(cur + 1, 0);
      else { t = DUR[cur]; paint(); ended = true; wanted = false; setPlaying(false); return; }
      raf = requestAnimationFrame(frame);
    }
    // 재생 중에 고르면 그 장면을 처음부터, 멈춘 상태에서 고르면 다 그려진 모습을 보여 준다.
    function go(i) { ended = false; showScene(i, playing ? 0 : DUR[i]); label(); }
    play.addEventListener("click", () => {
      if (playing) { wanted = false; setPlaying(false); return; }
      wanted = true; setPlaying(true);
    });
    prev.addEventListener("click", () => go(cur - 1));
    next.addEventListener("click", () => go(cur + 1));
    showScene(0, still ? DUR[0] : 0); label();
    if (still) play.hidden = true;
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && wanted && !playing) setPlaying(true); else if (!seen && playing) setPlaying(false);
    }, { threshold: 0.3 }).observe($(".st-stage"));
    new ResizeObserver(() => { if (cur === 6) paint(); }).observe(story);
  }

  /* ---------- 2. 질문이 갈라지는 노선도 ---------- */
  const TYPES = [
    { name: "표로 계산하기", code: "profile_table", n: 7, color: "#2656c4" },
    { name: "없는 것 찾기", code: "absence", n: 3, color: "#b4530a" },
    { name: "근거 모아 비교하기", code: "evidence_scan", n: 5, color: "#0f7a55" },
    { name: "전체 주제 정리하기", code: "theme", n: 3, color: "#7a3fc0" },
    { name: "한 군데 찾기", code: "localized", n: 3, color: "#c2264e" },
  ];
  const ASKS = [
    { q: "공원은 모두 몇 곳이고, 스페인에는 몇 곳 있나?", t: 0, scope: "공원 60곳 전부", who: "Python이 셉니다", ans: "60곳, 스페인 6곳" },
    { q: "가장 넓은 공원은 어디인가?", t: 0, scope: "공원 60곳 전부", who: "Python이 넓이를 비교합니다", ans: "Vatnajökull, 13,600㎢" },
    { q: "세계유산, 빙하, 이동 약자 접근성, 불곰 가운데 책에 안 나오는 것은?", t: 1, scope: "보기 4개를 공원 60곳에서 전부", who: "Python이 한 번도 안 나온 보기를 고릅니다", ans: "이동 약자 접근성" },
    { q: "날짜와 함께 적힌 등반 ‘최초’ 기록 두 건은?", t: 2, scope: "공원 60곳 전부", who: "모은 기록 두 건을 짝지어 AI가 문장으로 씁니다", ans: "1798년 영국 첫 암벽 등반, 1864년 Barre des Écrins 첫 등정" },
    { q: "빙하 이야기는 책 전체에서 어떻게 쓰이나?", t: 3, scope: "공원 60곳 전부", who: "AI가 반복되는 내용을 정리합니다", ans: "계곡과 호수 같은 지형이 생긴 이유로 반복해서 나옵니다 (요약)" },
    { q: "Icehotel은 몇 년에 시작했나?", t: 4, scope: "질문과 단어가 많이 겹치는 청크만", who: "AI가 해당 문장을 찾습니다", ans: "1989년, 작은 이글루 갤러리로 시작" },
  ];
  const root = document.querySelector("#route"), svg = root.querySelector("svg"), asks = root.querySelector(".asks"), ticket = root.querySelector(".ticket");
  asks.innerHTML = ASKS.map((a) => `<button type="button" aria-pressed="false">${a.q}</button>`).join("");
  const buttons = [...asks.children];
  let now = 0, run = 0, paths = [], stops = [];

  function build() {
    const w = svg.clientWidth, tall = w < 700, h = tall ? 520 : 430;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.style.height = h + "px";
    const st = (x, y, a, b, side) => `<circle cx="${x}" cy="${y}" r="11" class="stop"/><text x="${side ? x + 26 : x}" y="${side ? y - 2 : y - 46}" class="t1" ${side ? "" : 'text-anchor="middle"'}>${a}</text><text x="${side ? x + 26 : x}" y="${side ? y + 18 : y - 25}" class="t2" ${side ? "" : 'text-anchor="middle"'}>${b}</text>`;
    let lines = "", ends = "", trunk;
    if (tall) {
      const x = 22, ys = [24, 88, 152];
      trunk = `M${x} ${ys[0]}V${ys[2]}`; stops = [ys[1] - ys[0], ys[2] - ys[0]];
      TYPES.forEach((t, i) => { const y = 226 + i * 64, d = `M${x} ${ys[0]}V${y - 22}Q${x} ${y} ${x + 22} ${y}H${x + 52}`; lines += `<path d="${d}" stroke="${t.color}" data-i="${i}"/>`; ends += end(t, i, x + 52, y); });
      ends = st(x, ys[0], "질문", "", 1) + st(x, ys[1], "AI가 유형 고르기", "다섯 유형 중 하나 선택", 1) + st(x, ys[2], "Python이 검사하기", "빠진 항목은 바로 수정", 1) + ends;
    } else {
      const y = h / 2, x0 = 30, x1 = w * 0.19, x2 = w * 0.4, xs = x2 + 66, xe = w - 290;
      trunk = `M${x0} ${y}H${x2}`; stops = [x1 - x0, x2 - x0];
      TYPES.forEach((t, i) => { const ye = 46 + i * (h - 92) / 4, m = (xs + xe - 40) / 2, d = `M${x0} ${y}H${xs}C${m} ${y} ${m} ${ye} ${xe - 40} ${ye}H${xe}`; lines += `<path d="${d}" stroke="${t.color}" data-i="${i}"/>`; ends += end(t, i, xe, ye); });
      ends = `<circle cx="${x0}" cy="${y}" r="11" class="stop"/><text x="${x0 - 11}" y="${y - 25}" class="t1">질문</text>` + st(x1, y, "AI가 유형 고르기", "다섯 유형 중 하나 선택") + st(x2, y, "Python이 검사하기", "빠진 항목은 바로 수정") + ends;
    }
    svg.innerHTML = `<g class="lines">${lines}</g><path class="trunk" d="${trunk}"/><path class="ride" d=""/>${ends}<circle class="ball" r="9"/>`;
    paths = [...svg.querySelectorAll(".lines path")];
    show(1);
  }
  const end = (t, i, x, y) => `<g class="end" data-i="${i}"><circle cx="${x}" cy="${y}" r="11" class="stop" style="stroke:${t.color}"/><text x="${x + 24}" y="${y - 2}" class="t1">${t.name}</text><text x="${x + 24}" y="${y + 18}" class="t2">${t.code}, ${t.n}문항</text></g>`;

  // p: 0이면 출발, 1이면 도착
  function show(p) {
    const a = ASKS[now], path = paths[a.t]; if (!path) return;
    const L = path.getTotalLength(), pt = path.getPointAtLength(L * p), ride = svg.querySelector(".ride"), ball = svg.querySelector(".ball");
    ride.setAttribute("d", path.getAttribute("d")); ride.style.stroke = TYPES[a.t].color; ride.style.strokeDasharray = `${L * p} ${L}`;
    ball.setAttribute("cx", pt.x); ball.setAttribute("cy", pt.y); ball.style.fill = TYPES[a.t].color;
    svg.querySelectorAll(".end").forEach((e, i) => e.classList.toggle("on", p === 1 && i === a.t));
  }
  function fill() {
    const a = ASKS[now], put = { type: TYPES[a.t].name, scope: a.scope, who: a.who, ans: a.ans };
    ticket.style.setProperty("--c", TYPES[a.t].color); ticket.classList.remove("wait");
    for (const k in put) ticket.querySelector(`[data-k="${k}"]`).textContent = put[k];
  }
  function ask(n, animate) {
    now = n; const id = ++run; buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === n));
    if (!animate || still) { show(1); fill(); return; }
    ticket.classList.add("wait");
    const L = paths[ASKS[n].t].getTotalLength(), marks = [0, stops[0] / L, stops[1] / L, 1], T = [500, 380, 500, 380, 900];   // 가기, 머물기, 가기, 머물기, 가기
    const t0 = performance.now(), io = (v) => v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
    const go = (t) => {
      if (id !== run) return; let e = Math.max(0, t - t0), i = 0; while (i < 5 && e > T[i]) { e -= T[i]; i++; }
      if (i === 5) { show(1); fill(); return; }
      const s = i >> 1; show(i % 2 ? marks[s + 1] : marks[s] + (marks[s + 1] - marks[s]) * io(e / T[i]) * 0.9999); requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => { first.disconnect(); ask(i, true); }));
  let width = 0;
  new ResizeObserver(() => { if (svg.clientWidth !== width) { width = svg.clientWidth; run++; build(); fill(); } }).observe(svg.parentNode);
  buttons[0].setAttribute("aria-pressed", true);
  const first = new IntersectionObserver(([e]) => { if (e.isIntersecting) { first.disconnect(); ask(0, true); } }, { threshold: 0.4 });
  first.observe(svg.parentNode);
})();
