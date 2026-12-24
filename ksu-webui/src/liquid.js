/* Liquid glass floating bar, ported from KernelSU FloatingBottomBar.kt. Visual only: taps still go through the existing buttons. */
(() => {
  const nav = document.querySelector(".m-glass-nav"), btns = [...nav.querySelectorAll(".m-nav-item")], N = btns.length;
  const mk = c => { const d = document.createElement("div"); d.className = c; return d; };
  const base = mk("lg-base"), items = mk("lg-row lg-items"), tint = mk("lg-row lg-tint"), pill = mk("lg-pill");
  items.append(...btns);
  tint.setAttribute("aria-hidden", "true");
  tint.inert = true;
  nav.append(base, items, tint, pill);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const active = () => Math.max(0, btns.findIndex(b => b.classList.contains("active")));
  const copy = () => { tint.innerHTML = items.innerHTML.replace(/ (id|onclick)="[^"]*"/g, ""); };

  const S = (v, k, z) => ({ v, t: v, d: 0, k, z });
  const val = S(active(), 1000, 1), sx = S(1, 250, .6), sy = S(1, 250, .7), pr = S(0, 1000, 1), vel = S(0, 300, .5), off = S(0, 300, 1);
  const all = [val, sx, sy, pr, vel, off];
  let raf = 0, last = 0, drag = false, lastX = 0, lens;
  const press = on => { sx.t = sy.t = on ? 78 / 56 : 1; pr.t = on ? 1 : 0; };

  function paint() {
    const W = nav.offsetWidth;
    if (!W) return;
    const w = (W - 8) / N, p = clamp(pr.v, 0, 1), v = vel.v / 10;
    const a = sx.v / (1 - clamp(v * .75, -.2, .2)), b = sy.v * (1 - clamp(v * .25, -.2, .2));
    const cx = 4 + (val.v + .5) * w, l = cx - w * a / 2, r = cx + w * a / 2, f = clamp(off.v / W, -1, 1);
    nav.style.transform = `translateX(${4 * Math.sign(f) * (1 - (1 - Math.abs(f)) ** 2)}px) scale(${1 + 16 / W * p})`;
    pill.style.width = w + "px";
    pill.style.transform = `translateX(${val.v * w}px) scale(${a},${b})`;
    tint.style.clipPath = `inset(${32 - 28 * b}px ${W - r}px ${32 - 28 * b}px ${l}px round 999px)`;
    items.style.maskImage = `linear-gradient(90deg,#000 ${l}px,#0000 ${l}px,#0000 ${r}px,#000 ${r}px)`;
    tint.style.setProperty("--s", 1 + .2 * p);
    nav.style.setProperty("--p", p);
    nav.style.setProperty("--hx", cx + "px");
    const blurOff = document.documentElement.classList.contains("m-no-blur");
    pill.style.backdropFilter = !blurOff && p > .01 ? "url(#lg-pill)" : "none";
    if (lens) lens.forEach((m, i) => m.setAttribute("scale", 28 * p * (1.15 - .15 * i)));
  }
  function frame(now) {
    const dt = Math.min(.032, (now - last) / 1000); last = now;
    for (let i = 0; i < 4; i++) {
      vel.t = val.d / (N - 1);
      all.forEach(s => { s.d += (-s.k * (s.v - s.t) - 2 * s.z * Math.sqrt(s.k) * s.d) * dt / 4; s.v += s.d * dt / 4; });
    }
    if (!drag && pr.t && Math.abs(val.v - val.t) < .05) press(false);
    paint();
    const busy = drag || all.some(s => Math.abs(s.v - s.t) > .001 || Math.abs(s.d) > .01);
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  /* Displacement map: Kyant lens SDF for a capsule */
  function map(w, h, height, depth, rad = h / 2) {
    if (!w || !h) return "";
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2, ax = Math.abs(px) - (w / 2 - rad), ay = Math.abs(py) - (h / 2 - rad);
      const qx = Math.max(ax, 0), qy = Math.max(ay, 0), i = (y * w + x) * 4;
      const sd = Math.min(Math.hypot(qx, qy) + Math.min(Math.max(ax, ay), 0) - rad, 0);
      let dx = 0, dy = 0;
      if (-sd < height) {
        const t = 1 + sd / height, m = 1 - Math.sqrt(1 - t * t), cl = Math.hypot(px, py) || 1, corner = qx || qy;
        const nx = Math.sign(px) * (corner ? qx : +(ax > ay)), ny = Math.sign(py) * (corner ? qy : +(ay >= ax)), l = Math.hypot(nx, ny) || 1;
        const gx = nx / l + depth * px / cl, gy = ny / l + depth * py / cl, n = Math.hypot(gx, gy) || 1;
        dx = -m * gx / n; dy = -m * gy / n;
      }
      img.data.set([128 + 127 * dx, 128 + 127 * dy, 128, 255], i);
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("style", "position:absolute;width:0;height:0");
  document.body.appendChild(svg);
  function build() {
    const W = nav.offsetWidth, w = Math.round((W - 8) / N);
    if (!W || !w) return;
    const open = (id, fw, fh) => `<filter id="${id}" x="0" y="0" width="${fw}" height="${fh}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`;
    const image = (href, fw, fh) => `<feImage href="${href}" x="0" y="0" width="${fw}" height="${fh}" preserveAspectRatio="none" result="m"/>`;
    const disp = (src, out) => `<feDisplacementMap in="${src}" in2="m" scale="0" xChannelSelector="R" yChannelSelector="G" result="${out}"/>`;
    const only = (src, row, out) => `<feColorMatrix in="${src}" values="${[0, 1, 2].map(r => [0, 1, 2].map(c => +(r === row && c === row)).join(" ") + " 0 0").join(" ")} 0 0 0 1 0" result="${out}"/>`;
    svg.innerHTML =
      open("lg-bar", W, 64) + 
      image(map(W, 64, 24, 0), W, 64) + `<feDisplacementMap in="SourceGraphic" in2="m" scale="48" xChannelSelector="R" yChannelSelector="G"/></filter>` +
      open("lg-pill", w, 56) + image(map(w, 56, 10, 1), w, 56) +
      [0, 1, 2].map(i => disp("SourceGraphic", "d" + i) + only("d" + i, i, "c" + i)).join("") +
      `<feBlend in="c0" in2="c1" mode="screen" result="rg"/><feBlend in="rg" in2="c2" mode="screen"/></filter>`;
    lens = [...svg.querySelectorAll("#lg-pill feDisplacementMap")];
    paint();
  }

  const indexAt = x => { const r = nav.getBoundingClientRect(); return clamp(Math.floor((x - r.left) / r.width * N), 0, N - 1); };
  nav.addEventListener("pointerdown", e => {
    drag = true; lastX = e.clientX; nav.setPointerCapture(e.pointerId);
    val.t = indexAt(e.clientX); press(true); kick();
  });
  nav.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - lastX, w = nav.getBoundingClientRect().width / N; lastX = e.clientX;
    val.t = clamp(val.t + dx / w, 0, N - 1); off.t += dx; off.v = off.t; kick();
  });
  const end = select => () => {
    if (!drag) return;
    drag = false; off.t = 0;
    if (select) { const i = Math.round(val.t); val.t = i; if (btns[i]) btns[i].click(); } else val.t = active();
    kick();
  };
  nav.addEventListener("pointerup", end(true));
  nav.addEventListener("pointercancel", end(false));

  new MutationObserver(() => {
    copy();
    if (!drag && val.t !== active()) { val.t = active(); press(true); }
    kick();
  }).observe(items, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  new ResizeObserver(build).observe(nav);
  copy();
  build();

  /* miuix-glass surfaces: blur + saturation + edge lens on popup and dialog */
  function glass(el, rad) {
    if (!el || document.documentElement.classList.contains("m-no-blur")) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const id = "lg-" + el.className.split(" ")[0];
    let s = document.getElementById(id + "-svg");
    if (!s) { s = svg.cloneNode(false); s.id = id + "-svg"; document.body.appendChild(s); }
    s.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${map(w, h, 20, 0, rad)}" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="40" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    el.style.backdropFilter = `blur(12px) saturate(var(--g-sat)) url(#${id})`;
  }
  [["ddBg", ".m-dd-menu", 24], ["modalBg", ".m-dialog", 32]].forEach(([host, sel, rad]) => {
    const h = document.getElementById(host);
    new MutationObserver(() => { if (h.classList.contains("open")) glass(h.querySelector(sel), rad); })
      .observe(h, { attributes: true, attributeFilter: ["class"] });
  });

  /* miuix PressFeedback: Tilt (8deg) on the status card, Sink (0.94) on app cards */
  let held;
  const release = () => { if (held) held.style.transform = ""; held = null; };
  addEventListener("pointerdown", e => {
    held = e.target.closest(".m-status-card, #pkgList .m-card");
    if (!held) return;
    const r = held.getBoundingClientRect(), tx = e.clientX < r.left + r.width / 2 ? -8 : 8, ty = e.clientY < r.top + r.height / 2 ? 8 : -8;
    held.style.transform = held.matches(".m-status-card") ? `perspective(900px) rotateX(${ty}deg) rotateY(${tx}deg)` : "scale(.94)";
  });
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);

  /* collapsing large title. Set on the header itself: a root-level variable restyles every cached card on scroll */
  const head = document.querySelector(".m-large-header");
  addEventListener("scroll", () => head.style.setProperty("--c", Math.min(1, scrollY / 44)), { passive: true });
})();