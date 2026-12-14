/* Room planner in 3D.
   Every piece is a 3D model drawn with the same camera as the room photo: eye at table height (29 in),
   eye line at 46.5% of the photo, so a piece set further back gets smaller and every piece is seen
   from the same point. Drag a piece across the floor, turn it to any angle, and the light from the
   window on the left casts its shadow on the floor and the wall. The table in the sample photo is
   rebuilt as an invisible shape, so a piece behind it is hidden by it. Units are inches. */
document.addEventListener("stille:ready", function () {
  "use strict";
  var root = document.querySelector("[data-planner]"); if (!root) return;
  var byId = window.stilleById, money = window.stilleMoney, store = window.stilleStore, icon = window.stilleIcon, photo = window.stillePhoto, esc = window.stilleEsc;

  var WALL = { "cylinder-sconce": 1, "fold-shelf": 1, "hook-rail": 1, "hangi-tutti": 1 };
  var SMALL = { "glass-candle": 1, "block-lamp": 1, "paper-lamp": 1 };   // can stand on the table
  var MODELS = ["side-table", "glass-candle", "hangi-tutti", "birch-table", "walnut-bench", "maple-table", "sideboard-olive", "drawer-pedestal", "totem-lamp",
    "credenza-beige", "pedestal-oak", "plywood-stool", "block-lamp", "paper-lamp", "fold-shelf", "hook-rail", "cylinder-sconce"];
  var placeable = Object.keys(byId).filter(function (k) { return byId[k].w && MODELS.indexOf(k) > -1; });

  // camera matched to the sample photo (1280 x 1280)
  var CAM = { eye: 29, fov: 50, horizon: 0.465, img: 1280 };
  var f = CAM.img / 2 / Math.tan(CAM.fov / 2 * Math.PI / 180);         // focal length in photo pixels
  var PITCH = Math.atan((0.5 - CAM.horizon) * CAM.img / f);            // eye line above centre: camera looks a little down
  var depthAt = function (yFrac) { return f * CAM.eye / ((yFrac - CAM.horizon) * CAM.img); };
  var WALL_Z = -depthAt(0.586);                                        // where the back wall meets the floor
  var TABLE = { x0: -38, x1: 37, z0: -150, z1: -123, top: 29 };       // the table in the photo

  var state = store.get("planner-3d", null) || {
    items: [
      { id: "totem-lamp", x: -74, z: -218, r: 0.35 },
      { id: "side-table", x: -56, z: -146, r: -0.45 },
      { id: "cylinder-sconce", x: 8, z: 0, y: 64, r: 0 }
    ]
  };
  var bg = null; try { bg = sessionStorage.getItem("stille:room-photo"); } catch (e) {}
  var selected = null;

  root.innerHTML =
    '<div class="planner-wrap"><div class="planner" aria-label="Room planner canvas">' +
      '<div class="planner-bg">' + (bg ? '<img alt="Your room" src="' + bg + '">' : photo("planner-room", "Sample room")) + "</div>" +
      '<canvas class="planner-3d"></canvas>' +
      '<div class="planner-overlay"><div class="sel3d" hidden><i></i><i></i><i></i><i></i><span class="placed-tag"><span class="label-m" data-tag-name></span><span class="caption" data-tag-fit></span></span>' +
        '<button class="rot-handle" type="button" aria-label="Drag to turn the piece">' + icon("rotate", "sm") + "</button></div></div>" +
      '<p class="planner-loading caption muted">Loading the room…</p>' +
      '<label class="btn btn-accent planner-upload">' + icon("upload") + '<span class="label">Upload a photo of your room</span><span class="sr-only">Upload</span>' +
        '<input type="file" accept="image/*" class="sr-only"></label>' +
      '<div class="toolbar"><button class="icon-btn" type="button" data-act="rotate" aria-label="Turn selected piece" disabled>' + icon("rotate") + "</button>" +
        '<button class="icon-btn" type="button" data-act="swap" aria-label="Swap selected piece" disabled>' + icon("cube") + "</button>" +
        '<button class="icon-btn" type="button" data-act="delete" aria-label="Remove selected piece" disabled>' + icon("trash") + "</button>" +
        '<span class="divider"></span><span class="hint caption">DRAG TO MOVE  ·  TURN  ·  SWAP</span></div>' +
    "</div>" +
    '<div class="room-panel"><button class="room-head" type="button" aria-expanded="true" data-panel-toggle><span class="caption muted" data-count></span><span class="room-head-r"><span class="room-head-total label-m" data-total-mini></span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></span></button>' +
      '<div class="room-body"><div class="room-body-in"><div data-list></div>' +
      '<div class="room-add"><label class="sr-only" for="add-piece">Add a piece</label><select id="add-piece"><option value="">Add a piece…</option>' +
      placeable.map(function (k) { return '<option value="' + k + '">' + esc(byId[k].name) + " · " + money(byId[k].price) + "</option>"; }).join("") + "</select></div>" +
      '<div class="room-total title-s"><span>Total</span><span data-total></span></div>' +
      '<button class="btn btn-primary btn-block" type="button" data-add-all>Add all to bag</button></div></div></div></div>';

  /* fold the side panel down to its header, so the photo shows */
  root.addEventListener("click", function (e) {
    var pt = e.target.closest("[data-panel-toggle]"); if (!pt) return;
    var pn = pt.closest(".room-panel"), shut = !pn.classList.contains("is-collapsed");
    pn.classList.toggle("is-collapsed", shut); pt.setAttribute("aria-expanded", String(!shut));
  });

  var canvasBox = root.querySelector(".planner"), cv = root.querySelector(".planner-3d"), sel = root.querySelector(".sel3d");
  function save() { store.set("planner-3d", state); }

  function renderPanel() {
    root.querySelector("[data-count]").textContent = "IN THIS ROOM  (" + state.items.length + ")";
    root.querySelector("[data-list]").innerHTML = state.items.map(function (it, i) {
      var p = byId[it.id];
      return '<div class="room-item">' + photo(it.id, p.name) + '<div class="t"><p class="label-m">' + esc(p.name) + '</p><p class="body-s muted">' + esc(p.detail) +
        '</p></div><p class="label-m">' + money(p.price) + '</p><button class="remove" type="button" data-remove="' + i + '" aria-label="Remove ' + esc(p.name) + '">' + icon("close", "sm") + "</button></div>";
    }).join("") || '<p class="body-s muted">Add a piece to start.</p>';
    var tot = money(state.items.reduce(function (s, it) { return s + byId[it.id].price; }, 0));
    root.querySelector("[data-total]").textContent = tot; root.querySelector("[data-total-mini]").textContent = tot;
    root.querySelectorAll(".toolbar [data-act]").forEach(function (b) {
      // wall pieces hang flat, so they move but do not turn
      b.disabled = selected === null || (b.getAttribute("data-act") === "rotate" && !!WALL[(state.items[selected] || {}).id]);
    });
  }
  renderPanel();

  import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js").then(start).catch(function (err) {
    if (window.console) console.error(err);
    var l = root.querySelector(".planner-loading"); if (l) l.textContent = "The 3D room could not load. Check your connection and reload.";
  });

  function start(THREE) {
    var loading = root.querySelector(".planner-loading"); if (loading) loading.remove();
    var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(CAM.fov, 1, 1, 3000);
    camera.position.set(0, CAM.eye, 0); camera.rotation.x = -PITCH;

    // light: the room is bright and warm, the sun comes in through the window on the left
    scene.add(new THREE.HemisphereLight(0xfff6ea, 0x9c7650, 1.1));
    var sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    sun.position.set(-260, 230, -60); sun.target.position.set(0, 0, -170);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
    var sc = sun.shadow.camera; sc.left = -220; sc.right = 220; sc.top = 220; sc.bottom = -220; sc.near = 10; sc.far = 800;
    scene.add(sun, sun.target);
    var fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(120, 80, 60); scene.add(fill);

    // a soft studio environment for reflections on metal and lacquer
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene(); envScene.background = new THREE.Color(0xf3ede4);
    var lightPanel = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    lightPanel.position.set(-6, 3, -2); lightPanel.lookAt(0, 0, 0); envScene.add(lightPanel);
    var floorEnv = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0xc49a6c, side: THREE.DoubleSide }));
    floorEnv.rotation.x = -Math.PI / 2; floorEnv.position.y = -3; envScene.add(floorEnv);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;

    // floor and wall only catch shadows; the photo shows through
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.28 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    var wall = new THREE.Mesh(new THREE.PlaneGeometry(2000, 600), new THREE.ShadowMaterial({ opacity: 0.18 }));
    wall.position.set(0, 300, WALL_Z); wall.receiveShadow = true; scene.add(wall);

    // the photo's table, invisible: it hides what stands behind it and catches shadows
    var occluders = new THREE.Group(); scene.add(occluders);
    var occMat = new THREE.MeshBasicMaterial({ colorWrite: false });
    var tableShadow = new THREE.ShadowMaterial({ opacity: 0.22 });
    function occ(w, h, d, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), occMat); m.position.set(x, y, z); m.renderOrder = -1; occluders.add(m);
      var s = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tableShadow); s.position.copy(m.position); s.receiveShadow = true; occluders.add(s);
    }
    occ(TABLE.x1 - TABLE.x0, 1.2, TABLE.z1 - TABLE.z0, (TABLE.x0 + TABLE.x1) / 2, TABLE.top - 0.6, (TABLE.z0 + TABLE.z1) / 2);
    occ(1.4, 27.8, 22, -22.5, 13.9, -136); occ(1.4, 27.8, 22, 21, 13.9, -136); occ(42, 4, 1, -0.7, 23, -136);
    occluders.visible = !bg;

    /* ---------- materials ---------- */
    function woodTexture(light, dark, grain, seed) {
      var c = document.createElement("canvas"); c.width = c.height = 512; var g = c.getContext("2d");
      g.fillStyle = light; g.fillRect(0, 0, 512, 512);
      var s = seed || 7, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (var i = 0; i < 140; i++) {
        var x = rnd() * 512, w = 0.6 + rnd() * grain, a = 0.05 + rnd() * 0.16, wob = 4 + rnd() * 14, ph = rnd() * 6;
        g.strokeStyle = dark; g.globalAlpha = a; g.lineWidth = w; g.beginPath();
        for (var y = 0; y <= 512; y += 8) g.lineTo(x + Math.sin(y / 60 + ph) * wob + Math.sin(y / 13 + ph) * 1.5, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
    }
    var wood = function (light, dark, grain, seed, rough) { return new THREE.MeshStandardMaterial({ map: woodTexture(light, dark, grain, seed), roughness: rough }); };
    var M = {
      walnut: wood("#5a3220", "#24100a", 3, 3, 0.55), oak: wood("#b98a5a", "#6e4a2a", 2.4, 5, 0.6), birch: wood("#e2cfae", "#b7976c", 1.6, 9, 0.7),
      maple: wood("#e7c79a", "#b88d5b", 1.8, 11, 0.55), ash: wood("#d9bd91", "#9c7a50", 2, 13, 0.6), totem: wood("#6a3020", "#2a0e06", 3.2, 17, 0.5),
      alu: new THREE.MeshStandardMaterial({ color: 0xa9adb2, metalness: 0.9, roughness: 0.38 }),
      aluSheet: new THREE.MeshStandardMaterial({ color: 0xd8dbde, metalness: 0.6, roughness: 0.42 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 1, roughness: 0.12 }),
      olive: new THREE.MeshStandardMaterial({ color: 0x4e5a3c, metalness: 0.25, roughness: 0.38 }),
      beige: new THREE.MeshStandardMaterial({ color: 0xc8b89a, metalness: 0.25, roughness: 0.38 }),
      cream: new THREE.MeshStandardMaterial({ color: 0xe8dfc6, metalness: 0.1, roughness: 0.42 }),
      black: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.6 }),
      paper: new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1, emissive: 0xffe6bf, emissiveIntensity: 0.35, side: THREE.DoubleSide }),
      linen: new THREE.MeshStandardMaterial({ color: 0xf1e2c4, roughness: 1, emissive: 0xffd99a, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.2, transparent: true, opacity: 0.45 }),
      wax: new THREE.MeshStandardMaterial({ color: 0x8c8f96, roughness: 0.8 }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffe9c2 })
    };
    M.ashTwo = M.ash.clone(); M.ashTwo.side = THREE.DoubleSide;

    /* ---------- models: built at real size, base on the floor (y = 0), front facing the camera ---------- */
    function box(w, h, d, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
    }
    function cyl(rt, rb, h, mat, x, y, z, parent, seg, open, theta) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 32, 1, !!open, 0, theta || Math.PI * 2), mat);
      m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
    }
    function ball(r, mat, x, y, z, parent) { var b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); b.position.set(x, y, z); b.castShadow = true; parent.add(b); return b; }
    function frustum(bw, tw, h, mat, y, parent) {   // square shade, open at both ends
      var m = new THREE.Mesh(new THREE.CylinderGeometry(tw * Math.SQRT1_2, bw * Math.SQRT1_2, h, 4, 1, true), mat);
      m.rotation.y = Math.PI / 4; m.position.y = y; m.castShadow = true; parent.add(m); return m;
    }
    function storage(w, h, d, panel, bays) {          // modular steel and chrome, like the shop's vintage office pieces
      var g = new THREE.Group(), t = 0.5, foot = 1.4, bw = w / bays, mid = foot + (h - foot) / 2;
      for (var i = 0; i <= bays; i++) for (var s = -1; s <= 1; s += 2) {
        var x = -w / 2 + i * bw; cyl(t / 2, t / 2, h - foot, M.chrome, x, mid, s * d / 2, g, 12);
        ball(0.75, M.chrome, x, foot, s * d / 2, g); ball(0.75, M.chrome, x, mid, s * d / 2, g); ball(0.75, M.chrome, x, h, s * d / 2, g);
        cyl(0.6, 0.6, foot, M.black, x, foot / 2, s * d / 2, g, 12);
      }
      box(w, 0.4, d, panel, 0, foot + 0.2, 0, g); box(w, 0.4, d, panel, 0, mid, 0, g); box(w, 0.4, d, panel, 0, h - 0.2, 0, g);
      box(w, h - foot, 0.3, panel, 0, mid, -d / 2 + 0.15, g);
      box(0.3, h - foot, d, panel, -w / 2, mid, 0, g); box(0.3, h - foot, d, panel, w / 2, mid, 0, g);
      for (var k = 0; k < bays; k++) {
        var cx = -w / 2 + bw * (k + 0.5);
        box(bw - 0.6, mid - foot - 0.6, 0.35, panel, cx, (foot + mid) / 2, d / 2 - 0.2, g);
        if (k > 0) box(0.3, h - foot, d, panel, -w / 2 + bw * k, mid, 0, g);
        ball(0.7, M.chrome, cx, mid - 2.4, d / 2 + 0.2, g);
      }
      return g;
    }
    var BUILD = {
      "totem-lamp": function () { var g = new THREE.Group(); box(4.2, 50, 4.2, M.totem, 0, 25, 0, g); frustum(8, 14, 12, M.paper, 56, g); box(7.6, 0.2, 7.6, M.glow, 0, 50.2, 0, g).castShadow = false; return g; },
      "side-table": function () {
        var g = new THREE.Group(); box(18, 0.25, 18, M.aluSheet, 0, 19.9, 0, g);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (p) { cyl(0.35, 0.35, 0.3, M.chrome, p[0] * 8, 20.15, p[1] * 8, g, 12); });
        box(7, 19.6, 0.12, M.alu, 0, 9.8, 3.5, g); box(7, 19.6, 0.12, M.alu, 0, 9.8, -3.5, g); box(0.12, 19.6, 7, M.alu, 3.5, 9.8, 0, g); box(0.12, 19.6, 7, M.alu, -3.5, 9.8, 0, g);
        return g;
      },
      "cylinder-sconce": function () { var g = new THREE.Group(); box(3, 4, 0.5, M.cream, 0, 5, -2.75, g); cyl(2.5, 2.5, 10, M.ash, 0, 5, 0, g, 40); cyl(2.3, 2.3, 0.1, M.glow, 0, 0.02, 0, g, 40).castShadow = false; return g; },
      "birch-table": function () { var g = new THREE.Group(); box(60, 1.2, 30, M.birch, 0, 28.4, 0, g); box(1.2, 27.8, 24, M.birch, -24, 13.9, 0, g); box(1.2, 27.8, 24, M.birch, 24, 13.9, 0, g); box(47, 4, 1, M.birch, 0, 23, 0, g); return g; },
      "walnut-bench": function () {
        var g = new THREE.Group(); box(48, 1.6, 14, M.walnut, 0, 15.2, 0, g);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (p) { var l = box(1.6, 14.6, 1.6, M.walnut, p[0] * 21, 7.3, p[1] * 5, g); l.rotation.z = p[0] * 0.04; l.rotation.x = -p[1] * 0.04; });
        return g;
      },
      "maple-table": function () { var g = new THREE.Group(); box(40, 1.2, 22, M.maple, 0, 15.4, 0, g); box(1.2, 14.8, 18, M.maple, -15, 7.4, 0, g); box(1.2, 14.8, 18, M.maple, 15, 7.4, 0, g); box(29, 3, 1, M.maple, 0, 12, 0, g); return g; },
      "sideboard-olive": function () { return storage(59, 29, 15, M.olive, 2); },
      "credenza-beige": function () { return storage(72, 30, 16, M.beige, 2); },
      "drawer-pedestal": function () {
        var g = new THREE.Group(); box(15, 1.6, 19, M.cream, 0, 0.8, 0, g); box(16, 26.4, 20, M.cream, 0, 14.8, 0, g);
        [0, 1, 2].forEach(function (k) { var y = 1.6 + k * 8.8; if (k) box(16.05, 0.18, 20.05, M.black, 0, y, 0, g); var h = cyl(0.55, 0.55, 0.2, M.black, 5.5, y + 6, 10.05, g, 20); h.rotation.x = Math.PI / 2; });
        return g;
      },
      "pedestal-oak": function () { var g = new THREE.Group(); box(10, 1.4, 10, M.oak, 0, 0.7, 0, g); cyl(1.6, 2.2, 27.4, M.oak, 0, 14.4, 0, g, 4).rotation.y = Math.PI / 4; box(12, 1.2, 12, M.oak, 0, 29.4, 0, g); return g; },
      "plywood-stool": function () {
        var g = new THREE.Group(), body = cyl(8, 8, 18, M.ashTwo, 0, 9, 0, g, 48, true, Math.PI * 1.25); body.rotation.y = Math.PI * 0.375;
        [-1, 1].forEach(function (s) { var d = cyl(0.6, 0.6, 4, M.ash, -9, 9 + s * 4.5, 0, g, 16); d.rotation.z = Math.PI / 2; });
        return g;
      },
      "block-lamp": function () { var g = new THREE.Group(); box(5, 6, 5, M.walnut, 0, 3, 0, g); cyl(0.3, 0.3, 4, M.alu, 0, 7.5, 0, g, 12); frustum(10, 7, 10, M.linen, 12, g); return g; },
      "paper-lamp": function () {
        var g = new THREE.Group(); box(4, 2, 4, M.oak, 0, 1, 0, g); var pts = [];
        for (var i = 0; i <= 12; i++) { var t = i / 12; pts.push(new THREE.Vector2(5.8 - 3.8 * t + Math.sin(t * 19) * 0.35, 2 + t * 14)); }
        var geo = new THREE.LatheGeometry(pts, 28), pos = geo.attributes.position;
        for (var j = 0; j < pos.count; j++) { var a = Math.atan2(pos.getZ(j), pos.getX(j)), k = 1 + 0.07 * Math.sin(a * 9 + pos.getY(j) * 0.9) + 0.04 * Math.sin(a * 23); pos.setX(j, pos.getX(j) * k); pos.setZ(j, pos.getZ(j) * k); }
        geo.computeVertexNormals(); var m = new THREE.Mesh(geo, M.paper); m.castShadow = true; g.add(m); return g;
      },
      "fold-shelf": function () { var g = new THREE.Group(); box(24, 0.25, 8, M.aluSheet, 0, 7.8, 0, g); box(24, 3, 0.25, M.aluSheet, 0, 6.3, -3.9, g); box(0.4, 7.6, 0.4, M.alu, 6, 3.8, -1, g); return g; },
      "hook-rail": function () {
        var g = new THREE.Group(); box(30, 4, 0.8, M.oak, 0, 2, -0.4, g);
        for (var i = 0; i < 5; i++) { var h = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.22, 10, 24, Math.PI * 1.2), M.alu); h.position.set(-12 + i * 6, 1.2, 1.2); h.rotation.set(0, Math.PI / 2, Math.PI * 0.9); h.castShadow = true; g.add(h); }
        return g;
      },
      "hangi-tutti": function () { var g = new THREE.Group(); box(6, 1.6, 2.2, M.alu, 0, 0.8, 0, g); box(1.6, 8.4, 2.2, M.alu, -2.2, 5.8, 0, g); box(1.6, 8.4, 2.2, M.alu, 2.2, 5.8, 0, g); return g; },
      "glass-candle": function () { var g = new THREE.Group(); cyl(2, 2, 5.6, M.glass, 0, 2.8, 0, g, 32, true).castShadow = false; cyl(1.85, 1.85, 4.2, M.wax, 0, 2.1, 0, g, 32); cyl(0.05, 0.05, 0.5, M.black, 0, 4.45, 0, g, 6); return g; }
    };

    /* ---------- scene objects ---------- */
    var aoTex = (function () { var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d"); var r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, "rgba(40,28,18,.5)"); r.addColorStop(1, "rgba(40,28,18,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    var aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
    var objs = [];
    function build(it) {
      var g = (BUILD[it.id] || BUILD["side-table"])();
      var holder = new THREE.Group(); holder.add(g); holder.userData.item = it;
      holder.userData.size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
      if (!WALL[it.id]) {   // a soft dark patch where the piece meets the floor
        var s = holder.userData.size, ao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), aoMat);
        ao.rotation.x = -Math.PI / 2; ao.position.y = 0.05; ao.scale.set(s.x * 1.3 + 2, s.z * 1.3 + 4, 1); ao.renderOrder = 1; ao.userData.ao = true; holder.add(ao);
      }
      scene.add(holder); return holder;
    }
    function place(h) {
      if (!h) return; var it = h.userData.item, s = h.userData.size;
      if (WALL[it.id]) { h.position.set(it.x, (it.y || 60) - s.y / 2, WALL_Z + s.z / 2 + 0.05); h.rotation.y = 0; }
      else { h.position.set(it.x, it.onTable ? TABLE.top : 0, it.z); h.rotation.y = it.r || 0; }
    }
    function rebuild() {
      objs.forEach(function (h) { scene.remove(h); });
      objs = state.items.map(function (it) { var h = build(it); h.userData.item = it; return h; });
      objs.forEach(function (h, i) { clamp(state.items[i], h); place(h); }); dirty = true;
    }

    /* ---------- size and camera, matched to the photo's object-fit: cover ---------- */
    var W = 1, H = 1, dirty = true;
    function resize() {
      W = canvasBox.clientWidth; H = canvasBox.clientHeight; renderer.setSize(W, H, false);
      var s = Math.max(W / CAM.img, H / CAM.img);                       // photo pixels -> screen pixels
      camera.aspect = W / H;
      camera.fov = 2 * Math.atan((H / s / 2) / f) * 180 / Math.PI;      // the slice of the photo that shows
      camera.updateProjectionMatrix(); dirty = true;
    }
    function halfWidthAt(z) { return Math.tan(camera.fov * Math.PI / 360) * camera.aspect * (-z); }
    function clamp(it, h) {
      var s = h ? h.userData.size : { x: 20, z: 20, y: 20 }, r = Math.max(s.x, s.z) / 2;
      if (WALL[it.id]) { var hw0 = halfWidthAt(WALL_Z) - s.x / 2 - 6; it.x = Math.max(-hw0, Math.min(hw0, it.x)); it.y = Math.max(s.y / 2 + 24, Math.min(110, it.y || 60)); return; }
      it.z = Math.max(WALL_Z + r + 1, Math.min(-60 - r, it.z));
      var hw = halfWidthAt(it.z) - r; it.x = Math.max(-hw, Math.min(hw, it.x));
      it.onTable = !!(SMALL[it.id] && !bg && it.x > TABLE.x0 + 2 && it.x < TABLE.x1 - 2 && it.z > TABLE.z0 + 2 && it.z < TABLE.z1 - 2);
    }

    /* ---------- picking and dragging ---------- */
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    var floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE.top), wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -WALL_Z);
    function setRay(e) { var r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
    // pick by each piece's box, a little larger than the piece, so thin and small pieces
    // (a shelf seen edge-on, a sconce on the far wall) are as easy to grab as a table
    var pickBox = new THREE.Box3(), pickHit = new THREE.Vector3();
    function pick(e) {
      setRay(e); var best = null, bestD = Infinity;
      objs.forEach(function (h, i) {
        h.updateMatrixWorld(true); pickBox.setFromObject(h.children[0], true);
        var pad = WALL[h.userData.item.id] ? 4 : 2; pickBox.expandByScalar(pad);
        if (ray.ray.intersectBox(pickBox, pickHit)) { var d = pickHit.distanceTo(ray.ray.origin); if (d < bestD) { bestD = d; best = i; } }
      });
      return best;
    }
    function hitPlane(plane) { var v = new THREE.Vector3(); return ray.ray.intersectPlane(plane, v) ? v : null; }
    var drag = null;
    cv.addEventListener("pointerdown", function (e) {
      var i = pick(e); selected = i; renderPanel(); dirty = true;
      if (i === null) return;
      var it = state.items[i]; setRay(e);
      var p = hitPlane(WALL[it.id] ? wallPlane : (it.onTable ? tablePlane : floorPlane));
      drag = { i: i, dx: p ? it.x - p.x : 0, dz: p ? (WALL[it.id] ? (it.y || 60) - p.y : it.z - p.z) : 0 };
      cv.setPointerCapture(e.pointerId); e.preventDefault();
    });
    cv.addEventListener("pointermove", function (e) {
      if (!drag) { cv.style.cursor = pick(e) === null ? "default" : "grab"; return; }
      var it = state.items[drag.i], h = objs[drag.i]; setRay(e); cv.style.cursor = "grabbing";
      if (WALL[it.id]) { var w = hitPlane(wallPlane); if (w) { it.x = w.x + drag.dx; it.y = w.y + drag.dz; } }
      else {
        var p = null;
        if (SMALL[it.id] && !bg) { var t = hitPlane(tablePlane); if (t && t.x > TABLE.x0 && t.x < TABLE.x1 && t.z > TABLE.z0 && t.z < TABLE.z1) p = t; }
        p = p || hitPlane(floorPlane);
        if (p) { it.x = p.x + drag.dx; it.z = p.z + drag.dz; }
      }
      clamp(it, h); place(h); dirty = true;
    });
    cv.addEventListener("pointerup", function () { if (drag) { drag = null; save(); } });

    // turn by dragging the round handle beside the selection
    var rot = root.querySelector(".rot-handle"), turning = null;
    rot.addEventListener("pointerdown", function (e) { if (selected === null) return; turning = { x: e.clientX, r: state.items[selected].r || 0 }; rot.setPointerCapture(e.pointerId); e.stopPropagation(); e.preventDefault(); });
    rot.addEventListener("pointermove", function (e) { if (!turning || selected === null) return; var it = state.items[selected]; if (WALL[it.id]) return; it.r = turning.r + (e.clientX - turning.x) * 0.012; place(objs[selected]); dirty = true; });
    rot.addEventListener("pointerup", function () { if (turning) { turning = null; save(); } });

    /* ---------- toolbar, list, keyboard ---------- */
    var spin = null;
    function act(a) {
      if (selected === null) return;
      var it = state.items[selected];
      if (a === "rotate" && !WALL[it.id]) spin = { i: selected, from: it.r || 0, to: (it.r || 0) + Math.PI / 4, t0: performance.now() };
      if (a === "swap") { var k = placeable.indexOf(it.id); it.id = placeable[(k + 1) % placeable.length]; if (WALL[it.id] && it.y == null) it.y = 60; if (!WALL[it.id] && it.z == null) it.z = -110; rebuild(); }
      if (a === "delete") { state.items.splice(selected, 1); selected = null; rebuild(); }
      renderPanel(); save(); dirty = true;
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (b) act(b.getAttribute("data-act"));
      var r = e.target.closest("[data-remove]"); if (r) { state.items.splice(+r.getAttribute("data-remove"), 1); selected = null; rebuild(); renderPanel(); save(); }
      if (e.target.closest("[data-add-all]")) {
        if (!state.items.length) return window.stilleToast("Add a piece to the room first");
        window.stilleAddToBag(state.items.map(function (it) { return it.id; }));
      }
    });
    root.querySelector("#add-piece").addEventListener("change", function () {
      if (!this.value) return;
      var it = WALL[this.value] ? { id: this.value, x: 0, y: 60, r: 0 } : { id: this.value, x: -20, z: -100, r: 0 };
      state.items.push(it); var h = build(it); objs.push(h); clamp(it, h); place(h);
      selected = state.items.length - 1; this.value = ""; renderPanel(); save(); dirty = true;
    });
    cv.tabIndex = 0; cv.setAttribute("aria-label", "Room planner. Arrow keys move the selected piece, R turns it.");
    cv.addEventListener("keydown", function (e) {
      if (!state.items.length) return;
      if (selected === null) { if (e.key === "Tab") return; selected = 0; renderPanel(); }
      var it = state.items[selected], step = e.shiftKey ? 12 : 3;
      var m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (m) { it.x += m[0]; if (WALL[it.id]) it.y = (it.y || 60) - m[1]; else it.z += m[1]; clamp(it, objs[selected]); place(objs[selected]); save(); dirty = true; e.preventDefault(); }
      if (e.key === "Delete" || e.key === "Backspace") { act("delete"); e.preventDefault(); }
      if (e.key === "r") act("rotate");
    });

    /* ---------- upload a room photo (kept in this browser tab only) ---------- */
    root.querySelector('input[type="file"]').addEventListener("change", function () {
      var file = this.files && this.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement("canvas"), k = Math.min(1, 1600 / img.width);
          c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL("image/jpeg", 0.85); bg = url;
          try { sessionStorage.setItem("stille:room-photo", url); } catch (e) {}
          root.querySelector(".planner-bg").innerHTML = '<img alt="Your room" src="' + url + '">';
          occluders.visible = false; state.items.forEach(function (it, i) { clamp(it, objs[i]); place(objs[i]); }); dirty = true;
          window.stilleToast("Your room is in. Drag pieces to place them.");
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    /* ---------- selection box and tag, drawn in HTML over the canvas ---------- */
    var v3 = new THREE.Vector3(), box3 = new THREE.Box3();
    function overlay() {
      if (selected === null || !objs[selected]) { sel.hidden = true; return; }
      var h = objs[selected], it = state.items[selected], p = byId[it.id];
      h.updateMatrixWorld(true); box3.setFromObject(h.children[0], true);
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (var i = 0; i < 8; i++) {
        v3.set(i & 1 ? box3.max.x : box3.min.x, i & 2 ? box3.max.y : box3.min.y, i & 4 ? box3.max.z : box3.min.z).project(camera);
        var sx = (v3.x + 1) / 2 * W, sy = (1 - v3.y) / 2 * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      sel.hidden = false; sel.style.left = x0 - 6 + "px"; sel.style.top = y0 - 6 + "px"; sel.style.width = x1 - x0 + 12 + "px"; sel.style.height = y1 - y0 + 12 + "px";
      sel.querySelector("[data-tag-name]").textContent = p.name;
      sel.querySelector("[data-tag-fit]").textContent = p.h + " IN  ·  " + (y0 >= 0 ? "FITS" : "TALLER THAN THE PHOTO");
      rot.hidden = !!WALL[it.id];
    }

    // where each piece sits on screen (client coords of its footprint centre); the deck uses it to demo a drag
    window.stillePlannerSpots = function () {
      var r = cv.getBoundingClientRect();
      return objs.map(function (h, i) {
        h.updateMatrixWorld(true); box3.setFromObject(h.children[0], true);
        v3.set((box3.min.x + box3.max.x) / 2, box3.min.y + (box3.max.y - box3.min.y) * 0.35, (box3.min.z + box3.max.z) / 2).project(camera);
        return { i: i, id: state.items[i].id, x: r.left + (v3.x + 1) / 2 * r.width, y: r.top + (1 - v3.y) / 2 * r.height };
      });
    };

    function frame(now) {
      if (spin) {
        var t = Math.min(1, (now - spin.t0) / 450), e = 1 - Math.pow(1 - t, 3), it = state.items[spin.i];
        if (it) { it.r = spin.from + (spin.to - spin.from) * e; place(objs[spin.i]); }
        if (t >= 1) { spin = null; save(); } dirty = true;
      }
      if (dirty) { dirty = false; renderer.render(scene, camera); overlay(); }
      requestAnimationFrame(frame);
    }

    // pre-select a piece when arriving from a product page (?place=id)
    var want = new URLSearchParams(location.search).get("place");
    if (want && byId[want] && MODELS.indexOf(want) > -1) {
      var ix = state.items.findIndex(function (it) { return it.id === want; });
      if (ix === -1) { state.items.push(WALL[want] ? { id: want, x: 0, y: 60, r: 0 } : { id: want, x: -20, z: -112, r: 0 }); ix = state.items.length - 1; save(); }
      selected = ix; renderPanel();
    }
    resize(); rebuild();
    new ResizeObserver(function () { resize(); state.items.forEach(function (it, i) { clamp(it, objs[i]); place(objs[i]); }); }).observe(canvasBox);
    requestAnimationFrame(frame);
  }
});
