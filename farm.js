/* 🐮 Who says that? (Farm Friends): the pup visits a farm. An animal sound word appears and is read aloud
   (Moo! Baa! Oink! ...); tap the animal that makes it among three big emoji animals. Six rounds, stars for
   first-try answers; best saved in puppyPals.farm. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.farm", ROUNDS = 6, N = 3;
  var ANIMALS = [
    { id: "cow", e: "🐄", name: "cow", says: "Moo" },
    { id: "sheep", e: "🐑", name: "sheep", says: "Baa" },
    { id: "pig", e: "🐷", name: "pig", says: "Oink" },
    { id: "duck", e: "🦆", name: "duck", says: "Quack" },
    { id: "hen", e: "🐔", name: "chicken", says: "Cluck" },
    { id: "horse", e: "🐴", name: "horse", says: "Neigh" },
    { id: "cat", e: "🐱", name: "cat", says: "Meow" },
    { id: "owl", e: "🦉", name: "owl", says: "Hoot" }
  ];
  var st = load(), dlg = $("farmpup"), round = 0, order = [], ans = 0, opts = [], stars = 0, missed = false, done = true, forced = null, pup = null;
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
  function label() { var el = $("ffbest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyFarmQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.9; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function setNote(msg, cls) { var n = $("ffnote"); n.textContent = msg; n.className = "colnote" + (cls ? " " + cls : ""); $("fflive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🌾" : i === round && !done ? "🐮" : "⚪"; $("ffprog").textContent = s; }
  function target() { return ANIMALS[order[round]]; }
  function saySound() { if (done) return; var t = target(); speak(t.says + "! " + t.says + "! Who says " + t.says + "?"); var w = $("ffword"); w.classList.remove("ffsay"); void w.offsetWidth; w.classList.add("ffsay"); }
  function paintRound() {
    missed = false;
    var t = target();
    var pool = shuffle(ANIMALS.map(function (_, i) { return i; }).filter(function (i) { return i !== order[round]; }));
    opts = shuffle([order[round]].concat(pool.slice(0, N - 1))); ans = opts.indexOf(order[round]);
    $("ffq").textContent = "Who says…";
    $("ffword").textContent = t.says + "!";
    $("ffword").setAttribute("aria-label", t.says + "! Tap to hear it again");
    $("ffopts").innerHTML = opts.map(function (a, i) {
      var an = ANIMALS[a];
      return '<button type="button" class="ffopt" data-i="' + i + '" aria-label="Animal ' + (i + 1) + '"><span class="colkey" aria-hidden="true">' + (i + 1) + '</span><span class="ffemoji" aria-hidden="true">' + an.e + '</span><span class="colword ffname" aria-hidden="true">' + an.name + '</span></button>';
    }).join("");
    $("ffagain").hidden = true; $("ffopts").hidden = false; $("ffword").hidden = false;
    setNote("Listen! Tap the animal that says " + t.says + "!");
    progress();
    saySound();
  }
  function begin() {
    round = 0; stars = 0; done = false;
    order = shuffle(ANIMALS.map(function (_, i) { return i; })).slice(0, ROUNDS);
    pup = B[rnd(B.length)];
    $("ffpup").innerHTML = DogArt.svg(pup, { id: "ff-pup", title: false });
    $("ffstars").textContent = "";
    paintRound();
  }
  function pick(i) {
    if (done) return;
    var btn = $("ffopts").querySelector('.ffopt[data-i="' + i + '"]'); if (!btn || btn.disabled) return;
    var t = target();
    if (i !== ans) {
      missed = true; btn.disabled = true; btn.classList.add("colno", "ffno");
      setNote("Hmm, the " + ANIMALS[opts[i]].name + " doesn't say " + t.says + "! Listen again and try another friend.", "coloops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("ffopts").querySelectorAll(".ffopt").forEach(function (c) { c.disabled = true; });
    btn.classList.add("colyes", "ffyes");
    var line = "Yes! The " + t.name + " says " + t.says + "!";
    setNote((missed ? "You got it! " : "⭐ ") + line, "colyay");
    speak(line);
    if (window.PuppySound) { PuppySound.play("yay"); if (pup) PuppySound.play("bark", pup); }
    round++;
    setTimeout(function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paintRound(); }, window.PuppyFarmFast ? 0 : 1800);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("ffopts").hidden = true; $("ffopts").innerHTML = ""; $("ffagain").hidden = false; $("ffword").hidden = true;
    $("ffq").textContent = "All done! 🥰";
    var msg = "You met " + ROUNDS + " farm friends and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Farm superstar! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "colyay");
    speak(msg.replace(/[⭐🌟🥰]/g, ""));
    $("ffstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🐮 " + stars + "/" + ROUNDS + " farm stars!");
    $("ffagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("ffopts").querySelector(".ffopt"); if (f) f.focus({ preventScroll: true }); }
  $("ffopts").addEventListener("click", function (e) { var t = e.target.closest(".ffopt"); if (t) pick(Number(t.dataset.i)); });
  $("ffword").onclick = saySound;
  $("ffbtn").onclick = function () { st = load(); begin(); dlg.showModal(); focusFirst(); };
  $("ffagain").onclick = function () { begin(); focusFirst(); };
  $("ffclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("ffbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[123]$/.test(e.key)) { e.preventDefault(); pick(Number(e.key) - 1); }
    else if ((e.key === "r" || e.key === "R") && !done) { e.preventDefault(); saySound(); }
  });
  label();
  window.PuppyFarm = {
    current: function () { return done ? null : { round: round, answer: ans, animal: target().id, says: target().says, opts: opts.map(function (a) { return ANIMALS[a].id; }), order: order.slice() }; },
    pick: pick, say: saySound, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS,
    animals: function () { return ANIMALS.map(function (a) { return { id: a.id, says: a.says }; }); }
  };
})();
