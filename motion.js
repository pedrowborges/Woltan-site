// Entrance fades, reveal of the colored squares and mouse parallax on the studio symbol.
(() => {
  // fade: each item appears when it enters the screen
  const show = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); show.unobserve(e.target); }
  }), { threshold: .1 });
  document.querySelectorAll("[data-fade]").forEach(el => show.observe(el));

  // colored squares of the symbol; the yellow one is in the middle
  const mark = document.querySelector(".mark");
  const spot = p => { const m = p.transform.baseVal.consolidate().matrix; return [m.e, m.f]; };
  const paths = [...mark.querySelectorAll('g > path[fill^="#"]')].filter(p => !p.closest("mask"));
  const [cx, cy] = spot(paths.find(p => p.getAttribute("fill") === "#FFD24D"));
  // reveal: yellow first, then the four around it, then the four tips; each group in a new random order
  const ring = p => Math.round(Math.abs(spot(p)[0] - cx) / 41);
  const queue = paths.map(p => ({ p, key: ring(p) + Math.random() })).sort((a, b) => a.key - b.key).map(q => q.p);
  queue.forEach((p, i) => {
    const [x, y] = spot(p), dx = Math.round((x - cx) / 41), dy = Math.round((y - cy) / 41), g = p.parentNode;
    g.classList.add("square");
    g.style.setProperty("--dx", -Math.sign(dx) * 41 + "px");
    g.style.setProperty("--dy", -Math.sign(dy) * 41 + "px");
    g.style.setProperty("--order", i);
  });

  // parallax: only with a real mouse and when motion is welcome
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let x = 0, y = 0, tx = 0, ty = 0, frame = 0;
  function tick() {
    x += (tx - x) * .09; y += (ty - y) * .09;
    const done = Math.abs(tx - x) + Math.abs(ty - y) < .002;
    if (done) { x = tx; y = ty; }
    mark.style.setProperty("--mx", x.toFixed(4)); mark.style.setProperty("--my", y.toFixed(4));
    frame = done ? 0 : requestAnimationFrame(tick);
  }
  function aim(nx, ny) { tx = nx; ty = ny; if (!frame) frame = requestAnimationFrame(tick); }
  addEventListener("pointermove", e => {
    if (still.matches || scrollY > innerHeight) return;
    aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  });
  document.documentElement.addEventListener("pointerleave", () => aim(0, 0));
})();
