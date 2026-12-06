/* About-developer page behaviour. No dependencies. Needs a <div class="about-dev"> root (see index.html).
   - binaryPortrait: the photo drawn in animated 0s and 1s with binary rain and a cursor spotlight (canvas, HiDPI, pauses off screen)
   - decode:         [data-dx] text decodes from 0/1 each time the section scrolls into view (or when you call AboutDev.replay())
   - motto:          the quote decodes, holds 3 s, then decodes again while it is on screen
   Everything respects prefers-reduced-motion. The canvas reads the photo's pixels, so serve the page over http(s), not file://. */
(() => {
  const root = document.querySelector(".about-dev");
  if (!root) return;
  const $ = s => root.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- binary portrait ---------- */
  function binaryPortrait(box, { src, cell = 8, contrast = 1.25, speed = 1, rain = true } = {}) {
    /* light = "emerald ink on paper", dark = "matrix emerald glow"; tiers are [rgb, from luminance]. bg must equal --ad-hero-bg. */
    const PAL = {
      light: { bg: "#F5F9F7", rain: "5,150,105", rainHead: "0,200,83", rainMax: 0.55, rainMin: 0.08, rainGlow: 0, gain: 1.35, glow: [0, 2, 4], tiers: [["0,184,90", 0], ["0,145,70", 0.45], ["4,90,50", 0.68]] },
      dark: { bg: "#05080D", rain: "57,255,136", rainHead: "236,255,244", rainMax: 0.75, rainMin: 0.04, rainGlow: 10, gain: 1.25, glow: [2, 6, 12], tiers: [["0,230,118", 0], ["57,255,136", 0.45], ["214,255,230", 0.68]] },
    };
    const isDark = () => (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
    const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
    const off = document.createElement("canvas"), octx = off.getContext("2d", { willReadFrequently: true });
    const img = new Image();
    const spot = { x: -1e4, y: -1e4, k: 0, target: 0 };
    let cells = [], drops = [], face = new Uint8Array(0), gcols = 0, grows = 0, W = 0, H = 0, raf = 0, last = 0, time = 0, onScreen = false, resizeT = 0;
    const bit = () => (Math.random() < 0.5 ? "0" : "1");

    function build() {
      const r = box.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      if (!W || !H || !img.naturalWidth) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.floor(W / cell), rows = Math.floor(H / cell);
      off.width = cols; off.height = rows;
      const c0 = W > 760 ? Math.floor(cols * 0.38) : 0, span = cols - c0;   // the face lives in the right 62%; rain may run further left
      const s = Math.min(span / img.naturalWidth, rows / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s, ox = c0 + (span - dw) * 0.75;
      octx.clearRect(0, 0, cols, rows);
      octx.drawImage(img, ox, (rows - dh) / 2, dw, dh);                       // object-fit: contain, so nothing is cropped; sits toward the right
      const d = octx.getImageData(0, 0, cols, rows).data;
      const px = ox * cell, py = (rows - dh) / 2 * cell, pw = dw * cell, ph = dh * cell, fade = Math.min(pw, ph) * 0.14;
      const edge = (x, y) => { const e = Math.max(0, Math.min(1, Math.min(x - px, px + pw - x, y - py, py + ph - y) / fade)); return e * e * (3 - 2 * e); };   // soft photo edges
      cells = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4, lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const l = Math.min(1, Math.max(0, (lum - 0.5) * contrast + 0.5 + 0.06));   // contrast curve around the midtones
        const cx = x * cell + cell / 2, cy = y * cell + cell / 2, e = edge(cx, cy);
        if (d[i + 3] >= 128 && e > 0.02) cells.push({ x: cx, y: cy, l, e, row: y, bit: bit() });   // inside the photo only
      }
      // the whole photo (plus a 2-cell margin) stays clear: rain only falls beside it and behind the cards
      gcols = cols; grows = rows; face = new Uint8Array(cols * rows);
      for (const c of cells) {
        const cx0 = (c.x / cell) | 0, cy0 = (c.y / cell) | 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const gx = cx0 + dx, gy = cy0 + dy;
          if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) face[gy * cols + gx] = 1;
        }
      }
      drops = [];
      for (let x = W > 760 ? W * 0.22 : cell; x < W; x += cell * 2.5) drops.push({ x, y: Math.random() * -H, v: 30 + Math.random() * 70, len: 6 + Math.floor(Math.random() * 12) });
    }

    function frame(t) {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0); last = t; time += dt * speed;
      const dark = isDark(), P = dark ? PAL.dark : PAL.light;
      ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
      ctx.font = `800 ${cell + 1.5}px "JetBrains Mono", ui-monospace, monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (rain) {                                                             // soft falling 0/1 that frames the face, never covers it
        ctx.shadowColor = `rgba(${P.rain},.9)`;
        for (const p of drops) {
          p.y += p.v * dt * speed;
          if (p.y - p.len * cell > H) { p.y = -Math.random() * H * 0.3; p.v = 30 + Math.random() * 70; }
          for (let k = 0; k < p.len; k++) {                                   // bright white-green head, fluorescent green tail
            ctx.fillStyle = `rgb(${k ? P.rain : P.rainHead})`; ctx.shadowBlur = k < 2 ? P.rainGlow : 0;
            ctx.globalAlpha = k ? P.rainMin + (P.rainMax - P.rainMin) * (1 - k / p.len) : Math.min(1, P.rainMax + 0.2);
            const ry = p.y - k * cell, gx = (p.x / cell) | 0, gy = (ry / cell) | 0;
            if (gy >= 0 && gy < grows && face[gy * gcols + gx]) continue;    // keep the face clear
            ctx.fillText((Math.floor(p.y / cell) + k) % 2 ? "1" : "0", p.x, ry);
          }
        }
        ctx.shadowBlur = 0;
      }
      spot.k += (spot.target - spot.k) * Math.min(1, dt * 8);
      const flips = cells.length * 0.03 * dt * speed;                         // ~3% of the face flips per second
      for (let n = Math.floor(flips + Math.random()); n > 0; n--) { const c = cells[(Math.random() * cells.length) | 0]; if (c) c.bit = c.bit === "0" ? "1" : "0"; }
      const R = 110;
      P.tiers.forEach(([rgb, from], ti) => {
        const to = P.tiers[ti + 1] ? P.tiers[ti + 1][1] : 2, top = ti === P.tiers.length - 1;
        ctx.fillStyle = `rgb(${rgb})`;
        ctx.shadowBlur = P.glow[ti]; ctx.shadowColor = top ? "rgba(57,255,136,.9)" : `rgba(${rgb},.85)`;   // fluorescent glow, strongest on highlights
        for (const c of cells) {
          const v = c.l;                                                       // brighter photo = stronger digit, in both themes
          if (v < 0.08 || v < from || v >= to) continue;
          let a = Math.pow(v, 0.75) * c.e * P.gain * (1 + 0.1 * Math.sin(c.row * 0.15 - time * 2));
          if (spot.k > 0.01) {
            const dist = Math.hypot(c.x - spot.x, c.y - spot.y);
            if (dist < R) { a *= 1 + 0.25 * spot.k * (1 - dist / R); if (Math.random() < 0.02 * spot.k) c.bit = c.bit === "0" ? "1" : "0"; }
          }
          ctx.globalAlpha = Math.min(1, a);
          ctx.fillText(c.bit, c.x, c.y);
        }
      });
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      raf = !calm.matches && onScreen && !document.hidden ? requestAnimationFrame(frame) : 0;
    }
    const play = () => { if (!raf && cells.length) { last = 0; raf = requestAnimationFrame(frame); } };
    const pause = () => { cancelAnimationFrame(raf); raf = 0; };
    const redraw = () => { build(); if (!cells.length) return; if (calm.matches) frame(performance.now()); else if (onScreen) play(); };

    const ro = new ResizeObserver(() => { clearTimeout(resizeT); resizeT = setTimeout(() => { pause(); redraw(); }, 150); });
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? redraw() : pause(); });
    const vis = () => (document.hidden ? pause() : onScreen && play());
    const at = e => { const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; spot.x = p.clientX - r.left; spot.y = p.clientY - r.top; spot.target = 1; };
    const leave = () => { spot.target = 0; };
    cv.addEventListener("pointermove", at); cv.addEventListener("pointerleave", leave);
    cv.addEventListener("touchmove", at, { passive: true }); cv.addEventListener("touchend", leave);
    document.addEventListener("visibilitychange", vis);
    const mo = new MutationObserver(() => { if (calm.matches && cells.length) frame(performance.now()); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    img.onload = () => { ro.observe(box); io.observe(box); };
    img.onerror = () => { box.hidden = true; };                               // no photo: just the cards
    img.src = src;
    return () => { pause(); ro.disconnect(); io.disconnect(); mo.disconnect(); document.removeEventListener("visibilitychange", vis);
      cv.removeEventListener("pointermove", at); cv.removeEventListener("pointerleave", leave); cv.removeEventListener("touchmove", at); cv.removeEventListener("touchend", leave); };
  }
  const art = $("#devPortrait");
  if (art) binaryPortrait(art, { src: root.dataset.portrait || "assets/developer.jpg", cell: 6, contrast: 1.7 });   // smaller cells = sharper face

  /* ---------- [data-dx] text decodes from 0/1 ---------- */
  const dxEls = [...root.querySelectorAll("[data-dx]")];
  dxEls.forEach(el => {
    el._t = el.textContent.trim();
    el.classList.add("dx");
    el.innerHTML = `<span class="dx-real"></span><span class="dx-ov" aria-hidden="true" hidden><span></span><span class="dx-bin"></span></span>`;
    el.firstChild.textContent = el._t;   // the real text stays in flow (screen readers, layout); the overlay only paints on top
  });
  function replay() {
    dxEls.forEach(el => {
      clearInterval(el._i);
      const ov = el.children[1], [done, bin] = ov.children, T = el._t, step = Math.ceil(T.length / 40);   // long text finishes in ~1.4 s
      el.classList.remove("dx-run"); ov.hidden = true;
      if (calm.matches) return;
      let i = 0;
      const paint = () => { done.textContent = T.slice(0, i); bin.textContent = T.slice(i).replace(/\S/g, () => (Math.random() < .5 ? "0" : "1")); };
      el.classList.add("dx-run"); ov.hidden = false; paint();
      el._i = setInterval(() => {
        i += step;
        if (i < T.length) return paint();
        clearInterval(el._i); el.classList.remove("dx-run"); ov.hidden = true;
      }, 36);
    });
  }
  addEventListener("pagehide", () => dxEls.forEach(el => clearInterval(el._i)));
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); replay(); } }, { threshold: .3 }).observe(root);
  window.AboutDev = { replay };   // SPA: call AboutDev.replay() when your About route/tab opens

  /* ---------- motto: decode, hold 3 s, decode again, while on screen ---------- */
  const quote = $("#quote");
  if (quote) {
    const TEXT = "“I shall either find a way or make one.”";   // keep in sync with #qFinal
    const dec = $("#qDec"), done = $("#qDone"), bin = $("#qBin");
    let timer = null, wait = null;
    const stop = () => { clearInterval(timer); clearTimeout(wait); timer = wait = null; };
    const showText = () => { dec.hidden = true; quote.classList.add("q-done"); };
    const bit = () => (Math.random() < .5 ? "0" : "1");
    function play() {
      stop();
      if (calm.matches) return showText();
      quote.classList.remove("q-done"); dec.hidden = false;
      let i = 0;
      const paint = () => { done.textContent = TEXT.slice(0, i); bin.textContent = TEXT.slice(i).replace(/\S/g, bit); };
      paint();
      timer = setInterval(() => {                       // one character per 36 ms, digits flicker meanwhile
        if (++i <= TEXT.length) return paint();
        stop(); showText(); wait = setTimeout(play, 3000);   // decoded: hold 3 s, then decode again, forever
      }, 36);
    }
    quote.classList.add("q-armed");
    addEventListener("pagehide", stop);
    // loop only while the card is on screen; off screen it rests on the decoded text
    new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? (timer || wait || play()) : (stop(), showText())), { threshold: .4 }).observe(quote);
  }
})();
