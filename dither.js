// Animated background of the light areas: squares placed by an 8x8 Bayer matrix over slow noise.
// A click or tap sends a ring of squares outwards. Technique: Codrops "Bayer Dithering" tutorial.
(() => {
  const SQUARE = 4;                    // size of one square, in CSS pixels
  const COLOR = [0xe5, 0xe5, 0xe5];    // the squares; the page background is behind them
  const CLICKS = 8;

  const canvas = document.getElementById("dither");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;                     // no WebGL: the plain background stays

  const vert = "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }";
  const frag = `
    precision highp float;
    uniform vec2 size; uniform float time; uniform vec3 color; uniform vec3 clicks[${CLICKS}];
    float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
    float bayer4(vec2 a) { return bayer2(.5 * a) * .25 + bayer2(a); }
    float bayer8(vec2 a) { return bayer4(.5 * a) * .25 + bayer2(a); }
    float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float noise(vec3 p) {
      vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
      vec2 o = vec2(0., 1.);
      return mix(
        mix(mix(hash(i), hash(i + o.yxx), f.x), mix(hash(i + o.xyx), hash(i + o.yyx), f.x), f.y),
        mix(mix(hash(i + o.xxy), hash(i + o.yxy), f.x), mix(hash(i + o.xyy), hash(i + o.yyy), f.x), f.y), f.z) * 2. - 1.;
    }
    float fbm(vec2 uv, float t) {
      vec3 p = vec3(uv * 4., t); float f = 1., s = 1.;
      for (int i = 0; i < 5; i++) { s += noise(p * f); f *= 1.25; }
      return s * .5 + .5;
    }
    void main() {
      vec2 cell = (floor(gl_FragCoord.xy / 8.) * 8. - size * .5) / size.y;
      float feed = fbm(cell, time * .05) * .5 - .65;
      for (int i = 0; i < ${CLICKS}; i++) {
        float t = time - clicks[i].z;
        if (clicks[i].z < 0. || t < 0.) continue;
        float r = distance(cell, (clicks[i].xy - size * .5) / size.y);
        float ring = exp(-pow((r - .3 * t) / .1, 2.));
        feed = max(feed, ring * exp(-t) * exp(-10. * r * .3));
      }
      float on = step(.5, feed + bayer8(gl_FragCoord.xy) - .5);
      gl_FragColor = vec4(color * on, on);
    }`;

  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(prog, name);
  const uSize = u("size"), uTime = u("time"), uClicks = u("clicks");
  gl.uniform3fv(u("color"), COLOR.map(c => c / 255));

  const clicks = new Float32Array(CLICKS * 3).fill(-1);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let next = 0, time = 20, last = 0, frame = 0;

  function draw() {
    gl.uniform1f(uTime, time); gl.uniform3fv(uClicks, clicks);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // one canvas pixel per square; CSS scales it up with hard edges
  function resize() {
    const w = Math.ceil(document.documentElement.clientWidth / SQUARE), h = Math.ceil(canvas.parentElement.clientHeight / SQUARE);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w; canvas.height = h;
    canvas.style.width = w * SQUARE + "px"; canvas.style.height = h * SQUARE + "px";
    gl.viewport(0, 0, w, h); gl.uniform2f(uSize, w, h);
    draw();
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 32) return;       // about 30 frames per second is enough
    time += Math.min(now - last, 100) / 1000; last = now;
    draw();
  }
  // run only while a light area is on screen
  const seen = new Set();
  function update() {
    const run = seen.size > 0 && !still.matches;
    if (run && !frame) frame = requestAnimationFrame(tick);
    if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  const watch = new IntersectionObserver(list => {
    list.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    update();
  });
  document.querySelectorAll(".top, .hero, footer").forEach(el => watch.observe(el));
  still.addEventListener("change", update);
  addEventListener("resize", resize);
  addEventListener("pointerdown", e => {
    if (!e.target.closest(".hero, .top, footer") || e.target.closest("a, button")) return;
    clicks.set([e.clientX / SQUARE, canvas.height - e.clientY / SQUARE, time], next * 3);
    next = (next + 1) % CLICKS;
  });
  resize();
})();
