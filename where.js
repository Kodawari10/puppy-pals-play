/* 📍 Where's the Pup?: a first game about position words.
   A pup hides around a box or a little table. Is it ON, UNDER, NEXT TO, IN, BEHIND or IN FRONT OF it? Pick the right words.
   Six rounds (every word once per game). Stars for first-try answers; best stars saved in localStorage (puppyPals.where). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.where", ROUNDS = 6;
  var WORDS = {
    on: { icon: "⬆️", word: "on" }, under: { icon: "⬇️", word: "under" }, next: { icon: "↔️", word: "next to" },
    "in": { icon: "📦", word: "in" }, behind: { icon: "🙈", word: "behind" }, front: { icon: "👀", word: "in front of" }
  };
  var ALL = ["on", "under", "next", "in", "behind", "front"];
  // where the pup sits on a 300x200 stage: left/top/size in %, z: 0 behind everything, 2 between back and front, 4 in front of everything
  var SPOTS = {
    box: {
      on: { l: 35, t: 6, s: 30, z: 4 }, "in": { l: 35, t: 19, s: 30, z: 2 }, behind: { l: 52, t: 27, s: 26, z: 0 },
      front: { l: 37, t: 47, s: 33, z: 4 }, next: { l: 69, t: 49, s: 30, z: 4 }
    },
    table: {
      on: { l: 35, t: 2, s: 30, z: 4 }, under: { l: 36, t: 52, s: 28, z: 2 }, next: { l: 72, t: 49, s: 30, z: 4 }
    }
  };
  var THING = { box: "the box", table: "the table" };
  var BACK = {
    box: '<svg viewBox="0 0 300 200" aria-hidden="true"><polygon points="110,106 96,74 110,70 128,104" fill="#d39a5c" stroke="#a8713c" stroke-width="2"/><polygon points="190,106 204,74 190,70 172,104" fill="#d39a5c" stroke="#a8713c" stroke-width="2"/><rect x="106" y="100" width="88" height="14" rx="3" fill="#7a4a22"/></svg>',
    table: '<svg viewBox="0 0 300 200" aria-hidden="true"></svg>'
  };
  var LID = '<svg viewBox="0 0 300 200" aria-hidden="true"><rect x="101" y="102" width="98" height="12" rx="3" fill="#c98a4b" stroke="#a8713c" stroke-width="2"/></svg>';
  var FRONT = {
    box: '<svg viewBox="0 0 300 200" aria-hidden="true"><rect x="105" y="110" width="90" height="80" rx="4" fill="#e0a868" stroke="#a8713c" stroke-width="3"/><polygon points="105,110 84,128 98,134 105,118" fill="#d39a5c" stroke="#a8713c" stroke-width="2"/><polygon points="195,110 216,128 202,134 195,118" fill="#d39a5c" stroke="#a8713c" stroke-width="2"/><rect x="140" y="110" width="20" height="80" fill="#f3d39b" opacity=".7"/><text x="150" y="168" font-size="26" text-anchor="middle">🐾</text></svg>',
    table: '<svg viewBox="0 0 300 200" aria-hidden="true"><rect x="78" y="94" width="144" height="12" rx="5" fill="#ff9fbf" stroke="#d9668f" stroke-width="3"/><rect x="88" y="104" width="9" height="86" rx="3" fill="#d9668f"/><rect x="203" y="104" width="9" height="86" rx="3" fill="#d9668f"/></svg>'
  };
  var st = load(), dlg = $("wherepup"), round = 0, order = [], ans = "", thing = "box", stars = 0, missed = false, done = true, forced = null, opts = [], pup = null, used = [];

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
    var el = $("wherebest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " super finder!" : "") : "";
  }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function say(msg) { $("wplive").textContent = msg; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyWhereQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function nm(p) { var n = window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(p.id) : ""; return n || p.name; }
  function setNote(msg, cls) { var n = $("wpnote"); n.textContent = msg; n.className = "wpnote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "📍" : "⚪";
    $("wpprog").textContent = s;
  }
  function sentence(blank) { return nm(pup) + " is " + (blank ? "___" : WORDS[ans].word) + " " + THING[thing] + "."; }
  function paintRound() {
    ans = order[round]; missed = false;
    thing = ans === "under" ? "table" : ans === "in" || ans === "behind" || ans === "front" ? "box" : (rnd(2) ? "table" : "box");
    var pool = B.filter(function (x) { return used.indexOf(x.id) < 0; }); if (!pool.length) pool = B;
    pup = pool[rnd(pool.length)]; used.push(pup.id);
    var sp = SPOTS[thing][ans];
    $("wpstage").className = "wpstage wp-" + thing + " wp-" + ans;
    $("wpstage").innerHTML = '<div class="wpback">' + (thing === "box" && ans === "on" ? LID : BACK[thing]) + '</div><div class="wpfront">' + FRONT[thing] + "</div>" +
      '<div class="wppup" style="left:' + sp.l + "%;top:" + sp.t + "%;width:" + sp.s + "%;z-index:" + sp.z + '">' + DogArt.svg(pup, { id: "wp-" + round, title: false }) + "</div>";
    $("wpstage").setAttribute("aria-label", "A picture of " + nm(pup) + " and " + THING[thing] + ".");
    $("wpq").textContent = "Where is " + nm(pup) + "?";
    $("wpsent").textContent = sentence(true);
    var others = shuffle(ALL.filter(function (k) { return k !== ans && !(thing === "table" && k === "in"); })).slice(0, 2);
    opts = shuffle([ans].concat(others));
    $("wpopts").innerHTML = opts.map(function (k, i) {
      return '<button type="button" class="wpopt" data-k="' + k + '"><span class="wpkey" aria-hidden="true">' + (i + 1) + '</span><span aria-hidden="true">' + WORDS[k].icon + "</span> " + WORDS[k].word + "</button>";
    }).join("");
    $("wpopts").hidden = false; $("wpagain").hidden = true;
    setNote("Look at the picture. Where is the pup hiding?");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; used = []; order = shuffle(ALL.slice()); paintRound(); }
  function pick(k) {
    if (done || opts.indexOf(k) < 0) return;
    var btn = $("wpopts").querySelector('.wpopt[data-k="' + k + '"]'); if (!btn || btn.disabled) return;
    if (k !== ans) {
      missed = true; btn.disabled = true; btn.classList.add("wpno");
      setNote("Not " + WORDS[k].word + ". Look again where the pup is!", "wpoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("wpopts").querySelectorAll(".wpopt").forEach(function (o) { o.disabled = true; });
    btn.classList.add("wpyes");
    $("wpsent").textContent = sentence(false);
    $("wpstage").classList.add("wpfound");
    setNote(sentence(false) + " " + (missed ? "You found it! 🐶" : "Yes! ⭐ Found you!"), "wpyay");
    speak(sentence(false));
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", pup); }
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      if (round >= ROUNDS) finish(); else paintRound();
    }, window.PuppyWhereFast ? 0 : 1700);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("wpopts").hidden = true; $("wpagain").hidden = false;
    $("wpq").textContent = "All found! 🥰"; $("wpsent").textContent = "";
    var msg = "You found " + ROUNDS + " hiding pups and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Super finder! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("wpstage").className = "wpstage wpdone";
    $("wpstage").innerHTML = '<p class="wpstars" aria-hidden="true">' + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + "</p>";
    setNote(msg, "wpyay");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("📍 " + stars + "/" + ROUNDS + " finder stars!");
    $("wpagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("wpopts").querySelector(".wpopt"); if (f) f.focus({ preventScroll: true }); }

  $("wpopts").addEventListener("click", function (e) { var t = e.target.closest(".wpopt"); if (t) pick(t.dataset.k); });
  $("wherebtn").onclick = function () { st = load(); begin(); dlg.showModal(); focusFirst(); };
  $("wpagain").onclick = function () { begin(); focusFirst(); };
  $("wpclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("wherebtn").focus({ preventScroll: true }); });
  // keys 1–3 pick that answer
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[1-3]$/.test(e.key)) return;
    e.preventDefault(); var k = opts[Number(e.key) - 1]; if (k) pick(k);
  });
  label();
  window.PuppyWhere = {
    current: function () { return done ? null : { round: round, answer: ans, thing: thing, opts: opts.slice(), pup: pup && pup.id, order: order.slice() }; },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS, words: ALL.slice()
  };
})();
