/* 🛁 Pup Bath Time: put the 4 bath steps in order (wet, soap, rinse, dry) by tapping them. Best saved in puppyPals.bathtime. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.bathtime", ROUNDS = 3;
  var STEPS = [{ e: "💦", w: "Wet" }, { e: "🧼", w: "Soap" }, { e: "🚿", w: "Rinse" }, { e: "🧺", w: "Dry" }];
  var dlg = $("bathtime"), round = 0, next = 0, order = [], stars = 0, missed = false, done = true, pup = null;
  function load() { var r; try { r = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { r = null; } var o = { games: 0, best: 0 };
    if (r && typeof r === "object" && !Array.isArray(r)) { var g = Math.floor(Number(r.games)), b = Math.floor(Number(r.best)); if (g > 0 && g < 1e6) o.games = g; if (b > 0 && b <= ROUNDS) o.best = b; } return o; }
  var st = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function label() { $("bathbest").textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } if (a.join() === "0,1,2,3") a.reverse(); return a; }
  function nm(p) { var n = window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(p.id) : ""; return n || p.name; }
  function note(m) { $("bathnote").textContent = m; $("bathlive").textContent = m; }
  function slots() { var s = ""; for (var i = 0; i < 4; i++) s += '<span class="bathslot' + (i < next ? " on" : "") + '">' + (i < next ? STEPS[i].e + "<small>" + STEPS[i].w + "</small>" : i + 1) + "</span>"; $("bathslots").innerHTML = s; }
  function paint() {
    next = 0; missed = false; order = shuffle([0, 1, 2, 3]); pup = B[Math.floor(Math.random() * B.length)];
    $("bathprog").textContent = "🛁 " + (round + 1) + " / " + ROUNDS;
    $("bathpup").innerHTML = DogArt.svg(pup, { id: "bath-" + round, title: false }); $("bathpup").className = "bathpup muddy";
    $("bathcards").innerHTML = order.map(function (s) { return '<button type="button" class="bathcard" data-s="' + s + '"><span>' + STEPS[s].e + "</span>" + STEPS[s].w + "</button>"; }).join("");
    $("bathcards").hidden = false; $("bathagain").hidden = true; slots();
    note(nm(pup) + " is muddy! What comes first? Tap the steps in order.");
  }
  function pick(s, btn) {
    if (done || !btn || btn.disabled) return;
    if (s === next) {
      btn.disabled = true; btn.classList.add("used"); next++; slots();
      if (window.PuppySound) PuppySound.play("pop");
      if (next === 4) {
        if (!missed) stars++; $("bathpup").className = "bathpup clean";
        note("✨ Squeaky clean! " + nm(pup) + " says woof! 🐶");
        if (window.PuppySound) PuppySound.play("bark", pup);
        round++; setTimeout(function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paint(); }, window.PuppyBathFast ? 0 : 1800);
      } else note("Yes! " + STEPS[s].w + " ✔ What comes next?");
    } else {
      missed = true; btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
      note("Hmm, not yet! " + (next === 0 ? "First we get the pup wet." : "After " + STEPS[next - 1].w.toLowerCase() + " comes…?"));
    }
  }
  function finish() {
    done = true; st.games++; var nb = stars > st.best; if (nb) st.best = stars; save(); label();
    $("bathcards").hidden = true; $("bathagain").hidden = false; $("bathprog").textContent = "🎉";
    note("All pups are clean! " + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + (nb && st.games > 1 ? " New best!" : ""));
    if (window.PuppySound) PuppySound.play("fanfare");
    $("bathagain").focus({ preventScroll: true });
  }
  function begin() { round = 0; stars = 0; done = false; paint(); }
  $("bathcards").addEventListener("click", function (e) { var t = e.target.closest(".bathcard"); if (t) pick(Number(t.dataset.s), t); });
  $("bathbtn").onclick = function () { st = load(); begin(); dlg.showModal(); };
  $("bathagain").onclick = begin;
  $("bathclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; });
  label();
  window.PuppyBath = { current: function () { return done ? null : { round: round, next: next, order: order.slice() }; }, get: function () { return load(); }, rounds: ROUNDS };
})();
