/* 🎨 Pup Colors: a first game about colour words.
   A pup wants to play with one ball: "Can you find the RED ball?" Three balls in different colours; tap the right one.
   Six rounds, stars for first-try answers; best saved in localStorage (puppyPals.colors). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.colors", ROUNDS = 6, N = 3;
  var COLORS = [
    { w: "red", h: "#e8414a" }, { w: "blue", h: "#3a7be0" }, { w: "yellow", h: "#ffd23f" }, { w: "green", h: "#3fb85a" },
    { w: "orange", h: "#ff8a2a" }, { w: "purple", h: "#9156d6" }, { w: "pink", h: "#ff7fbf" }, { w: "brown", h: "#8a5a32" }
  ];
  var st = load(), dlg = $("colorpup"), round = 0, order = [], ans = 0, opts = [], stars = 0, missed = false, done = true, forced = null, pup = null;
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
  function label() { var el = $("colbest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyColQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function nm(p) { var n = window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(p.id) : ""; return n || p.name; }
  function ball(h) { return '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="' + h + '" stroke="#0003" stroke-width="2"/><path d="M8 26q22 10 44 0" fill="none" stroke="#fff8" stroke-width="4"/><circle cx="21" cy="19" r="6" fill="#fff7"/></svg>'; }
  function setNote(msg, cls) { var n = $("colnote"); n.textContent = msg; n.className = "colnote" + (cls ? " " + cls : ""); $("collive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "🎨" : "⚪"; $("colprog").textContent = s; }
  function paintRound() {
    missed = false;
    var target = order[round], others = shuffle(COLORS.map(function (_, i) { return i; }).filter(function (i) { return i !== target; })).slice(0, N - 1);
    opts = shuffle([target].concat(others)); ans = opts.indexOf(target);
    pup = B[rnd(B.length)];
    var word = COLORS[target].w;
    $("colq").innerHTML = "Can you find the <b>" + word.toUpperCase() + "</b> ball?";
    $("colpup").innerHTML = DogArt.svg(pup, { id: "col-" + round, title: false });
    $("colballs").innerHTML = opts.map(function (c, i) {
      return '<button type="button" class="colball" data-i="' + i + '" aria-label="Ball ' + (i + 1) + '"><span class="colkey" aria-hidden="true">' + (i + 1) + '</span>' + ball(COLORS[c].h) + '<span class="colword" aria-hidden="true"></span></button>';
    }).join("");
    $("colagain").hidden = true; $("colballs").hidden = false;
    setNote(nm(pup) + " wants the " + word + " ball. Tap it!");
    speak("Find the " + word + " ball!");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; order = shuffle(COLORS.map(function (_, i) { return i; })).slice(0, ROUNDS); paintRound(); }
  function pick(i) {
    if (done) return;
    var btn = $("colballs").querySelector('.colball[data-i="' + i + '"]'); if (!btn || btn.disabled) return;
    var word = COLORS[opts[ans]].w;
    if (i !== ans) {
      missed = true; btn.disabled = true; btn.classList.add("colno");
      btn.querySelector(".colword").textContent = COLORS[opts[i]].w;
      setNote("That one is " + COLORS[opts[i]].w + ". Find the " + word + " ball!", "coloops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("colballs").querySelectorAll(".colball").forEach(function (c, k) { c.disabled = true; c.querySelector(".colword").textContent = COLORS[opts[k]].w; });
    btn.classList.add("colyes");
    var line = "Yes, " + word + "! " + nm(pup) + " loves it!";
    setNote((missed ? "You got it! " : "⭐ ") + line, "colyay");
    speak(line);
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", pup); }
    round++;
    setTimeout(function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paintRound(); }, window.PuppyColFast ? 0 : 1800);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("colballs").hidden = true; $("colballs").innerHTML = ""; $("colagain").hidden = false;
    $("colq").textContent = "All done! 🥰";
    var msg = "You found " + ROUNDS + " colours and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Rainbow champ! 🌈" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "colyay");
    $("colstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🎨 " + stars + "/" + ROUNDS + " colour stars!");
    $("colagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("colballs").querySelector(".colball"); if (f) f.focus({ preventScroll: true }); }
  $("colballs").addEventListener("click", function (e) { var t = e.target.closest(".colball"); if (t) pick(Number(t.dataset.i)); });
  $("colbtn").onclick = function () { st = load(); $("colstars").textContent = ""; begin(); dlg.showModal(); focusFirst(); };
  $("colagain").onclick = function () { $("colstars").textContent = ""; begin(); focusFirst(); };
  $("colclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("colbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[123]$/.test(e.key)) return;
    e.preventDefault(); pick(Number(e.key) - 1);
  });
  label();
  window.PuppyColors = {
    current: function () { return done ? null : { round: round, answer: ans, word: COLORS[opts[ans]].w, order: order.slice() }; },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS, colors: COLORS.length
  };
})();
