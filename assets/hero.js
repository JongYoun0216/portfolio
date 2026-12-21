// 메인 첫 화면. 이름의 글자 윤곽선이 5.5초 동안 그려지고, 다 그려지면 곧바로 처음부터 다시 그린다.
// 글자를 "막 다 그린" 순간의 선 길이를 알아야 해서, 글자를 작은 캔버스에 그려 보며 그 길이를 찾는다.
(() => {
  const svg = document.querySelector("#draw");
  if (!svg) return;
  const text = svg.querySelector("text");
  const DURATION = 5500;

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { svg.dataset.ready = ""; return; }

  // dash 길이만큼만 선을 그렸을 때 칠해지는 픽셀 수를 센다.
  async function ink(dash) {
    const copy = svg.cloneNode(true), t = copy.querySelector("text"), box = svg.viewBox.baseVal;
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", box.width); copy.setAttribute("height", box.height);
    copy.style.visibility = "visible";
    t.setAttribute("stroke", "#fff");
    t.style.strokeDasharray = dash ? `${dash} 100000` : "none"; t.style.strokeDashoffset = "0";
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const img = new Image();
      await new Promise((done, fail) => { img.onload = done; img.onerror = fail; img.src = url; });
      const c = document.createElement("canvas");
      c.width = Math.round(box.width * 0.45); c.height = Math.round(box.height * 0.45);
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, c.width, c.height);
      const data = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 12) n++;
      return n;
    } finally { URL.revokeObjectURL(url); }
  }
  // 다 그린 글자와 같은 모습이 되는 가장 짧은 선 길이
  async function measure() {
    const full = await ink(0);
    if (!full) throw new Error("글자가 그려지지 않음");
    const done = async (dash) => (await ink(dash)) >= full * 0.994;
    let hi = 64;
    while (hi < 24000 && !(await done(hi))) hi *= 2;
    let lo = 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (await done(mid)) hi = mid; else lo = mid + 1; }
    return Math.max(1, lo);
  }

  (async () => {
    let dash;
    try { await document.fonts.ready; dash = await measure(); }
    catch { dash = Math.ceil((text.getComputedTextLength() || 700) * 1.15); }
    text.style.strokeDasharray = `${dash} ${dash}`;
    text.style.strokeDashoffset = dash;
    svg.dataset.ready = "";

    // 화면에 보일 때만 그린다. 진행 정도는 시계로 정해서 화면 갱신이 드물어도 속도가 같다.
    const t0 = performance.now();
    let raf = 0, seen = false;
    const tick = () => {
      raf = 0;
      text.style.strokeDashoffset = (dash * (1 - ((performance.now() - t0) % DURATION) / DURATION)).toFixed(1);
      if (seen) raf = requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(tick); }).observe(svg);
  })();
})();
