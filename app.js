/* stille — shared behaviour for every page */
(function () {
  "use strict";
  var P = window.STILLE_PRODUCTS || [];
  var byId = {}; P.forEach(function (p) { byId[p.id] = p; });
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("stille:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("stille:" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var money = function (n) { return "$" + n.toLocaleString("en-US"); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- icons (outline, 24 grid, 1.6 stroke) ---------- */
  var ICONS = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
    bag: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    room: '<path d="M3 20V9l9-5 9 5v11"/><path d="M8 20v-6h8v6"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4.5h-4.5"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6"/>',
    facebook: '<path d="M14 8.5h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.5L17 11h-3V9a.5.5 0 0 1 .5-.5Z"/>',
    youtube: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="m10.5 9.5 4 2.5-4 2.5v-5Z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4 7 8 6 8-6"/>',
    minus: '<path d="M6 12h12"/>', plus: '<path d="M6 12h12M12 6v12"/>'
  };
  function icon(name, cls) { return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || "") + "</svg>"; }
  window.stilleIcon = icon;

  /* ---------- photo slots ---------- */
  // small: card-size copy in assets/img/t; falls back to the full photo, and shows the label only if nothing loads
  function photo(src, label, cls, extra, small) {
    var full = "assets/img/" + src + ".jpg", url = small ? "assets/img/t/" + src + ".jpg" : full;
    return '<div class="photo is-empty ' + (cls || "") + '" data-label="' + esc(label) + '"' + (extra || "") + '>' +
      '<img src="' + url + '" alt="' + esc(label) + '" decoding="async"' + (small ? ' loading="lazy"' : "") +
      ' onload="this.parentNode.classList.remove(\'is-empty\')" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=\'' + full + '?r=1\'}else{this.parentNode.classList.add(\'is-missing\');this.remove()}"></div>';
  }
  window.stillePhoto = photo;
  function hydratePhotos(root) {
    $$("[data-photo]", root).forEach(function (el) {
      var tmp = document.createElement("div");
      tmp.innerHTML = photo(el.getAttribute("data-photo"), el.getAttribute("data-label") || "", el.className);
      var node = tmp.firstChild;
      Array.prototype.forEach.call(el.attributes, function (a) { if (a.name === "style" || a.name === "id") node.setAttribute(a.name, a.value); });
      el.replaceWith(node);
    });
  }

  /* ---------- product card ---------- */
  var saved = store.get("saved", []);
  function card(id) {
    var p = byId[id]; if (!p) return "";
    var href = p.page || ("product.html?item=" + p.id);
    var isSaved = saved.indexOf(p.id) > -1;
    return '<article class="card" data-id="' + p.id + '"><a href="' + href + '">' +
      '<div style="position:relative">' + (p.badge ? '<span class="card-badge">' + esc(p.badge) + "</span>" : "") +
      photo(p.id, p.name, "", "", 1) + "</div>" +
      '<div class="card-info" style="margin-top:12px"><p class="title-m">' + esc(p.name) + '</p><p class="body-s muted">' + esc(p.detail) +
      '</p><p class="body-m">' + money(p.price) + "</p></div></a>" +
      '<button class="heart" type="button" aria-label="Save ' + esc(p.name) + '" aria-pressed="' + isSaved + '">' + icon("heart") + "</button></article>";
  }
  window.stilleCard = card;
  document.addEventListener("click", function (e) {
    var h = e.target.closest(".heart"); if (!h) return;
    e.preventDefault();
    var id = h.closest("[data-id]").getAttribute("data-id");
    var i = saved.indexOf(id);
    if (i > -1) saved.splice(i, 1); else saved.push(id);
    store.set("saved", saved);
    h.setAttribute("aria-pressed", i === -1);
    toast(i === -1 ? "Saved " + byId[id].name : "Removed from saved");
  });
  function renderCards() {
    $$("[data-cards]").forEach(function (el) {
      el.innerHTML = el.getAttribute("data-cards").split(",").map(function (s) { return card(s.trim()); }).join("");
    });
  }

  /* ---------- nav + footer ---------- */
  var page = document.body.getAttribute("data-page");
  /* menu content, shared by the desktop dropdowns and the mobile menu */
  var MENU = {
    furniture: [["All furniture", "furniture.html"], ["Seating", "furniture.html?c=Seating"], ["Tables", "furniture.html?c=Tables"], ["Storage", "furniture.html?c=Storage"], ["Lighting", "furniture.html?c=Lighting"]],
    rooms: [["Living room", "furniture.html?c=living"], ["Kitchen", "furniture.html?c=kitchen"], ["Workspace", "furniture.html?c=workspace"], ["Bath and entry", "furniture.html?c=bath"]],
    edits: [["New this week", "index.html#new-title"], ["Vintage", "furniture.html?c=Vintage"], ["Under $500", "furniture.html?c=Under500"], ["Small objects", "furniture.html?c=Objects"]],
  };
  function linkList(items) { return items.map(function (x) { return '<a class="dd-link body-m" href="' + x[1] + '">' + esc(x[0]) + "</a>"; }).join(""); }
  function megaMenu() {
    var col = function (t, items) { return '<div class="mega-col"><p class="caption muted">' + t + "</p>" + linkList(items) + "</div>"; };
    var tile = function (href, img, t, sub) { return '<a class="mega-tile" href="' + href + '">' + photo(img, t) + '<span class="title-s">' + t + icon("arrow", "sm") + '</span><span class="body-s muted">' + sub + "</span></a>"; };
    return '<div class="dd-panel mega" id="dd-shop" role="region" aria-label="Shop"><div class="mega-body">' +
      col("FURNITURE", MENU.furniture) + col("BY ROOM", MENU.rooms) + col("EDITS", MENU.edits) + '<span class="mega-spacer"></span>' +
      tile("index.html#new-title", "cat-cover-1", "New this week", "Pieces in the shop this Thursday") +
      tile("furniture.html?c=Storage", "editorial-steel", "The office steel edit", "Cabinets and sideboards, 1980s and 90s") +
      '</div><div class="mega-foot"><span class="body-s muted">Visit the shop  ·  564 Woodward Ave, Ridgewood  ·  Thursday to Sunday, 12 to 7</span>' +
      '<a class="label-m" href="furniture.html">Shop everything ' + icon("arrow", "sm") + "</a></div></div>";
  }
  function searchMenu() {
    return '<div class="dd-panel pop pop-right search-pop" id="dd-search" role="dialog" aria-label="Search">' +
      '<div class="search-field">' + icon("search") + '<input type="search" placeholder="Search lamps, tables, vintage" aria-label="Search the shop" autocomplete="off" data-search-input><span class="caption muted">ESC</span></div>' +
      '<div class="search-results" data-search-results aria-live="polite"></div>' +
      '<div class="search-popular"><p class="caption muted">POPULAR</p><div class="chip-row">' +
      ["Lighting", "Vintage", "Candle", "Side table"].map(function (q) { return '<button class="chip" type="button" data-search-q="' + q + '">' + q + "</button>"; }).join("") + "</div></div></div>";
  }
  function accountMenu() {
    return '<div class="dd-panel pop pop-right account-pop" id="dd-account" role="dialog" aria-label="Account"><div class="account-head" data-account-head></div>' +
      '<div class="account-sec" data-account-saved></div>' +
      '<div class="account-sec account-links" data-account-links></div></div>';
  }
  function nav() {
    var links = [["furniture.html", "Shop", "shop"], ["planner.html", "Room planner", "planner"], ["stories.html", "Stories", "stories"], ["visit.html", "Visit", "visit"]];
    var l = links.map(function (x) {
      var cur = (page === "category" && x[2] === "shop") || (page === "stories" && x[2] === "stories") || (page === "planner" && x[2] === "planner") || (page === "visit" && x[2] === "visit") ? ' aria-current="page"' : "";
      if (x[2] === "shop") {
        return '<div class="dd" data-dd="shop"><button class="dd-trigger" type="button" aria-expanded="false" aria-controls="dd-shop"' + cur + ">" + x[1] + icon("chevron", "sm") + "</button></div>";
      }
      return '<a href="' + x[0] + '"' + cur + ">" + x[1] + "</a>";
    }).join("");
    var mobileLinks = links.map(function (x) {
      if (x[2] === "shop") {
        return '<button class="m-toggle" type="button" aria-expanded="false" aria-controls="m-shop">Shop' + icon("chevron") + "</button>" +
          '<div class="m-sub" id="m-shop" hidden><div><p class="caption muted">FURNITURE</p>' + linkList(MENU.furniture) + '</div><div><p class="caption muted">BY ROOM</p>' + linkList(MENU.rooms) +
          '</div><div><p class="caption muted">EDITS</p>' + linkList(MENU.edits) + "</div></div>";
      }
      return '<a href="' + x[0] + '">' + x[1] + "</a>";
    }).join("");
    return '<header class="nav"><div class="nav-inner"><a class="brand" href="index.html">stille</a><nav class="nav-links body-m" aria-label="Main">' + l + "</nav>" +
      '<div class="nav-utility"><div class="dd" data-dd="search"><button class="icon-btn hide-mobile dd-trigger" type="button" aria-label="Search" aria-expanded="false" aria-controls="dd-search">' + icon("search") + "</button>" + searchMenu() + "</div>" +
      '<div class="dd" data-dd="account"><button class="icon-btn hide-mobile dd-trigger" type="button" aria-label="Account" aria-expanded="false" aria-controls="dd-account">' + icon("user") + "</button>" + accountMenu() + "</div>" +
      '<button class="icon-btn" type="button" aria-label="Bag" data-open-bag>' + icon("bag") + '<span class="bag-count" hidden></span></button>' +
      '<button class="icon-btn menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mobile-menu">' + icon("menu") + "</button></div></div>" + megaMenu() + "</header>" +
      '<div class="mobile-menu" id="mobile-menu" hidden><nav class="links" aria-label="Mobile">' + mobileLinks +
      '</nav><div class="rows"><a class="row" href="account.html">' + icon("user") + '<div><p class="title-s">Account</p><p class="body-s muted">' + (store.get("account", null) ? "Orders, saved pieces and details" : "Sign in or create an account") + '</p></div></a>' +
      '<button class="row" type="button" data-open-bag style="width:100%;text-align:left">' + icon("bag") + '<div><p class="title-s">Bag (<span data-bag-n>0</span>)</p><p class="body-s muted" data-bag-sub>Your bag is empty</p></div></button></div>' +
      '<div class="visit"><p class="caption muted">VISIT THE SHOP</p><p class="body-m">564 Woodward Ave, Ridgewood, Queens NY 11385</p><p class="body-s muted">Thursday to Sunday, 12 to 7</p></div></div>';
  }
  function footer() {
    var col = function (t, items) { return '<div class="footer-col"><p class="caption">' + t + "</p>" + items.map(function (i) { return '<a class="body-m" href="' + i[1] + '">' + i[0] + "</a>"; }).join("") + "</div>"; };
    return '<footer class="footer" id="visit"><div class="footer-inner"><div class="footer-top"><div class="footer-brand"><p class="display-s">stille</p>' +
      '<p class="body-m addr">564 Woodward Ave, Ridgewood, Queens NY 11385<br>Thursday to Sunday, 12 to 7</p><div class="social">' +
      ["instagram", "facebook", "youtube", "mail"].map(function (s) { return '<a href="#" aria-label="' + s + '">' + icon(s) + "</a>"; }).join("") + "</div></div>" +
      '<div class="footer-cols">' +
      col("SHOP", [["Furniture", "furniture.html"], ["Lighting", "furniture.html?c=Lighting"], ["Objects", "furniture.html?c=Objects"], ["Kitchen", "furniture.html?c=kitchen"], ["Vintage", "furniture.html?c=Vintage"]]) +
      col("PLAN", [["Room planner", "planner.html"], ["Delivery", "visit.html#delivery"], ["Pickup", "visit.html#delivery"], ["Returns", "visit.html#delivery"]]) +
      col("FOLLOW", [["Instagram", "#"], ["Journal", "stories.html#journal"], ["Newsletter", "#newsletter"]]) +
      '</div></div><div class="footer-bottom caption"><span>© 2026  STILLE, RIDGEWOOD NY</span><span>PHOTOS  LICHEN NYC</span></div></div></footer>';
  }
  function newsletter() {
    return '<section class="newsletter" id="newsletter"><div class="newsletter-inner"><div class="newsletter-text"><h2 class="display-s">Letters from the shop floor.</h2>' +
      '<p class="body-l muted">New arrivals every Thursday, before they go on the site. One email a week, nothing else.</p></div>' +
      '<form novalidate><div class="field"><label class="label-m" for="nl-email">Email</label><input id="nl-email" type="email" placeholder="name@email.com" autocomplete="email" aria-describedby="nl-help"><p class="helper" id="nl-help"></p></div>' +
      '<button class="btn btn-primary" type="submit">Subscribe</button></form></div></section>';
  }
  var top = $("[data-nav]"); if (top) top.outerHTML = nav();
  var nl = $("[data-newsletter]"); if (nl) nl.outerHTML = newsletter();
  var ft = $("[data-footer]"); if (ft) ft.outerHTML = footer();
  document.body.insertAdjacentHTML("beforeend",
    '<div class="drawer-backdrop" hidden></div><aside class="drawer" hidden aria-label="Bag" role="dialog" aria-modal="true"><div class="drawer-head"><h2 class="headline-s">Bag</h2>' +
    '<button class="icon-btn" type="button" aria-label="Close bag" data-close-bag>' + icon("close") + '</button></div><div class="drawer-list"></div>' +
    '<div class="drawer-foot"><div class="room-total title-s"><span>Total</span><span data-bag-total>$0</span></div>' +
    '<button class="btn btn-primary btn-block" type="button" data-checkout>Check out</button><a class="btn btn-secondary btn-block" href="bag.html">View bag</a></div></aside><div class="toast" role="status" aria-live="polite"></div>');

  /* mobile menu */
  var mb = $(".menu-btn"), mm = $("#mobile-menu");
  if (mb) mb.addEventListener("click", function () {
    var open = mm.hidden; mm.hidden = !open; mb.setAttribute("aria-expanded", open);
    mb.innerHTML = icon(open ? "close" : "menu"); document.body.style.overflow = open ? "hidden" : "";
  });
  $$("#mobile-menu a").forEach(function (a) { a.addEventListener("click", function () { mm.hidden = true; mb.setAttribute("aria-expanded", false); mb.innerHTML = icon("menu"); document.body.style.overflow = ""; }); });

  /* mobile: Shop expands in place */
  $$(".m-toggle").forEach(function (b) {
    b.addEventListener("click", function () {
      var sub = document.getElementById(b.getAttribute("aria-controls")), open = sub.hidden;
      sub.hidden = !open; b.setAttribute("aria-expanded", open);
    });
  });

  /* ---------- nav dropdowns ---------- */
  var openDd = null, hoverTimer, hoverOpened = false;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  function ddPanel(dd) { var t = $(".dd-trigger", dd); return document.getElementById(t.getAttribute("aria-controls")); }
  function closeDd(returnFocus) {
    if (!openDd) return;
    var dd = openDd, t = $(".dd-trigger", dd);
    ddPanel(dd).classList.remove("is-open"); t.setAttribute("aria-expanded", false); openDd = null; hoverOpened = false;
    if (returnFocus) t.focus();
  }
  function openMenu(dd) {
    if (openDd === dd) return;
    closeDd();
    var name = dd.getAttribute("data-dd"), panel = ddPanel(dd);
    if (name === "account") renderAccount();
    panel.classList.add("is-open"); $(".dd-trigger", dd).setAttribute("aria-expanded", true); openDd = dd;
    if (name === "search") { var inp = $("[data-search-input]", panel); renderSearch(inp.value); setTimeout(function () { inp.focus(); }, 30); }
  }
  $$(".dd").forEach(function (dd) {
    var t = $(".dd-trigger", dd), panel = ddPanel(dd), name = dd.getAttribute("data-dd");
    t.addEventListener("click", function () {
      /* a click right after hover-open should not snap the menu shut */
      if (openDd === dd && hoverOpened) { hoverOpened = false; return; }
      openDd === dd ? closeDd() : openMenu(dd);
    });
    if (name === "shop") {
      /* hover opens the editorial menus on desktop; a short delay stops it flickering when the pointer passes over */
      [dd, panel].forEach(function (el) {
        el.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse" || !canHover.matches) return; clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { if (openDd !== dd) { openMenu(dd); hoverOpened = true; } }, openDd ? 0 : 120); });
        el.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse") return; clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { if (openDd === dd) closeDd(); }, 180); });
      });
    }
  });
  document.addEventListener("click", function (e) {
    if (!openDd) return;
    if (e.target.closest(".dd") === openDd || ddPanel(openDd).contains(e.target)) { if (e.target.closest(".dd-panel a")) closeDd(); return; }
    closeDd();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openDd) closeDd(true); });
  document.addEventListener("focusin", function (e) { if (openDd && !openDd.contains(e.target) && !ddPanel(openDd).contains(e.target)) closeDd(); });

  /* search: live results from the product list */
  function renderSearch(q) {
    var box = $("[data-search-results]"); if (!box) return;
    q = q.trim().toLowerCase();
    if (!q) { box.innerHTML = ""; return; }
    var hits = P.filter(function (p) { return (p.name + " " + p.detail + " " + p.cat + " " + (p.badge || "")).toLowerCase().indexOf(q) > -1; }).slice(0, 5);
    box.innerHTML = '<p class="caption muted">' + (hits.length ? "PIECES" : "NO MATCHES") + "</p>" + (hits.length ? hits.map(function (p) {
      return '<a class="search-hit" href="' + (p.page || "product.html?item=" + p.id) + '">' + photo(p.id, "", "", "", 1) + '<span class="body-m">' + esc(p.name) + '</span><span class="body-s muted">' + money(p.price) + "</span></a>";
    }).join("") : '<p class="body-s muted">Nothing for “' + esc(q) + '”. Try a room or a material.</p>');
  }
  var sIn = $("[data-search-input]");
  if (sIn) {
    sIn.addEventListener("input", function () { renderSearch(sIn.value); });
    sIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { var first = $(".search-hit"); if (first) location.href = first.getAttribute("href"); } });
    $$("[data-search-q]").forEach(function (c) { c.addEventListener("click", function () { sIn.value = c.getAttribute("data-search-q"); renderSearch(sIn.value); sIn.focus(); }); });
  }

  /* account: guest state, saved pieces come from the hearts on product cards */
  function renderAccount() {
    var head = $("[data-account-head]"), acct = store.get("account", null);
    function row(href, ic, label, count) { return '<a class="account-row body-m" href="' + href + '">' + icon(ic, "sm") + '<span>' + label + "</span>" + (count == null ? "" : '<span class="label-m muted">' + count + "</span>") + "</a>"; }
    if (head) head.innerHTML = acct
      ? '<div class="account-hello"><p class="title-m">Hi, ' + esc(acct.name.split(" ")[0]) + '</p><p class="body-s muted">' + esc(acct.email) + '</p></div>' +
        '<div class="account-actions"><a class="btn btn-primary btn-sm" href="account.html">My account</a><button class="btn btn-secondary btn-sm" type="button" data-sign-out>Sign out</button></div>'
      : '<div class="account-hello"><p class="title-m">Welcome</p><p class="body-s muted">Sign in to see saved pieces and orders.</p></div>' +
        '<div class="account-actions"><a class="btn btn-primary btn-sm" href="account.html#signin">Sign in</a><a class="btn btn-secondary btn-sm" href="account.html#create">Create account</a></div>';
    var links = $("[data-account-links]");
    if (links) links.innerHTML = (acct ? row("account.html#orders", "bag", "Orders", store.get("orders", []).length) : "") + row("visit.html#delivery", "arrow", "Delivery and returns");
    var box = $("[data-account-saved]"); if (!box) return;
    var ids = store.get("saved", []).filter(function (id) { return byId[id]; });
    box.innerHTML = row(acct ? "account.html#saved" : "account.html#signin", "heart", "Saved pieces", ids.length) +
      (ids.length ? '<div class="saved-thumbs">' + ids.slice(0, 4).map(function (id) { var p = byId[id]; return '<a href="' + (p.page || "product.html?item=" + id) + '" title="' + esc(p.name) + '">' + photo(id, p.name) + "</a>"; }).join("") + "</div>"
        : '<p class="account-hint body-s muted">Pieces you heart show up here.</p>');
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-sign-out]")) { store.set("account", null); toast("Signed out"); if (page === "account") location.reload(); else renderAccount(); }
  });

  /* toast */
  var tt;
  function toast(msg) { var t = $(".toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 2200); }
  window.stilleToast = toast;

  /* ---------- bag ---------- */
  var bag = store.get("bag", {});
  function bagCount() { return Object.keys(bag).reduce(function (s, k) { return s + bag[k]; }, 0); }
  function renderBag() {
    var n = bagCount(), total = 0;
    $$(".bag-count").forEach(function (b) { b.hidden = !n; b.textContent = n; });
    $$("[data-bag-n]").forEach(function (b) { b.textContent = n; });
    $$("[data-bag-sub]").forEach(function (b) { b.textContent = n ? n + (n === 1 ? " piece" : " pieces") : "Your bag is empty"; });
    var list = $(".drawer-list");
    var ids = Object.keys(bag);
    list.innerHTML = ids.length ? ids.map(function (id) {
      var p = byId[id]; if (!p) return ""; total += p.price * bag[id];
      return '<div class="room-item" data-id="' + id + '">' + photo(id, p.name) + '<div class="t"><p class="label-m">' + esc(p.name) + '</p><p class="body-s muted">' + money(p.price) +
        '</p></div><div style="display:flex;align-items:center;gap:4px"><button class="icon-btn" style="padding:6px" type="button" aria-label="Fewer" data-q="-1">' + icon("minus", "sm") +
        '</button><span class="label-m" style="min-width:16px;text-align:center">' + bag[id] + '</span><button class="icon-btn" style="padding:6px" type="button" aria-label="More" data-q="1">' + icon("plus", "sm") + "</button></div></div>";
    }).join("") : '<p class="body-m muted" style="padding:24px 0">Your bag is empty.</p>';
    $("[data-bag-total]").textContent = money(total);
  }
  function addToBag(ids, silent) {
    ids.forEach(function (id) { bag[id] = (bag[id] || 0) + 1; });
    store.set("bag", bag); renderBag();
    if (!silent) toast(ids.length > 1 ? "Added " + ids.length + " pieces to your bag" : "Added " + byId[ids[0]].name + " to your bag");
  }
  window.stilleAddToBag = addToBag;
  // shared bag access for the bag, checkout and order pages
  window.stilleBag = {
    items: function () { return bag; }, count: bagCount,
    set: function (id, q) { if (q > 0) bag[id] = q; else delete bag[id]; store.set("bag", bag); renderBag(); },
    clear: function () { bag = {}; store.set("bag", bag); renderBag(); }
  };
  function openBag(open) { $(".drawer").hidden = !open; $(".drawer-backdrop").hidden = !open; if (open) $("[data-close-bag]").focus(); }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-open-bag]")) { if (mm) { mm.hidden = true; document.body.style.overflow = ""; } openBag(true); }
    if (e.target.closest("[data-close-bag]") || e.target.classList.contains("drawer-backdrop")) openBag(false);
    var q = e.target.closest("[data-q]");
    if (q) { var id = q.closest("[data-id]").getAttribute("data-id"); bag[id] += +q.getAttribute("data-q"); if (bag[id] <= 0) delete bag[id]; store.set("bag", bag); renderBag(); }
    if (e.target.closest("[data-checkout]")) { if (bagCount()) location.href = "checkout.html"; else toast("Your bag is empty"); }
    var add = e.target.closest("[data-add]"); if (add) addToBag([add.getAttribute("data-add")]);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { openBag(false); } });

  /* ---------- newsletter ---------- */
  document.addEventListener("submit", function (e) {
    var f = e.target; if (!f.closest(".newsletter")) return;
    e.preventDefault();
    var input = $("input", f), help = $(".helper", f), ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    input.setAttribute("aria-invalid", !ok);
    help.className = "helper" + (ok ? "" : " error");
    help.textContent = ok ? "Thanks. The next letter comes Thursday." : "Enter an email like name@email.com";
    if (ok) { store.set("newsletter", input.value.trim()); input.value = ""; }
  });

  renderCards(); hydratePhotos(); renderBag();
  window.stilleById = byId; window.stilleMoney = money; window.stilleStore = store; window.stilleEsc = esc;
  document.dispatchEvent(new Event("stille:ready"));
})();
