// THE 3D WALK. Scroll position (0 to 1) decides where the camera stands.
// Everything in the scene is made from simple shapes in code: no downloaded models.
(async () => {
  const walk = document.getElementById("home"), stage = walk.querySelector(".stage");
  const canvas = document.getElementById("scene"), header = document.querySelector("header");
  const stops = [...walk.querySelectorAll(".stop")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js");

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = v => v * v * (3 - 2 * v);
  const between = (v, a, b) => ease(clamp((v - a) / (b - a)));

  function progress() {
    const distance = walk.offsetHeight - stage.offsetHeight;
    return distance > 10 ? clamp(-walk.getBoundingClientRect().top / distance) : 0;
  }
  function showStops(p) {
    stops.forEach(s => s.classList.toggle("on", p >= +s.dataset.from && p <= +s.dataset.to));
    header.classList.toggle("solid", scrollY > innerHeight * .25);
  }
  addEventListener("scroll", () => showStops(progress()), { passive: true });
  showStops(progress());

  // The page already works here. Load 3D only when it can help.
  let T;
  try {
    if (!canvas.getContext("webgl2")) return fallback();
    T = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");
    await document.fonts.load('800 40px Baloo');
  } catch { return fallback(); }
  function fallback() { walk.style.height = "100svh"; } // No 3D: keep the still picture and drop the long scroll.

  const C = { cream: 0xfff1dc, wall: 0xffe3bd, plum: 0x5a1a4c, dark: 0x431238, rose: 0xc4264a, gold: 0xffa81f, orange: 0xf2701d, leaf: 0x3f8a55, leaf2: 0x5ea463, glass: 0xa7dde3, ground: 0xe08f1f, wood: 0x9b5b3a, white: 0xffffff };
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: /shot/.test(location.hash) });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, .1, 120);

  // Materials and shape helpers
  const mats = {};
  const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: .85, ...o });
  function add(geo, color, x, y, z, parent = scene, o) {
    const m = new T.Mesh(geo, mat(color, o));
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    parent.add(m); return m;
  }
  const box = (w, h, d, c, x, y, z, parent, o) => add(new T.BoxGeometry(w, h, d), c, x, y, z, parent, o);
  const tube = (r1, r2, h, c, x, y, z, parent, o) => add(new T.CylinderGeometry(r1, r2, h, 28), c, x, y, z, parent, o);
  const ball = (r, c, x, y, z, parent) => add(new T.IcosahedronGeometry(r, 3), c, x, y, z, parent);
  function sign(text, w, h, bg, fg, x, y, z, size = .62) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1024 * h / w;
    const g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.font = `800 ${c.height * size}px Baloo, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, 512, c.height * .56, 960);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
    m.position.set(x, y, z); scene.add(m); return m;
  }

  // Light: one low sun from the left, a warm sky, and two lamps indoors
  scene.add(new T.HemisphereLight(0xfff3dc, 0xe7a34a, 1.75));
  const sun = new T.DirectionalLight(0xfff0d0, 2.6);
  sun.position.set(-9, 13, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -12, far: 50 });
  scene.add(sun);
  for (const [x, z] of [[0, -4], [0, -11.5]]) { const l = new T.PointLight(0xffd9a0, 9, 12, 1.6); l.position.set(x, 2.9, z); scene.add(l); }

  // Street
  const ground = add(new T.CircleGeometry(90, 48), C.ground, 0, -.02, 0); ground.rotation.x = -Math.PI / 2;
  box(11.4, .14, 2.4, 0xf4c98a, 0, .05, .9);
  box(3.6, .12, 1.6, C.cream, 0, .16, .9);

  // Front wall, built around a door opening
  box(4, 4.6, .3, C.cream, -3.4, 2.3, 0); box(4, 4.6, .3, C.cream, 3.4, 2.3, 0); box(2.8, 1.8, .3, C.cream, 0, 3.7, 0);
  box(11.4, .34, .9, C.plum, 0, 4.75, .1);
  sign("Demo Care Clinic", 6.4, .9, "#5a1a4c", "#fff6e6", 0, 4.05, .19, .72);
  for (const s of [-1, 1]) {
    const x = 3.35 * s;
    box(2.5, 1.7, .1, C.plum, x, 1.75, .16); box(2.26, 1.46, .12, C.glass, x, 1.75, .18, scene, { roughness: .15, metalness: .1 });
    box(.08, 1.46, .16, C.plum, x, 1.75, .19); box(2.9, .12, .5, C.plum, x, .86, .3);
    for (let i = 0; i < 5; i++) { ball(.2, i % 2 ? C.leaf : C.leaf2, x - .9 + i * .45, 1.06, .36); ball(.1, i % 2 ? C.gold : C.orange, x - .85 + i * .43, 1.26, .46); }
    box(2.26, 1.46, .1, 0xcfeef0, x, 1.75, -.14);
  }
  // Striped awning
  const awning = new T.Group(); awning.position.set(0, 3.42, .15); awning.rotation.x = .42; scene.add(awning);
  for (let i = 0; i < 18; i++) {
    const c = i % 2 ? C.cream : C.rose, x = -5.1 + i * .6;
    box(.6, .06, 1.5, c, x, 0, .75, awning);
    const lip = tube(.3, .3, .05, c, x, -.05, 1.5, awning); lip.rotation.x = Math.PI / 2 - .42;
  }
  // Marigold garland over the door
  const garland = new T.Group(); garland.position.set(0, 2.72, .32); scene.add(garland);
  const flower = new T.IcosahedronGeometry(.085, 1);
  const flowers = new T.InstancedMesh(flower, new T.MeshStandardMaterial({ roughness: 1 }), 150);
  const at = new T.Matrix4(), tint = new T.Color(); let n = 0;
  const bloom = (x, y) => { at.makeTranslation(x, y, (n % 3) * .02); flowers.setMatrixAt(n, at); flowers.setColorAt(n++, tint.set(n % 7 < 4 ? C.orange : 0xffc62e)); };
  for (let loop = 0; loop < 4; loop++) for (let i = 0; i < 12; i++) { const u = i / 12; bloom(-1.4 + (loop + u) * .7, -Math.sin(u * Math.PI) * .3); }
  for (const x of [-1.42, 1.42]) for (let i = 0; i < 15; i++) bloom(x, -i * .13);
  flowers.count = n; flowers.castShadow = true; garland.add(flowers);
  // Sliding glass doors
  const doors = [-1, 1].map(s => {
    const g = new T.Group(); g.userData = { side: s }; scene.add(g);
    for (const y of [.12, 2.62]) box(1.36, .16, .08, C.plum, 0, y + .1, 0, g);
    for (const x of [-.64, .64]) box(.09, 2.66, .08, C.plum, x, 1.45, 0, g);
    const pane = box(1.2, 2.4, .03, C.glass, 0, 1.45, 0, g, { transparent: true, opacity: .42, roughness: .05 }); pane.castShadow = false;
    box(.05, .7, .1, C.gold, -s * .5, 1.4, .06, g);
    return g;
  });
  // Trees, bench and pots outside
  function tree(x, z, s) {
    const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    tube(.13, .2, 2.4, C.wood, 0, 1.2, 0, g);
    [[0, 3.3, 0, 1.15], [-.85, 2.8, .2, .8], [.85, 2.9, .1, .85], [.2, 2.7, .7, .75], [-.2, 4, -.1, .75]].forEach(([a, b, c, r], i) => ball(r, i % 2 ? C.leaf : C.leaf2, a, b, c, g));
  }
  tree(-7.2, -.6, 1.1); tree(7.4, .4, .95); tree(9.8, -4, 1.4); tree(-10.6, -4.6, 1.35);
  for (const x of [-1.95, 1.95]) { tube(.32, .24, .6, C.rose, x, .45, .95); ball(.42, C.leaf, x, 1.05, .95); ball(.28, C.leaf2, x + .14, 1.35, 1); }
  box(1.8, .1, .5, C.wood, 4.6, .6, 1.7); for (const x of [3.9, 5.3]) box(.1, .5, .4, C.dark, x, .32, 1.7);

  // Rooms: reception (z 0 to -8) and consulting room (z -8 to -15)
  box(10.8, .1, 15, 0xf7d9a8, 0, .06, -7.6); box(10.8, .2, 15, C.cream, 0, 3.55, -7.6);
  for (const x of [-5.4, 5.4]) box(.2, 4.6, 15, C.wall, x, 2.3, -7.6);
  box(10.8, 4.6, .2, C.gold, 0, 2.3, -15.1);
  box(4, 3.4, .2, C.rose, -3.4, 1.8, -8); box(4, 3.4, .2, C.rose, 3.4, 1.8, -8); box(2.8, .8, .2, C.rose, 0, 3.1, -8);
  for (const x of [-1.42, 1.42]) box(.14, 2.7, .3, C.plum, x, 1.4, -8);
  box(2.98, .14, .3, C.plum, 0, 2.76, -8);
  sign("Doctor", 1.7, .42, "#431238", "#ffbe3d", 0, 3.12, -7.88, .78);
  // Reception desk, bell and lamp
  box(3.4, 1.1, .9, C.plum, -3, .65, -5.6); box(3.7, .1, 1.1, C.cream, -3, 1.24, -5.6);
  for (let i = 0; i < 9; i++) box(.16, .9, .06, i % 2 ? C.gold : C.orange, -4.4 + i * .35, .65, -5.13);
  tube(.13, .15, .05, C.dark, -1.75, 1.32, -5.35); add(new T.SphereGeometry(.12, 24, 12, 0, 7, 0, 1.57), C.gold, -1.75, 1.34, -5.35, scene, { metalness: .7, roughness: .25 });
  box(.75, .5, .05, C.dark, -3.3, 1.66, -5.6); box(.1, .2, .1, C.dark, -3.3, 1.36, -5.65);
  tube(.13, .1, .3, C.rose, -4.35, 1.44, -5.5); ball(.24, C.leaf, -4.35, 1.75, -5.5);
  sign("Hello", 2.5, .95, "#c4264a", "#fff6e6", -3.35, 2.45, -7.87, .95);
  // Waiting chairs, plant and clock
  for (let i = 0; i < 3; i++) {
    const z = -3.4 - i * 1.15, c = [C.gold, C.rose, C.plum][i];
    box(.85, .16, .85, c, 4.4, .62, z); box(.14, .85, .85, c, 4.86, 1.05, z);
    for (const a of [-.32, .32]) for (const b of [-.32, .32]) tube(.03, .03, .5, C.dark, 4.4 + a, .32, z + b);
  }
  tube(.34, .26, .6, C.gold, 4.2, .4, -7.1); for (let i = 0; i < 7; i++) { const l = ball(.34, i % 2 ? C.leaf : C.leaf2, 4.2 + Math.cos(i * 2.2) * .28, 1 + i * .14, -7.1 + Math.sin(i * 2.2) * .24); l.scale.set(.6, 1.3, .6); }
  for (const [x, z] of [[-3, -4.8], [0, -4], [0, -11.5]]) { tube(.015, .015, .7, C.dark, x, 3.1, z); const shade = tube(.12, .36, .3, C.orange, x, 2.7, z, scene, { emissive: 0xff8a1f, emissiveIntensity: .45 }); shade.castShadow = false; }
  // Consulting room: desk, two chairs, bed, window and eye chart
  box(2.6, .1, 1.1, C.wood, .7, .98, -12.5); for (const x of [-.45, 1.85]) box(.1, .9, .95, C.dark, x, .53, -12.5);
  function chair(x, z, c, turn) { const g = new T.Group(); g.position.set(x, .1, z); g.rotation.y = turn; scene.add(g); box(.75, .14, .7, c, 0, .55, 0, g); box(.75, .95, .13, c, 0, 1.05, -.32, g); tube(.05, .05, .5, C.dark, 0, .28, 0, g); tube(.32, .34, .06, C.dark, 0, .04, 0, g); }
  chair(.7, -13.6, C.plum, 0); chair(-1.3, -11.3, C.rose, Math.PI - .5);
  box(.5, .03, .65, C.white, .5, 1.05, -12.35); box(.42, .02, .55, C.cream, .53, 1.075, -12.33);
  const loop = add(new T.TorusGeometry(.2, .025, 10, 40), C.dark, 1.3, 1.06, -12.3); loop.rotation.x = Math.PI / 2; tube(.06, .06, .04, C.gold, 1.52, 1.07, -12.2, scene, { metalness: .7, roughness: .25 });
  box(1.3, .55, 2.7, C.cream, -4, .5, -12.4); box(1.3, .16, 2.7, C.glass, -4, .86, -12.4); box(1.1, .14, .5, C.white, -4, 1, -13.4);
  box(3.4, 1.9, .1, C.cream, .7, 2.1, -15); box(3.1, 1.6, .12, 0xfff3c9, .7, 2.1, -14.98, scene, { emissive: 0xffe9a8, emissiveIntensity: .7 });
  box(.09, 1.6, .16, C.cream, .7, 2.1, -14.95);
  box(1, 1.5, .06, C.white, -2.6, 2, -14.96); [["E", .42, 2.42], ["F P", .3, 2.05], ["T O Z", .22, 1.75], ["L P E D", .15, 1.5]].forEach(([t, h, y]) => sign(t, .84, h, "#ffffff", "#431238", -2.6, y, -14.92, .85));
  tube(.34, .26, .6, C.rose, 3.9, .4, -14); ball(.55, C.leaf, 3.9, 1.2, -14); ball(.4, C.leaf2, 4.2, 1.6, -13.8);

  // CAMERA PATH: [scroll, x, y, z, look x, look y, look z]. Two equal rows in a row make a pause.
  const wide = [[0, 0, 1.9, 17.5, 0, 3.05, 0], [.05, 0, 1.9, 17.2, 0, 3.05, 0], [.22, 0, 1.75, 8.6, 0, 2.15, 0], [.33, 0, 1.7, 6.6, 0, 1.9, -2], [.5, .5, 1.75, .3, -1.7, 1.55, -7], [.63, .4, 1.75, -.4, -1.5, 1.55, -7], [.75, 0, 1.7, -6, 0, 1.6, -12], [.88, .1, 1.6, -9.6, -.1, 1.35, -14], [1, .1, 1.55, -9.9, -.1, 1.35, -14]];
  const tall = [[0, 0, 2, 24, 0, 2.2, 0], [.05, 0, 2, 23.6, 0, 2.2, 0], [.22, 0, 1.8, 11.5, 0, 1.5, 0], [.33, 0, 1.7, 8.6, 0, 1.3, -2], [.42, .7, 1.75, 1.2, -1.2, 1.2, -7], [.52, 2.2, 1.8, -.9, -3.1, .9, -7], [.63, 2.2, 1.8, -1.1, -3, .9, -7], [.75, 0, 1.7, -5, 0, 1.2, -12], [.88, .9, 1.7, -8.6, .75, .8, -14], [1, .9, 1.7, -8.8, .75, .8, -14]];
  let path = wide, visible = true, current = progress(), last = 0, pointerX = 0, swayX = 0;

  function place(p) {
    let i = path.findIndex(k => k[0] >= p); if (i < 1) i = 1;
    const a = path[i - 1], b = path[i], u = ease(clamp((p - a[0]) / (b[0] - a[0])));
    const k = a.map((v, j) => v + (b[j] - v) * u);
    camera.position.set(k[1] + swayX * .35, k[2], k[3]); camera.lookAt(k[4], k[5], k[6]);
    const open = between(p, .24, .36);
    doors.forEach(d => d.position.set(d.userData.side * (.68 + open * 1.36), 0, -.2));
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    path = w / h < .8 ? tall : wide;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.5 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
  }
  function draw() { place(calm.matches ? 0 : current); renderer.render(scene, camera); }
  function frame(time) {
    if (!visible || calm.matches) { last = 0; return; }
    const dt = Math.min(60, time - (last || time - 16)); last = time;
    current += (progress() - current) * (1 - Math.exp(-dt / 110));
    swayX += (pointerX - swayX) * (1 - Math.exp(-dt / 250));
    garland.rotation.x = Math.sin(time / 1300) * .05;
    draw(); requestAnimationFrame(frame);
  }
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") pointerX = e.clientX / innerWidth * 2 - 1; }, { passive: true });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(frame); }).observe(stage);
  canvas.addEventListener("webglcontextlost", () => { walk.classList.remove("ready"); fallback(); });
  resize(); walk.classList.add("ready"); requestAnimationFrame(frame);
})();
