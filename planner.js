/* Room planner: upload a room photo, place pieces at scale, drag, turn, swap, remove. */
document.addEventListener("stille:ready", function () {
  "use strict";
  var root = document.querySelector("[data-planner]"); if (!root) return;
  var byId = window.stilleById, money = window.stilleMoney, store = window.stilleStore, icon = window.stilleIcon, photo = window.stillePhoto, esc = window.stilleEsc;
  var ROOM_WIDTH_IN = 200; // the canvas shows a wall about 16 ft wide
  var placeable = Object.keys(byId).filter(function (k) { return byId[k].w; });

  var state = store.get("planner", null) || {
    items: [
      { id: "totem-lamp", x: 0.155, y: 0.4, r: 0 },
      { id: "side-table", x: 0.33, y: 0.62, r: 0 },
      { id: "cylinder-sconce", x: 0.62, y: 0.3, r: 0 }
    ]
  };
  var bg = null; try { bg = sessionStorage.getItem("stille:room-photo"); } catch (e) {}
  var selected = null;

  root.innerHTML =
    '<div class="planner-wrap"><div class="planner" aria-label="Room planner canvas">' +
      '<div class="planner-bg">' + (bg ? '<img alt="Your room" src="' + bg + '">' : photo("planner-room", "Sample room")) + "</div>" +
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

  function save() { store.set("planner", state); }
  function size(it) {
    var p = byId[it.id], W = canvas.clientWidth, s = W / ROOM_WIDTH_IN;
    var w = p.w * s, h = p.h * s;
    if (h < 40) h = Math.max(40, h); if (w < 36) w = 36;
    return it.r % 180 ? { w: h, h: w } : { w: w, h: h };
  }
  function render() {
    stage.innerHTML = state.items.map(function (it, i) {
      var p = byId[it.id], s = size(it), W = canvas.clientWidth, H = canvas.clientHeight;
      it.x = Math.min(Math.max(it.x, 0), Math.max(0, 1 - s.w / W));
      it.y = Math.min(Math.max(it.y, 0.05), Math.max(0.05, 1 - s.h / H));
      return '<div class="placed' + (i === selected ? " is-selected" : "") + '" data-i="' + i + '" tabindex="0" role="button" aria-label="' + esc(p.name) + ', drag to move" style="left:' +
        (it.x * 100) + "%;top:" + (it.y * 100) + "%;width:" + s.w + "px;height:" + s.h + 'px">' + photo(it.id, p.name) +
        '<span class="handle h-tl"></span><span class="handle h-tr"></span><span class="handle h-bl"></span><span class="handle h-br"></span>' +
        (i === selected ? '<span class="placed-tag"><span class="label-m">' + esc(p.name) + '</span><span class="caption">' + p.h + " IN  ·  FITS</span></span>" : "") + "</div>";
    }).join("");
    root.querySelector("[data-count]").textContent = "IN THIS ROOM  (" + state.items.length + ")";
    root.querySelector("[data-list]").innerHTML = state.items.map(function (it, i) {
      var p = byId[it.id];
      return '<div class="room-item">' + photo(it.id, p.name) + '<div class="t"><p class="label-m">' + esc(p.name) + '</p><p class="body-s muted">' + esc(p.detail) +
        '</p></div><p class="label-m">' + money(p.price) + '</p><button class="remove" type="button" data-remove="' + i + '" aria-label="Remove ' + esc(p.name) + '">' + icon("close", "sm") + "</button></div>";
    }).join("") || '<p class="body-s muted">Add a piece to start.</p>';
    root.querySelector("[data-total]").textContent = money(state.items.reduce(function (s, it) { return s + byId[it.id].price; }, 0));
    root.querySelectorAll(".toolbar [data-act]").forEach(function (b) { b.disabled = selected === null; });
  }

  /* dragging */
  var drag = null;
  stage.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".placed"); if (!el) return;
    var i = +el.getAttribute("data-i"); selected = i;
    var rect = canvas.getBoundingClientRect(), it = state.items[i];
    drag = { i: i, dx: e.clientX - (rect.left + it.x * rect.width), dy: e.clientY - (rect.top + it.y * rect.height), moved: false };
    render(); e.preventDefault();
  });
  window.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var rect = canvas.getBoundingClientRect(), it = state.items[drag.i], s = size(it);
    it.x = Math.min(Math.max((e.clientX - rect.left - drag.dx) / rect.width, 0), 1 - s.w / rect.width);
    it.y = Math.min(Math.max((e.clientY - rect.top - drag.dy) / rect.height, 0.05), 1 - s.h / rect.height);
    var el = stage.querySelector('[data-i="' + drag.i + '"]'); el.style.left = it.x * 100 + "%"; el.style.top = it.y * 100 + "%";
  });
  window.addEventListener("pointerup", function () { if (drag) { drag = null; save(); } });
  canvas.addEventListener("pointerdown", function (e) { if (!e.target.closest(".placed, .toolbar, .planner-upload")) { selected = null; render(); } });

  /* keyboard moves */
  stage.addEventListener("keydown", function (e) {
    var el = e.target.closest(".placed"); if (!el) return;
    var i = +el.getAttribute("data-i"), it = state.items[i], step = e.shiftKey ? 0.05 : 0.01;
    var m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (m) { it.x = Math.min(Math.max(it.x + m[0], 0), 0.95); it.y = Math.min(Math.max(it.y + m[1], 0.05), 0.95); selected = i; render(); save(); stage.querySelector('[data-i="' + i + '"]').focus(); e.preventDefault(); }
    if (e.key === "Delete" || e.key === "Backspace") act("delete");
    if (e.key === "r") act("rotate");
  });

  function act(a) {
    if (selected === null) return;
    var it = state.items[selected];
    if (a === "rotate") it.r = (it.r + 90) % 360;
    if (a === "swap") { var k = placeable.indexOf(it.id); it.id = placeable[(k + 1) % placeable.length]; }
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
    state.items.push({ id: this.value, x: 0.4, y: 0.4, r: 0 }); selected = state.items.length - 1; this.value = ""; render(); save();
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
        try { sessionStorage.setItem("stille:room-photo", url); } catch (e) {}
        root.querySelector(".planner-bg").innerHTML = '<img alt="Your room" src="' + url + '">';
        window.stilleToast("Your room is in. Drag pieces to place them.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  });

  // pre-select a piece when arriving from a product page (?place=id)
  var want = new URLSearchParams(location.search).get("place");
  if (want && byId[want] && byId[want].w) {
    var ix = state.items.findIndex(function (it) { return it.id === want; });
    if (ix === -1) { state.items.push({ id: want, x: 0.35, y: 0.45, r: 0 }); ix = state.items.length - 1; save(); }
    selected = ix;
  }
  window.addEventListener("resize", render);
  render();
});
