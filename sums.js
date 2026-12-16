/* 🦴 Bone Sums: a first adding game for little ones.
   A pup has some bones and a friend brings a few more. Tap the bones to count them all (1, 2, 3…), then pick how many bones there are now.
   Six rounds that grow from totals up to 5, then 7, then 10. Stars for first-try answers; best stars saved in localStorage (puppyPals.sums). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.sums", ROUNDS = 6;
  var WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  var MIN = [2, 2, 3, 4, 5, 6], MAX = [5, 5, 7, 7, 10, 10], PART = 6; // each group has at most 6 bones so it fits a small phone
  var st = load(), dlg = $("bonesums"), round = 0, a = 0, b = 0, tapped = 0, stars = 0, missed = false, done = true, forced = null, opts = [], pup = null, used = [];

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
  function label() {
    var el = $("sumsbest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " bone boss!" : "") : "";
  }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function say(msg) { $("smlive").textContent = msg; }
  function speak(word) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppySumsQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(word); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function nm(p) { var n = window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(p.id) : ""; return n || p.name; }
  function setNote(msg, cls) { var n = $("smnote"); n.textContent = msg; n.className = "smnote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "🦴" : "⚪";
    $("smprog").textContent = s;
  }
  function bones(n, start, grp) {
    var h = ""; for (var i = 0; i < n; i++) {
      h += '<button type="button" class="smbone ' + grp + '" data-i="' + (start + i) + '" style="animation-delay:' + ((start + i) * 0.06).toFixed(2) + 's" aria-label="Bone, not counted yet"><span aria-hidden="true">🦴</span><span class="smnum" aria-hidden="true"></span></button>';
    }
    return h;
  }
  function paintRound() {
    var total = MIN[round] + rnd(MAX[round] - MIN[round] + 1);
    var lo = Math.max(1, total - PART), hi = Math.min(PART, total - 1);
    a = lo + rnd(hi - lo + 1); b = total - a; tapped = 0; missed = false;
    var pool = B.filter(function (x) { return used.indexOf(x.id) < 0; }); if (!pool.length) pool = B;
    pup = pool[rnd(pool.length)]; used.push(pup.id);
    $("smpup").innerHTML = DogArt.svg(pup, { id: "sm-" + round, title: false });
    $("smpup").classList.remove("smhop");
    $("smstory").textContent = nm(pup) + " has " + a + " " + (a === 1 ? "bone" : "bones") + ". A friend brings " + b + " more!";
    $("smboard").innerHTML = '<div class="smgrp smga" role="group" aria-label="' + a + (a === 1 ? " bone" : " bones") + '">' + bones(a, 0, "sma") + "</div>" +
      '<span class="smop" aria-hidden="true">+</span><div class="smgrp smgb" role="group" aria-label="' + b + " more " + (b === 1 ? "bone" : "bones") + '">' + bones(b, a, "smb") + "</div>";
    $("smeq").textContent = a + " + " + b + " = ?";
    var set = [total], tries = 0;
    while (set.length < 3 && tries++ < 50) {
      var d = total + (rnd(2) ? 1 : -1) * (1 + rnd(2));
      if (d >= 1 && d <= 10 && set.indexOf(d) < 0) set.push(d);
    }
    for (var k = 1; set.length < 3 && k <= 10; k++) if (set.indexOf(k) < 0) set.push(k);
    opts = set.sort(function (x, y) { return x - y; });
    $("smopts").innerHTML = opts.map(function (n) {
      return '<button type="button" class="smopt" data-n="' + n + '" aria-label="' + n + ' bones">' + n + "</button>";
    }).join("");
    $("smopts").hidden = false; $("smagain").hidden = true;
    setNote("How many bones now? Tap the bones to count, then pick a number!");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; used = []; paintRound(); }
  function tap(i) {
    if (done) return;
    var btn = $("smboard").querySelector('.smbone[data-i="' + i + '"]'); if (!btn || btn.classList.contains("smdone")) return;
    tapped++;
    btn.classList.add("smdone");
    btn.querySelector(".smnum").textContent = tapped;
    btn.setAttribute("aria-label", "Bone number " + tapped);
    if (window.PuppySound) PuppySound.play("pop", pup);
    speak(WORDS[tapped]);
    setNote(tapped === a + b ? tapped + "! That's every bone. How many is that?" : tapped + "…");
  }
  function pick(n) {
    if (done || opts.indexOf(n) < 0) return;
    var btn = $("smopts").querySelector('.smopt[data-n="' + n + '"]'); if (!btn || btn.disabled) return;
    var total = a + b;
    if (n !== total) {
      missed = true; btn.disabled = true; btn.classList.add("smno");
      setNote("Not " + n + ". Count " + a + ", then keep counting the new bones!", "smoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("smopts").querySelectorAll(".smopt").forEach(function (o) { o.disabled = true; });
    btn.classList.add("smyes");
    $("smeq").textContent = a + " + " + b + " = " + total;
    $("smboard").classList.add("smeat");
    $("smpup").classList.add("smhop");
    setNote(a + " + " + b + " = " + total + "! " + (missed ? "Yum, you got it! 🐶" : "Yes! ⭐ Crunch crunch!"), "smyay");
    speak(WORDS[a] + " plus " + WORDS[b] + " is " + WORDS[total] + "!");
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", pup); }
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      $("smboard").classList.remove("smeat");
      if (round >= ROUNDS) finish(); else paintRound();
    }, window.PuppySumsFast ? 0 : 1500);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("smopts").hidden = true; $("smagain").hidden = false;
    $("smeq").textContent = "";
    $("smstory").textContent = "Every pup is full and happy! 🥰";
    var msg = "You added up " + ROUNDS + " bone snacks and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Bone boss! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("smboard").innerHTML = '<p class="smstars" aria-hidden="true">' + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + "</p>";
    setNote(msg, "smyay");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🦴 " + stars + "/" + ROUNDS + " adding stars!");
    $("smagain").focus({ preventScroll: true });
  }

  $("smboard").addEventListener("click", function (e) { var t = e.target.closest(".smbone"); if (t) tap(Number(t.dataset.i)); });
  $("smopts").addEventListener("click", function (e) { var t = e.target.closest(".smopt"); if (t) pick(Number(t.dataset.n)); });
  $("sumsbtn").onclick = function () { st = load(); begin(); dlg.showModal(); var f = $("smboard").querySelector(".smbone"); if (f) f.focus({ preventScroll: true }); };
  $("smagain").onclick = function () { begin(); var f = $("smboard").querySelector(".smbone"); if (f) f.focus({ preventScroll: true }); };
  $("smclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("sumsbtn").focus({ preventScroll: true }); });
  // keys: a digit picks that answer (0 means 10)
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[0-9]$/.test(e.key)) return;
    e.preventDefault(); pick(e.key === "0" ? 10 : Number(e.key));
  });
  label();
  window.PuppySums = {
    current: function () { return done ? null : { round: round, a: a, b: b, total: a + b, tapped: tapped, opts: opts.slice(), pup: pup && pup.id }; },
    tap: tap, pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
