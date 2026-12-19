/* 🔄 Pup Opposites: a first game about opposite words.
   The same pup is shown twice: big and small, awake and asleep, happy and sad, up and down, hot and cold, wet and dry, fast and slow.
   Pick the one that matches the word. Six rounds, stars for first-try answers; best saved in localStorage (puppyPals.opposite). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.opposite", ROUNDS = 6;
  // each pair: two words, each with a css class for its picture and a little badge
  var PAIRS = [
    [{ w: "big", c: "opbig", e: "" }, { w: "small", c: "opsmall", e: "" }],
    [{ w: "awake", c: "opawake", e: "☀️" }, { w: "asleep", c: "opasleep", e: "💤" }],
    [{ w: "happy", c: "ophappy", e: "😊" }, { w: "sad", c: "opsad", e: "😢" }],
    [{ w: "up", c: "opup", e: "⬆️" }, { w: "down", c: "opdown", e: "⬇️" }],
    [{ w: "hot", c: "ophot", e: "🔥" }, { w: "cold", c: "opcold", e: "❄️" }],
    [{ w: "wet", c: "opwet", e: "💧" }, { w: "dry", c: "opdry", e: "🌼" }],
    [{ w: "fast", c: "opfast", e: "💨" }, { w: "slow", c: "opslow", e: "🐢" }]
  ];
  var st = load(), dlg = $("opposite"), round = 0, order = [], ans = 0, pair = null, sides = [], stars = 0, missed = false, done = true, forced = null, pup = null, used = [];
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
  function label() { var el = $("oppbest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyOppQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function nm(p) { var n = window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(p.id) : ""; return n || p.name; }
  function setNote(msg, cls) { var n = $("opnote"); n.textContent = msg; n.className = "opnote" + (cls ? " " + cls : ""); $("oplive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "🔄" : "⚪"; $("opprog").textContent = s; }
  function paintRound() {
    pair = PAIRS[order[round]]; missed = false;
    sides = shuffle([0, 1]); ans = rnd(2); // ans: index into sides of the right card
    var pool = B.filter(function (x) { return used.indexOf(x.id) < 0; }); if (!pool.length) pool = B;
    pup = pool[rnd(pool.length)]; used.push(pup.id);
    var word = pair[sides[ans]].w;
    $("opq").innerHTML = "Which pup is <b>" + word.toUpperCase() + "</b>?";
    $("opcards").innerHTML = sides.map(function (s, i) {
      var o = pair[s];
      return '<button type="button" class="opcard ' + o.c + '" data-i="' + i + '" aria-label="Pup ' + (i + 1) + '"><span class="opkey" aria-hidden="true">' + (i + 1) + '</span><span class="opart">' + DogArt.svg(pup, { id: "op-" + round + "-" + i, title: false }) + '</span><span class="opbadge" aria-hidden="true">' + o.e + '</span><span class="opword" aria-hidden="true"></span></button>';
    }).join("");
    $("opagain").hidden = true; $("opcards").hidden = false;
    setNote("Look at both pictures of " + nm(pup) + ". Tap the " + word + " one!");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; used = []; order = shuffle(PAIRS.map(function (_, i) { return i; })).slice(0, ROUNDS); paintRound(); }
  function pick(i) {
    if (done) return;
    var btn = $("opcards").querySelector('.opcard[data-i="' + i + '"]'); if (!btn || btn.disabled) return;
    var word = pair[sides[ans]].w, other = pair[sides[1 - ans]].w;
    if (i !== ans) {
      missed = true; btn.disabled = true; btn.classList.add("opno");
      btn.querySelector(".opword").textContent = other;
      setNote("That pup is " + other + ". Find the " + word + " one!", "opoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("opcards").querySelectorAll(".opcard").forEach(function (c, k) { c.disabled = true; c.querySelector(".opword").textContent = pair[sides[k]].w; });
    btn.classList.add("opyes");
    var line = word.charAt(0).toUpperCase() + word.slice(1) + " is the opposite of " + other + "!";
    setNote((missed ? "You got it! " : "Yes! ⭐ ") + line, "opyay");
    speak(line);
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", pup); }
    round++;
    setTimeout(function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paintRound(); }, window.PuppyOppFast ? 0 : 1800);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("opcards").hidden = true; $("opagain").hidden = false;
    $("opq").textContent = "All done! 🥰";
    $("opcards").innerHTML = "";
    var msg = "You matched " + ROUNDS + " opposites and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Opposite champ! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "opyay");
    $("opstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🔄 " + stars + "/" + ROUNDS + " opposite stars!");
    $("opagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("opcards").querySelector(".opcard"); if (f) f.focus({ preventScroll: true }); }
  $("opcards").addEventListener("click", function (e) { var t = e.target.closest(".opcard"); if (t) pick(Number(t.dataset.i)); });
  $("oppbtn").onclick = function () { st = load(); $("opstars").textContent = ""; begin(); dlg.showModal(); focusFirst(); };
  $("opagain").onclick = function () { $("opstars").textContent = ""; begin(); focusFirst(); };
  $("opclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("oppbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[12]$/.test(e.key)) return;
    e.preventDefault(); pick(Number(e.key) - 1);
  });
  label();
  window.PuppyOpposite = {
    current: function () { return done ? null : { round: round, answer: ans, word: pair[sides[ans]].w, pup: pup && pup.id, order: order.slice() }; },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS, pairs: PAIRS.length
  };
})();
