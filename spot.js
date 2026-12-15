/* 👀 Spot the Change: the same pup is drawn twice, but one thing changed in the second picture
   (its collar colour, its bow, its ears, its tongue or its fur colour). Tap what changed from three
   big buttons (or press 1–3). Eight rounds; first-try answers earn a ⭐ and the best stars are
   saved in localStorage (puppyPals.spot). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.spot", ROUNDS = 8;
  var KINDS = {
    collar: { icon: "📿", word: "Collar", said: "the collar colour" },
    bow: { icon: "🎀", word: "Bow", said: "the bow" },
    ears: { icon: "👂", word: "Ears", said: "the ears" },
    tongue: { icon: "👅", word: "Tongue", said: "its tongue (it's sticking it out!)" },
    fur: { icon: "🎨", word: "Fur", said: "the fur colour" }
  };
  var ORDER = ["collar", "bow", "ears", "tongue", "fur"];
  var COLS = ["#ff7aa8", "#4fa3ff", "#ffd23f", "#5cc96b", "#b07cff", "#ff8a3d"];
  var FURS = ["#f4f1ea", "#3b2b25", "#e3a35a", "#9a9a9a", "#b8562e", "#f2d8a7"];
  var st = load(), dlg = $("spotpups"), round = 0, stars = 0, missed = false, done = true, forced = null, busy = false;
  var cur = null, used = [];

  function load() {
    var raw; try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    var out = { games: 0, best: 0 };
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      var g = Math.floor(Number(raw.games)), b = Math.floor(Number(raw.best));
      if (g > 0 && g < 1e6) out.games = g;
      if (b > 0 && b <= ROUNDS) out.best = b;
    }
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function label() {
    var el = $("spotbest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " eagle eyes!" : "") : "";
  }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
  function far(a, b) { var x = rgb(a), y = rgb(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]); }
  function look(b) { return JSON.parse(JSON.stringify(b.look || {})); }
  function coatBase(b) { return (b.look && b.look.coat && b.look.coat.base) || "#d9a066"; }
  // which changes are clearly visible on this pup
  function canDo(b, kind) {
    var L = b.look || {};
    if (kind === "tongue") return !L.tongue;
    if (kind === "ears") return L.ears !== "none";
    return true;
  }
  // a copy of the pup with one thing changed
  function changed(b, kind) {
    var L = look(b), has = L.collar === undefined ? "#ff7aa8" : L.collar, c;
    if (kind === "collar") {
      c = COLS.filter(function (x) { return !has || far(x, has) > 200; });
      L.collar = c[rnd(c.length)];
    } else if (kind === "bow") {
      L.bow = L.bow ? null : COLS[rnd(COLS.length)];
    } else if (kind === "ears") {
      L.ears = /^(pointy|huge|bat|butterfly)$/.test(L.ears || "floppy") ? "floppy" : "pointy";
      L.earSize = 1;
    } else if (kind === "tongue") {
      L.tongue = true;
    } else if (kind === "fur") {
      var base = coatBase(b);
      c = FURS.filter(function (x) { return far(x, base) > 260; });
      var f = c[rnd(c.length)];
      L.coat = L.coat || {};
      L.coat.base = f; L.coat.head = null; L.coat.body = null;
    }
    return { id: b.id, name: b.name, look: L };
  }
  function art(b, tag) { return DogArt.svg(b, { id: "sp-" + round + "-" + tag, title: false }); }
  function say(msg) { $("splive").textContent = msg; }
  function setNote(msg, cls) { var n = $("spnote"); n.textContent = msg; n.className = "spnote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "👀" : "⚪";
    $("spprog").textContent = s;
  }
  function paintRound() {
    missed = false; busy = false;
    var kind = ORDER[round % ORDER.length], pup, tries = 0;
    if (round >= ORDER.length) kind = ORDER[rnd(ORDER.length)];
    do { pup = B[rnd(B.length)]; tries++; } while ((used.indexOf(pup.id) >= 0 || !canDo(pup, kind)) && tries < 200);
    used.push(pup.id);
    var others = shuffle(ORDER.filter(function (k) { return k !== kind; })).slice(0, 2);
    var opts = shuffle([kind].concat(others));
    cur = { pup: pup.id, kind: kind, opts: opts };
    $("spa").innerHTML = art(pup, "a");
    $("spb").innerHTML = art(changed(pup, kind), "b");
    $("spb").classList.remove("spyay");
    $("spopts").innerHTML = opts.map(function (k, i) {
      return '<button type="button" class="spopt" data-k="' + k + '"><span class="spkey" aria-hidden="true">' + (i + 1) + '</span><span class="spicon" aria-hidden="true">' + KINDS[k].icon + "</span>" + KINDS[k].word + "</button>";
    }).join("");
    $("spopts").hidden = false; $("spagain").hidden = true; $("sppics").hidden = false;
    setNote((round === 0 ? "Look closely! " : "") + pup.name + " changed one thing. What is different?");
    progress();
  }
  function begin() { round = 0; stars = 0; used = []; done = false; paintRound(); }
  function pick(k) {
    if (done || busy || !cur) return;
    var btn = $("spopts").querySelector('.spopt[data-k="' + k + '"]');
    if (!btn || btn.disabled) return;
    var name = B.filter(function (b) { return b.id === cur.pup; })[0].name;
    if (k !== cur.kind) {
      missed = true; btn.disabled = true; btn.classList.add("spno");
      setNote("Not the " + KINDS[k].word.toLowerCase() + ". Look again!", "spoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    busy = true; btn.classList.add("spright");
    if (!missed) stars++;
    $("spb").classList.remove("spyay"); void $("spb").offsetWidth; $("spb").classList.add("spyay");
    setNote((missed ? "Yes! " : "Eagle eyes! ⭐ ") + name + " changed " + KINDS[k].said + ".", "spyes");
    if (window.PuppySound) PuppySound.play("yay");
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      if (round >= ROUNDS) finish(); else paintRound();
    }, window.PuppySpotFast ? 0 : 1500);
  }
  function finish() {
    done = true; cur = null; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("spopts").hidden = true; $("sppics").hidden = true; $("spagain").hidden = false;
    var msg = "You spotted " + ROUNDS + " changes and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Eagle eyes! 🦅" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("spstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    setNote(msg, "spyes");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("👀 " + stars + "/" + ROUNDS + " spot-the-change stars!");
    $("spagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("spopts").querySelector(".spopt:not(:disabled)"); if (f) f.focus({ preventScroll: true }); }

  $("spopts").addEventListener("click", function (e) { var t = e.target.closest(".spopt"); if (t) pick(t.dataset.k); });
  $("spotbtn").onclick = function () { st = load(); $("spstars").textContent = ""; begin(); dlg.showModal(); focusFirst(); };
  $("spagain").onclick = function () { $("spstars").textContent = ""; begin(); focusFirst(); };
  $("spclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; $("spotbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[1-3]$/.test(e.key) || !cur) return;
    e.preventDefault(); pick(cur.opts[Number(e.key) - 1]);
  });
  label();
  window.PuppySpot = {
    current: function () { return done || !cur ? null : { round: round, pup: cur.pup, kind: cur.kind, opts: cur.opts.slice() }; },
    pick: pick, changed: changed, kinds: ORDER.slice(), get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
