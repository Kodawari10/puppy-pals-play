/* 🔁 Pup Patterns: "what comes next?" for little ones.
   A row of pups lines up in a repeating pattern (AB, AAB, ABB, ABC, AABB…) with a ? at the end.
   Pick the pup that comes next from three choices; the whole row then does a bouncy pattern dance.
   Eight rounds that grow trickier. Stars for first-try answers; best stars saved in localStorage (puppyPals.pattern). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.pattern", ROUNDS = 8;
  // pattern units by round: letters are pup slots (0 = A, 1 = B, 2 = C)
  var UNITS = [[0, 1], [0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2], [0, 0, 1], [0, 1, 2], [0, 0, 1, 1]];
  var NAMES = ["A", "B", "C"];
  var st = load(), dlg = $("patternpups"), round = 0, stars = 0, missed = false, done = true, forced = null;
  var cast = [], row = [], answer = null, opts = [];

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
    var el = $("patternbest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " pattern pro!" : "") : "";
  }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function byId(id) { return B.filter(function (x) { return x.id === id; })[0]; }
  function look(b) { var l = b.look || {}; return { ears: l.ears || "floppy", coat: ((l.coat || {}).base || "").toLowerCase() }; }
  // pups that are easy to tell apart: different coat colour and different ears
  function pickPups(n) {
    var pool = shuffle(B.slice()), out = [];
    for (var i = 0; i < pool.length && out.length < n; i++) {
      var L = look(pool[i]);
      if (out.every(function (o) { var M = look(o); return M.coat !== L.coat && M.ears !== L.ears; })) out.push(pool[i]);
    }
    for (var k = 0; out.length < n && k < pool.length; k++) if (out.indexOf(pool[k]) < 0) out.push(pool[k]);
    return out;
  }
  function art(b, tag) { return DogArt.svg(b, { id: "pat-" + round + "-" + tag, title: false }); }
  function say(msg) { $("patlive").textContent = msg; }
  function setNote(msg, cls) { var n = $("patnote"); n.textContent = msg; n.className = "patnote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "🔁" : "⚪";
    $("patprog").textContent = s;
  }
  function paintRound() {
    var unit = UNITS[round], kinds = Math.max.apply(null, unit) + 1, show = Math.max(5, unit.length + 2);
    missed = false;
    var picked = pickPups(kinds + 1);
    cast = picked.slice(0, kinds);
    var extra = picked[kinds];
    row = []; for (var i = 0; i < show; i++) row.push(unit[i % unit.length]);
    answer = unit[show % unit.length];
    $("patrow").innerHTML = row.map(function (k, i) {
      return '<span class="patcell" data-k="' + k + '" style="animation-delay:' + (i * 0.08).toFixed(2) + 's">' + art(cast[k], "r" + i) + "</span>";
    }).join("") + '<span class="patcell patq" id="patq" aria-hidden="true">?</span>';
    $("patrow").setAttribute("aria-label", "Pattern: " + row.map(function (k) { return cast[k].name; }).join(", ") + ", and then what?");
    // three choices: every pup in the pattern, plus a new pup if there are only two kinds
    var choices = cast.map(function (b, k) { return { b: b, k: k }; });
    if (choices.length < 3) choices.push({ b: extra, k: -1 });
    opts = shuffle(choices).slice(0, 3);
    if (!opts.some(function (o) { return o.k === answer; })) opts[0] = choices.filter(function (o) { return o.k === answer; })[0];
    $("patopts").innerHTML = opts.map(function (o, i) {
      return '<button type="button" class="patopt" data-i="' + i + '" aria-label="' + (i + 1) + ": " + o.b.name + '"><span class="patkey" aria-hidden="true">' + (i + 1) + "</span>" + art(o.b, "o" + i) + "</button>";
    }).join("");
    $("patopts").hidden = false; $("patagain").hidden = true;
    setNote(round === 0 ? "Look at the pups in a row. Who comes next?" : "Who comes next?");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; paintRound(); }
  function dance() {
    var cells = $("patrow").querySelectorAll(".patcell");
    cells.forEach(function (c, i) {
      c.classList.remove("patbop");
      c.style.animationDelay = (i * 0.12).toFixed(2) + "s";
      void c.offsetWidth; c.classList.add("patbop");
    });
  }
  function pick(i) {
    if (done) return;
    var o = opts[i], btn = $("patopts").querySelector('.patopt[data-i="' + i + '"]');
    if (!o || !btn || btn.disabled) return;
    if (o.k !== answer) {
      missed = true; btn.disabled = true; btn.classList.add("patno");
      setNote("Not " + o.b.name + ". Say the pattern out loud and try again!", "patoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("patopts").querySelectorAll(".patopt").forEach(function (x) { x.disabled = true; });
    btn.classList.add("patyes");
    var q = $("patq"); q.classList.remove("patq"); q.classList.add("patfill"); q.dataset.k = answer; q.innerHTML = art(o.b, "a"); q.removeAttribute("id");
    var letters = row.concat([answer]).map(function (k) { return NAMES[k]; }).join(" ");
    setNote((missed ? "You got it! " : "Yes! ⭐ ") + o.b.name + " comes next. " + letters + "!", "patyay");
    if (window.PuppySound) PuppySound.play("yay", o.b);
    dance();
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      if (round >= ROUNDS) finish(); else paintRound();
    }, window.PuppyPatternFast ? 0 : 1700);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("patopts").hidden = true; $("patagain").hidden = false;
    var msg = "You finished " + ROUNDS + " patterns and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Pattern pro! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("patrow").innerHTML = '<p class="patstars" aria-hidden="true">' + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + "</p>";
    $("patrow").setAttribute("aria-label", stars + " stars");
    setNote(msg, "patyay");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🔁 " + stars + "/" + ROUNDS + " pattern stars!");
    $("patagain").focus({ preventScroll: true });
  }

  $("patopts").addEventListener("click", function (e) { var t = e.target.closest(".patopt"); if (t) pick(Number(t.dataset.i)); });
  $("patternbtn").onclick = function () { st = load(); begin(); dlg.showModal(); var f = $("patopts").querySelector(".patopt"); if (f) f.focus({ preventScroll: true }); };
  $("patagain").onclick = function () { begin(); var f = $("patopts").querySelector(".patopt"); if (f) f.focus({ preventScroll: true }); };
  $("patclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; $("patternbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[1-3]$/.test(e.key)) return;
    e.preventDefault(); pick(Number(e.key) - 1);
  });
  label();
  window.PuppyPattern = {
    current: function () {
      if (done) return null;
      var ri = -1; opts.forEach(function (o, i) { if (o.k === answer) ri = i; });
      return { round: round, row: row.slice(), answer: answer, right: ri, opts: opts.map(function (o) { return o.b.id; }), cast: cast.map(function (b) { return b.id; }) };
    },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
