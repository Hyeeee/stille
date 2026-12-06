/* Room planner: upload a room photo, place pieces at scale, drag, turn, swap, remove.
   Pieces are cut-out photos standing in the room's perspective: a piece set further back
   is drawn smaller, it casts a soft shadow away from the window, and wall pieces hang flat. */
document.addEventListener("stille:ready", function () {
  "use strict";
  var root = document.querySelector("[data-planner]"); if (!root) return;
  var byId = window.stilleById, money = window.stilleMoney, store = window.stilleStore, icon = window.stilleIcon, photo = window.stillePhoto, esc = window.stilleEsc;

  // width / height of each cut-out (assets/img/cut/<id>.png)
  var ASPECT = { "birch-table": 2.443, "block-lamp": 0.975, "credenza-beige": 2.032, "cylinder-sconce": 0.44, "drawer-pedestal": 0.897, "fold-shelf": 1.719,
    "glass-candle": 0.752, "hangi-tutti": 0.771, "hook-rail": 0.887, "maple-table": 1.73, "paper-lamp": 1.071, "pedestal-oak": 0.542, "plywood-stool": 0.856,
    "side-table": 1.242, "sideboard-olive": 1.749, "totem-lamp": 0.544, "walnut-bench": 1.172 };
  var WALL = { "cylinder-sconce": 1, "fold-shelf": 1, "hook-rail": 1, "hangi-tutti": 1 };
  // Sample room geometry, as fractions of the photo's height: the camera's eye line (the table top
  // is seen edge-on, so the eye is at table height, 29 in) and the line where the back wall meets the floor.
  var ROOM = { eye: 0.465, wall: 0.586, eyeIn: 29, w: 1280, h: 1280 };
  var placeable = Object.keys(byId).filter(function (k) { return byId[k].w && ASPECT[k]; });

  var state = store.get("planner-v2", null) || {
    items: [
      { id: "totem-lamp", x: 0.12, y: 0.7, t: 0 },
      { id: "side-table", x: 0.3, y: 0.9, t: 0 },
      { id: "cylinder-sconce", x: 0.46, y: 0.36, t: 0 }
    ]
  };
  var bg = null, bgSize = null; try { bg = sessionStorage.getItem("stille:room-photo"); bgSize = JSON.parse(sessionStorage.getItem("stille:room-size") || "null"); } catch (e) {}
  var selected = null;

  root.innerHTML =
    '<div class="planner-wrap"><div class="planner" aria-label="Room planner canvas">' +
      '<div class="planner-bg">' + (bg ? '<img alt="Your room" src="' + bg + '">' : photo("planner-room", "Sample room")) + "</div>" +
      '<div class="planner-light" aria-hidden="true"></div>' +
      '<label class="btn btn-accent planner-upload">' + icon("upload") + '<span class="label">Upload a photo of your room</span><span class="sr-only">Upload</span>' +
        '<input type="file" accept="image/*" class="sr-only"></label>' +
      '<div class="stage"></div>' +
      '<div class="toolbar"><button class="icon-btn" type="button" data-act="rotate" aria-label="Turn selected piece" disabled>' + icon("rotate") + "</button>" +
        '<button class="icon-btn" type="button" data-act="swap" aria-label="Swap selected piece" disabled>' + icon("cube") + "</button>" +
        '<button class="icon-btn" type="button" data-act="delete" aria-label="Remove selected piece" disabled>' + icon("trash") + "</button>" +
        '<span class="divider"></span><span class="hint caption">DRAG TO MOVE  ·  TURN  ·  SWAP</span></div>' +
    "</div>" +
    '<div class="room-panel"><p class="caption muted" data-count></p><div data-list></div>' +
      '<div class="room-add"><label class="sr-only" for="add-piece">Add a piece</label><select id="add-piece"><option value="">Add a piece…</option>' +
      placeable.map(function (k) { return '<option value="' + k + '">' + esc(byId[k].name) + " · " + money(byId[k].price) + "</option>"; }).join("") + "</select></div>" +
      '<div class="room-total title-s"><span>Total</span><span data-total></span></div>' +
      '<button class="btn btn-primary btn-block" type="button" data-add-all>Add all to bag</button></div></div>';

  var canvas = root.querySelector(".planner"), stage = root.querySelector(".stage");
  function save() { store.set("planner-v2", state); }

  // where the photo's eye line and wall line land on the canvas (the photo is object-fit: cover)
  function geo() {
    var W = canvas.clientWidth, H = canvas.clientHeight, iw = bgSize ? bgSize.w : ROOM.w, ih = bgSize ? bgSize.h : ROOM.h;
    var s = Math.max(W / iw, H / ih), off = (H - ih * s) * 0.5, y = function (f) { return off + f * ih * s; };
    var eye = bg ? H * 0.42 : y(ROOM.eye), wall = bg ? H * 0.62 : y(ROOM.wall);
    return { W: W, H: H, eye: eye, wall: wall, pxPerIn: function (base) { return Math.max(4, base - eye) / ROOM.eyeIn; } };
  }
  function box(it, g) {
    var p = byId[it.id], wall = !!WALL[it.id], base = it.y * g.H;
    if (!wall) base = Math.max(base, g.wall + 2);
    var k = wall ? g.pxPerIn(g.wall) : g.pxPerIn(base), h = p.h * k, w = h * ASPECT[it.id];
    return { w: w, h: h, left: it.x * g.W - w / 2, top: base - h, base: base, wall: wall };
  }
  function render() {
    var g = geo();
    var order = state.items.map(function (it, i) { return i; }).sort(function (a, b) {
      var A = state.items[a], B = state.items[b]; return (WALL[A.id] ? -1 : A.y) - (WALL[B.id] ? -1 : B.y);
    });
    stage.innerHTML = order.map(function (i, z) {
      var it = state.items[i], p = byId[it.id], b = box(it, g), src = "assets/img/cut/" + it.id + ".png";
      return '<div class="placed' + (b.wall ? " on-wall" : " on-floor") + (it.t ? " is-turned" : "") + (i === selected ? " is-selected" : "") + '" data-i="' + i +
        '" tabindex="0" role="button" aria-label="' + esc(p.name) + ', drag to move" style="left:' + b.left + "px;top:" + b.top + "px;width:" + b.w + "px;height:" + b.h + "px;z-index:" + (2 + z) + '">' +
        (b.wall ? "" : '<span class="cast" aria-hidden="true"><img src="' + src + '" alt=""></span><span class="contact" aria-hidden="true"></span>') +
        '<span class="obj"><img src="' + src + '" alt="" draggable="false"></span>' +
        (i === selected ? '<span class="sel" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="placed-tag"><span class="label-m">' + esc(p.name) +
          '</span><span class="caption">' + p.h + " IN  ·  " + (b.top >= 0 ? "FITS" : "TALLER THAN THE PHOTO") + "</span></span>" : "") + "</div>";
    }).join("");
    root.querySelector("[data-count]").textContent = "IN THIS ROOM  (" + state.items.length + ")";
    root.querySelector("[data-list]").innerHTML = state.items.map(function (it, i) {
      var p = byId[it.id];
      return '<div class="room-item"><div class="cut-thumb"><img src="assets/img/cut/' + it.id + '.png" alt=""></div><div class="t"><p class="label-m">' + esc(p.name) + '</p><p class="body-s muted">' + esc(p.detail) +
        '</p></div><p class="label-m">' + money(p.price) + '</p><button class="remove" type="button" data-remove="' + i + '" aria-label="Remove ' + esc(p.name) + '">' + icon("close", "sm") + "</button></div>";
    }).join("") || '<p class="body-s muted">Add a piece to start.</p>';
    root.querySelector("[data-total]").textContent = money(state.items.reduce(function (s, it) { return s + byId[it.id].price; }, 0));
    root.querySelectorAll(".toolbar [data-act]").forEach(function (b) { b.disabled = selected === null; });
  }
  function clamp(it) {
    var g = geo(), wall = !!WALL[it.id];
    it.x = Math.min(Math.max(it.x, 0.02), 0.98);
    it.y = wall ? Math.min(Math.max(it.y, 0.12), g.wall / g.H - 0.04) : Math.min(Math.max(it.y, (g.wall + 4) / g.H), 0.99);
    var half = box(it, g).w / 2 / g.W; if (half < 0.5) it.x = Math.min(Math.max(it.x, half), 1 - half);
  }

  /* dragging by the piece's base point */
  var drag = null;
  stage.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".placed"); if (!el) return;
    var i = +el.getAttribute("data-i"), rect = canvas.getBoundingClientRect(), it = state.items[i];
    selected = i;
    drag = { i: i, dx: e.clientX - rect.left - it.x * rect.width, dy: e.clientY - rect.top - it.y * rect.height };
    render(); e.preventDefault();
  });
  var raf = 0;
  window.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var rect = canvas.getBoundingClientRect(), it = state.items[drag.i];
    it.x = (e.clientX - rect.left - drag.dx) / rect.width; it.y = (e.clientY - rect.top - drag.dy) / rect.height; clamp(it);
    if (!raf) raf = requestAnimationFrame(function () {
      raf = 0; var el = stage.querySelector('[data-i="' + drag.i + '"]'); if (!el) return;
      var bx = box(it, geo()); el.style.left = bx.left + "px"; el.style.top = bx.top + "px"; el.style.width = bx.w + "px"; el.style.height = bx.h + "px";
      var cap = el.querySelector(".placed-tag .caption"); if (cap) cap.textContent = byId[it.id].h + " IN  ·  " + (bx.top >= 0 ? "FITS" : "TALLER THAN THE PHOTO");
    });
  });
  window.addEventListener("pointerup", function () { if (drag) { drag = null; save(); render(); } });
  canvas.addEventListener("pointerdown", function (e) { if (!e.target.closest(".placed, .toolbar, .planner-upload")) { selected = null; render(); } });

  /* keyboard moves */
  stage.addEventListener("keydown", function (e) {
    var el = e.target.closest(".placed"); if (!el) return;
    var i = +el.getAttribute("data-i"), it = state.items[i], step = e.shiftKey ? 0.05 : 0.01;
    var m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (m) { it.x += m[0]; it.y += m[1]; clamp(it); selected = i; render(); save(); stage.querySelector('[data-i="' + i + '"]').focus(); e.preventDefault(); }
    if (e.key === "Delete" || e.key === "Backspace") act("delete");
    if (e.key === "r") act("rotate");
  });

  function act(a) {
    if (selected === null) return;
    var it = state.items[selected];
    if (a === "rotate") it.t = it.t ? 0 : 1;   // turn: show the piece from the other side
    if (a === "swap") { var k = placeable.indexOf(it.id); it.id = placeable[(k + 1) % placeable.length]; clamp(it); }
    if (a === "delete") { state.items.splice(selected, 1); selected = null; }
    render(); save();
  }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (b) act(b.getAttribute("data-act"));
    var r = e.target.closest("[data-remove]"); if (r) { state.items.splice(+r.getAttribute("data-remove"), 1); selected = null; render(); save(); }
    if (e.target.closest("[data-add-all]")) {
      if (!state.items.length) return window.stilleToast("Add a piece to the room first");
      window.stilleAddToBag(state.items.map(function (it) { return it.id; }));
    }
  });
  root.querySelector("#add-piece").addEventListener("change", function () {
    if (!this.value) return;
    var it = { id: this.value, x: 0.45, y: WALL[this.value] ? 0.42 : 0.78, t: 0 }; clamp(it);
    state.items.push(it); selected = state.items.length - 1; this.value = ""; render(); save();
  });

  /* upload a room photo (kept in this browser tab only) */
  root.querySelector('input[type="file"]').addEventListener("change", function () {
    var f = this.files && this.files[0]; if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement("canvas"), k = Math.min(1, 1600 / img.width);
        c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL("image/jpeg", 0.85);
        bg = url; bgSize = { w: c.width, h: c.height };
        try { sessionStorage.setItem("stille:room-photo", url); sessionStorage.setItem("stille:room-size", JSON.stringify(bgSize)); } catch (e) {}
        root.querySelector(".planner-bg").innerHTML = '<img alt="Your room" src="' + url + '">';
        state.items.forEach(clamp); render();
        window.stilleToast("Your room is in. Drag pieces to place them.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  });

  // pre-select a piece when arriving from a product page (?place=id)
  var want = new URLSearchParams(location.search).get("place");
  if (want && byId[want] && ASPECT[want]) {
    var ix = state.items.findIndex(function (it) { return it.id === want; });
    if (ix === -1) { state.items.push({ id: want, x: 0.42, y: WALL[want] ? 0.42 : 0.76, t: 0 }); ix = state.items.length - 1; save(); }
    selected = ix;
  }
  state.items.forEach(clamp);
  window.addEventListener("resize", function () { state.items.forEach(clamp); render(); });
  render();
});
