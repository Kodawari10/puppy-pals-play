/* 🔢 Count the Pups: a counting game for little ones.
   Pups tumble into the meadow; tap each pup to count it out loud (1, 2, 3…), then pick how many there are.
   Six rounds that grow from 1–4 pups up to 10. Stars for first-try answers; best stars saved in localStorage (puppyPals.count). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.count", ROUNDS = 6;
  var WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  var RANGE = [[1, 4], [1, 4], [3, 7], [3, 7], [5, 10], [5, 10]];
  var st = load(), dlg = $("countpups"), round = 0, target = 0, tapped = 0, stars = 0, missed = false, done = true, forced = null, pups = [], opts = [];

  function load() {
    var raw; try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    var out = { games: 0, best: 0, counted: 0 };
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      var g = Math.floor(Number(raw.games)), b = Math.floor(Number(raw.best)), c = Math.floor(Number(raw.counted));
      if (g > 0 && g < 1e6) out.games = g;
      if (b > 0 && b <= ROUNDS) out.best = b;
      if (c > 0 && c < 1e7) out.counted = c;
    }
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function label() {
    var el = $("countbest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " super counter!" : "") : "";
  }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function say(msg) { $("cntlive").textContent = msg; }
  function speak(word) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyCountQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(word); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function setNote(msg, cls) { var n = $("cntnote"); n.textContent = msg; n.className = "cntnote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "🔢" : "⚪";
    $("cntprog").textContent = s;
  }
  function paintRound() {
    var r = RANGE[round]; target = r[0] + rnd(r[1] - r[0] + 1); tapped = 0; missed = false;
    // 12 meadow spots (4 x 3); each pup gets its own spot so none overlap
    var spots = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, target);
    var ids = shuffle(B.map(function (b) { return b.id; })).slice(0, target);
    pups = ids.map(function (id, i) { return { id: id, spot: spots[i] }; });
    $("cntfield").innerHTML = pups.map(function (p, i) {
      var b = B.filter(function (x) { return x.id === p.id; })[0];
      var col = p.spot % 4, row = Math.floor(p.spot / 4), dx = rnd(9) - 4, dy = rnd(9) - 4;
      return '<button type="button" class="cntpup" data-i="' + i + '" style="left:calc(' + (col * 25 + 1) + '% + ' + dx + 'px);top:calc(' + (row * 33 + 1) + '% + ' + dy + 'px);animation-delay:' + (i * 0.07).toFixed(2) + 's" aria-label="' + b.name + ', not counted yet">' +
        '<span class="cntart" aria-hidden="true">' + DogArt.svg(b, { id: "cnt-" + round + "-" + i, title: false }) + '</span><span class="cntnum" aria-hidden="true"></span></button>';
    }).join("");
    // three answers: the right one and two neighbours, all between 1 and 10
    var set = [target], tries = 0;
    while (set.length < 3 && tries++ < 50) {
      var d = target + (rnd(2) ? 1 : -1) * (1 + rnd(2));
      if (d >= 1 && d <= 10 && set.indexOf(d) < 0) set.push(d);
    }
    for (var k = 1; set.length < 3 && k <= 10; k++) if (set.indexOf(k) < 0) set.push(k);
    opts = set.sort(function (a, b) { return a - b; });
    $("cntopts").innerHTML = opts.map(function (n) {
      return '<button type="button" class="cntopt" data-n="' + n + '" aria-label="' + n + ' pups">' + n + "</button>";
    }).join("");
    $("cntopts").hidden = false; $("cntagain").hidden = true;
    setNote("How many pups? Tap each pup to count, then pick a number!");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; paintRound(); }
  function tap(i) {
    if (done) return;
    var btn = $("cntfield").querySelector('.cntpup[data-i="' + i + '"]'); if (!btn || btn.classList.contains("cntdone")) return;
    tapped++;
    btn.classList.add("cntdone");
    btn.querySelector(".cntnum").textContent = tapped;
    btn.setAttribute("aria-label", "Pup number " + tapped);
    var b = B.filter(function (x) { return x.id === pups[i].id; })[0];
    if (window.PuppySound) PuppySound.play("pop", b);
    speak(WORDS[tapped]);
    setNote(tapped === target ? tapped + "! That's every pup. How many is that?" : tapped + "…");
  }
  function pick(n) {
    if (done || opts.indexOf(n) < 0) return;
    var btn = $("cntopts").querySelector('.cntopt[data-n="' + n + '"]'); if (!btn || btn.disabled) return;
    if (n !== target) {
      missed = true; btn.disabled = true; btn.classList.add("cntno");
      setNote("Not " + n + ". Tap each pup and count along!", "cntoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    st.counted += target; save();
    $("cntopts").querySelectorAll(".cntopt").forEach(function (o) { o.disabled = true; });
    btn.classList.add("cntyes");
    $("cntfield").querySelectorAll(".cntpup").forEach(function (p) { p.classList.add("cntjump"); });
    setNote(WORDS[target].charAt(0).toUpperCase() + WORDS[target].slice(1) + " pups! " + (missed ? "You got it! 🐶" : "Yes! ⭐"), "cntyay");
    speak(WORDS[target] + " pups!");
    if (window.PuppySound) PuppySound.play("yay");
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      if (round >= ROUNDS) finish(); else paintRound();
    }, window.PuppyCountFast ? 0 : 1300);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("cntopts").hidden = true; $("cntagain").hidden = false;
    var msg = "You counted " + ROUNDS + " meadows and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Super counter! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("cntfield").innerHTML = '<p class="cntstars" aria-hidden="true">' + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + "</p>";
    setNote(msg, "cntyay");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🔢 " + stars + "/" + ROUNDS + " counting stars!");
    $("cntagain").focus({ preventScroll: true });
  }

  $("cntfield").addEventListener("click", function (e) { var t = e.target.closest(".cntpup"); if (t) tap(Number(t.dataset.i)); });
  $("cntopts").addEventListener("click", function (e) { var t = e.target.closest(".cntopt"); if (t) pick(Number(t.dataset.n)); });
  $("countbtn").onclick = function () { st = load(); begin(); dlg.showModal(); var f = $("cntfield").querySelector(".cntpup"); if (f) f.focus({ preventScroll: true }); };
  $("cntagain").onclick = function () { begin(); };
  $("cntclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("countbtn").focus({ preventScroll: true }); });
  // keys: a digit picks that answer (0 means 10)
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[0-9]$/.test(e.key)) return;
    e.preventDefault(); pick(e.key === "0" ? 10 : Number(e.key));
  });
  label();
  window.PuppyCount = {
    current: function () { return done ? null : { round: round, target: target, tapped: tapped, opts: opts.slice() }; },
    tap: tap, pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
