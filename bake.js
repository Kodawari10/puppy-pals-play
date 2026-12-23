/* 🧁 Pupcake Bakery: a customer pup shows a picture-only order card (frosting colour, topping, candles).
   Build the pupcake by tapping choices, then Serve. Six orders, a star for each one right on the first serve; best saved in puppyPals.bakery. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.bakery", ROUNDS = 6;
  var FROST = [["pink", "#ff9ec7"], ["blue", "#8fd0ff"], ["yellow", "#ffe066"], ["chocolate", "#9a6440"]];
  var TOP = [["bone", "🦴"], ["strawberry", "🍓"], ["star", "⭐"], ["heart", "💖"]];
  var PARTS = ["frost", "top", "candles"];
  var st = load(), dlg = $("bakepup"), round = 0, order = null, pups = [], made = {}, stars = 0, missed = false, done = true, forced = null, lock = false;
  function load() {
    var raw; try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    var out = { games: 0, best: 0 };
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      var g = Math.floor(Number(raw.games)), bs = Math.floor(Number(raw.best));
      if (g > 0 && g < 1e6) out.games = g;
      if (bs > 0 && bs <= ROUNDS) out.best = bs;
    }
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function label() { var el = $("bakebest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyBakeQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function cake(c) {
    var f = c.frost == null ? "#fff6ee" : FROST[c.frost][1], n = c.candles || 0, s = "";
    for (var k = 0; k < n; k++) { var x = 50 + (k - (n - 1) / 2) * 16; s += '<rect x="' + (x - 3) + '" y="18" width="6" height="18" rx="2" fill="#ffd3e8" stroke="#e86aa6"/><path d="M' + x + ' 8 q5 6 0 10 q-5 -4 0 -10z" fill="#ffb300"/>'; }
    var top = c.top == null ? "" : '<text x="50" y="52" font-size="20" text-anchor="middle">' + TOP[c.top][1] + "</text>";
    return '<svg viewBox="0 0 100 100" role="img" aria-hidden="true"><path d="M22 60 L30 92 H70 L78 60z" fill="#f2c189" stroke="#c98a4b" stroke-width="2"/><path d="M26 66 L32 92 M38 64 L40 92 M50 64 V92 M62 64 L60 92 M74 66 L68 92" stroke="#d99d5c" stroke-width="2"/>' +
      '<path d="M18 62 Q18 36 50 36 Q82 36 82 62 Q74 70 66 62 Q58 70 50 62 Q42 70 34 62 Q26 70 18 62z" fill="' + f + '" stroke="#0002" stroke-width="1.5"/>' + top + s + "</svg>";
  }
  function setNote(msg, cls) { var n = $("bknote"); n.textContent = msg; n.className = "colnote" + (cls ? " " + cls : ""); $("bklive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🧁" : i === round && !done ? "🎂" : "⚪"; $("bkprog").textContent = s; }
  function choices() {
    var h = '<div class="bkrow" data-part="frost" role="group" aria-label="Frosting">' + FROST.map(function (f, i) {
      return '<button type="button" class="bkc" data-part="frost" data-v="' + i + '" aria-label="' + f[0] + ' frosting" aria-pressed="' + (made.frost === i) + '"><span class="bkdot" style="background:' + f[1] + '"></span></button>'; }).join("") + "</div>";
    h += '<div class="bkrow" data-part="top" role="group" aria-label="Topping">' + TOP.map(function (t, i) {
      return '<button type="button" class="bkc" data-part="top" data-v="' + i + '" aria-label="' + t[0] + '" aria-pressed="' + (made.top === i) + '">' + t[1] + "</button>"; }).join("") + "</div>";
    h += '<div class="bkrow" data-part="candles" role="group" aria-label="Candles">' + [1, 2, 3].map(function (n) {
      return '<button type="button" class="bkc" data-part="candles" data-v="' + n + '" aria-label="' + n + " candle" + (n > 1 ? "s" : "") + '" aria-pressed="' + (made.candles === n) + '">' + "🕯️".repeat(n) + "</button>"; }).join("") + "</div>";
    $("bkopts").innerHTML = h;
  }
  function paint() { $("bkmine").innerHTML = cake(made); choices(); $("bkserve").disabled = made.frost == null || made.top == null || !made.candles; }
  function words(o) { return FROST[o.frost][0] + " frosting, a " + TOP[o.top][0] + " on top and " + o.candles + " candle" + (o.candles > 1 ? "s" : ""); }
  function paintRound() {
    missed = false; lock = false; made = {};
    order = { frost: rnd(4), top: rnd(4), candles: 1 + rnd(3) };
    var p = B[pups[round]];
    $("bkpup").innerHTML = DogArt.svg(p, { id: "bk-" + round, title: false }); $("bkpup").classList.remove("bkwig");
    $("bkorder").innerHTML = cake(order);
    $("bkq").innerHTML = "<b>" + p.name + "</b> wants this pupcake!";
    $("bkbuild").hidden = false; $("bkagain").hidden = true;
    paint(); setNote("Look at the order card, then make the same pupcake!"); progress();
  }
  function begin() { round = 0; stars = 0; done = false; pups = shuffle(B.map(function (_, i) { return i; })).slice(0, ROUNDS); paintRound(); }
  function choose(part, v) {
    if (done || lock || PARTS.indexOf(part) < 0) return;
    made[part] = v; paint();
    if (window.PuppySound) PuppySound.play("pop");
  }
  function serve() {
    if (done || lock || $("bkserve").disabled) return;
    var wrong = PARTS.filter(function (k) { return made[k] !== order[k]; });
    if (wrong.length) {
      missed = true;
      $("bkopts").querySelectorAll(".bkrow").forEach(function (r) { r.classList.toggle("bkwrong", wrong.indexOf(r.dataset.part) >= 0); });
      var nm = { frost: "the frosting colour", top: "the topping", candles: "the candles" };
      setNote("Almost! Look again at " + wrong.map(function (k) { return nm[k]; }).join(" and ") + " 👀", "coloops");
      if (window.PuppySound) PuppySound.play("oops");
      return wrong;
    }
    lock = true; if (!missed) stars++;
    var p = B[pups[round]], line = "Yummy! " + words(order) + ". Thank you!";
    $("bkpup").classList.add("bkwig");
    setNote((missed ? "You got it! " : "⭐ ") + line, "colyay"); speak(line);
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", p); }
    round++;
    setTimeout(function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paintRound(); }, window.PuppyBakeFast ? 0 : 2200);
    return [];
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("bkbuild").hidden = true; $("bkagain").hidden = false;
    $("bkq").textContent = "Bakery closed! 🥰"; $("bkpup").innerHTML = ""; $("bkorder").innerHTML = "";
    var msg = "You baked " + ROUNDS + " pupcakes and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Master baker! 👩‍🍳" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "colyay");
    $("bkstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🧁 " + stars + "/" + ROUNDS + " bakery stars!");
    $("bkagain").focus({ preventScroll: true });
  }
  $("bkopts").addEventListener("click", function (e) { var t = e.target.closest(".bkc"); if (t) choose(t.dataset.part, Number(t.dataset.v)); });
  $("bkserve").onclick = serve;
  $("bakebtn").onclick = function () { st = load(); $("bkstars").textContent = ""; begin(); dlg.showModal(); };
  $("bkagain").onclick = function () { $("bkstars").textContent = ""; begin(); };
  $("bkclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("bakebtn").focus({ preventScroll: true }); });
  label();
  window.PuppyBakery = {
    current: function () { return done ? null : { round: round, order: JSON.parse(JSON.stringify(order)), made: JSON.parse(JSON.stringify(made)), pups: pups.slice() }; },
    choose: choose, serve: serve, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
