/* 🐾 Shadow Match: a pup is shown in full colour; tap which of three dark shadows belongs to it.
   Shadows are the same pup art with CSS filter brightness(0). Six rounds, stars for first-try answers; best saved in puppyPals.shadow. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.shadow", ROUNDS = 6, N = 3;
  var st = load(), dlg = $("shadowpup"), round = 0, order = [], ans = 0, opts = [], stars = 0, missed = false, done = true, forced = null;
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
  function label() { var el = $("shbest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyShQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function setNote(msg, cls) { var n = $("shnote"); n.textContent = msg; n.className = "colnote" + (cls ? " " + cls : ""); $("shlive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "🌑" : "⚪"; $("shprog").textContent = s; }
  function sig(p) { var l = p.look || {}; return [p.size, l.ears, l.tail].join("|"); }
  function paintRound() {
    missed = false;
    var target = order[round], tp = B[target];
    var pool = shuffle(B.map(function (_, i) { return i; }).filter(function (i) { return i !== target; }));
    var te = (tp.look || {}).ears, diff = pool.filter(function (i) { return ((B[i].look || {}).ears) !== te; });
    if (diff.length < N - 1) diff = pool.filter(function (i) { return sig(B[i]) !== sig(tp); });
    var others = (diff.length >= N - 1 ? diff : pool).slice(0, N - 1);
    opts = shuffle([target].concat(others)); ans = opts.indexOf(target);
    $("shq").innerHTML = "Which shadow is the <b>" + tp.name + "</b>?";
    $("shpup").innerHTML = DogArt.svg(tp, { id: "sh-" + round, title: false });
    $("shopts").innerHTML = opts.map(function (b, i) {
      return '<button type="button" class="shopt" data-i="' + i + '" aria-label="Shadow ' + (i + 1) + '"><span class="colkey" aria-hidden="true">' + (i + 1) + '</span><span class="shsil">' + DogArt.svg(B[b], { id: "shs-" + round + "-" + i, title: false }) + '</span><span class="colword" aria-hidden="true"></span></button>';
    }).join("");
    $("shagain").hidden = true; $("shopts").hidden = false;
    setNote("Look at the " + tp.name + ". Tap its shadow!");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; order = shuffle(B.map(function (_, i) { return i; })).slice(0, ROUNDS); paintRound(); }
  function pick(i) {
    if (done) return;
    var btn = $("shopts").querySelector('.shopt[data-i="' + i + '"]'); if (!btn || btn.disabled) return;
    var name = B[opts[ans]].name;
    if (i !== ans) {
      missed = true; btn.disabled = true; btn.classList.add("colno", "shno");
      setNote("Hmm, that shadow has a different shape. Look at the ears and tail and try again!", "coloops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    if (!missed) stars++;
    $("shopts").querySelectorAll(".shopt").forEach(function (c, k) { c.disabled = true; c.querySelector(".colword").textContent = B[opts[k]].name; });
    btn.classList.add("colyes", "shlit");
    var line = "Yes! That's the " + name + "'s shadow!";
    setNote((missed ? "You got it! " : "⭐ ") + line, "colyay");
    speak(line);
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", B[opts[ans]]); }
    round++;
    setTimeout(function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paintRound(); }, window.PuppyShFast ? 0 : 1800);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("shopts").hidden = true; $("shopts").innerHTML = ""; $("shagain").hidden = false;
    $("shq").textContent = "All done! 🥰"; $("shpup").innerHTML = "";
    var msg = "You matched " + ROUNDS + " shadows and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Shadow detective! 🕵️" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "colyay");
    $("shstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🐾 " + stars + "/" + ROUNDS + " shadow stars!");
    $("shagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("shopts").querySelector(".shopt"); if (f) f.focus({ preventScroll: true }); }
  $("shopts").addEventListener("click", function (e) { var t = e.target.closest(".shopt"); if (t) pick(Number(t.dataset.i)); });
  $("shbtn").onclick = function () { st = load(); $("shstars").textContent = ""; begin(); dlg.showModal(); focusFirst(); };
  $("shagain").onclick = function () { $("shstars").textContent = ""; begin(); focusFirst(); };
  $("shclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("shbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[123]$/.test(e.key)) return;
    e.preventDefault(); pick(Number(e.key) - 1);
  });
  label();
  window.PuppyShadow = {
    current: function () { return done ? null : { round: round, answer: ans, breed: B[opts[ans]].id, opts: opts.slice(), order: order.slice() }; },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
