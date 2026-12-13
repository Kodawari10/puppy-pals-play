/* 📏 Line Up: put pups in size order, smallest to biggest (and later biggest to smallest).
   Pups are drawn to scale by weight (cube root, like Size up). Tap them in order and each one
   trots into the line. Six rounds that grow from 3 to 5 pups. Stars for rounds with no oops;
   best stars saved in localStorage (puppyPals.lineup). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.lineup";
  var PLAN = [{ n: 3, big: false }, { n: 3, big: false }, { n: 4, big: false }, { n: 4, big: true }, { n: 5, big: false }, { n: 5, big: true }];
  var ROUNDS = PLAN.length;
  var st = load(), dlg = $("lineup"), round = 0, stars = 0, missed = false, done = true, forced = null;
  var pups = [], order = [], placed = 0;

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
    var el = $("lineupbest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " size star!" : "") : "";
  }
  function nums(s) { return (String(s).match(/\d+(\.\d+)?/g) || []).map(Number); }
  function kg(b) { var n = nums(b.weight); if (!n.length) return 1; if (/under/i.test(b.weight)) return n[0] * 0.75; return n.length > 1 ? (n[0] + n[1]) / 2 : n[0]; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // n pups whose weights are clearly different: each at least 1.7x the next smaller one
  function pickPups(n) {
    var pool = B.slice().sort(function (a, b) { return kg(a) - kg(b); });
    for (var tries = 0; tries < 60; tries++) {
      var out = [], start = rnd(pool.length);
      // walk up from a random light pup, picking randomly among pups heavy enough
      var light = pool.filter(function (p) { return kg(p) <= kg(pool[Math.min(start, Math.floor(pool.length / 3))]); });
      out.push(light[rnd(light.length)]);
      while (out.length < n) {
        var last = kg(out[out.length - 1]);
        var next = pool.filter(function (p) { var w = kg(p); return w >= last * 1.7 && w <= last * 3.2; });
        if (!next.length) next = pool.filter(function (p) { return kg(p) >= last * 1.7; });
        if (!next.length) break;
        out.push(next[rnd(next.length)]);
      }
      if (out.length === n) return out;
    }
    // fallback: evenly spaced through the sorted list
    var o = []; for (var i = 0; i < n; i++) o.push(pool[Math.round(i * (pool.length - 1) / (n - 1))]); return o;
  }
  function art(b, tag) { return DogArt.svg(b, { id: "lu-" + round + "-" + tag, title: false }); }
  function say(msg) { $("lulive").textContent = msg; }
  function setNote(msg, cls) { var n = $("lunote"); n.textContent = msg; n.className = "lunote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "🐾" : i === round && !done ? "📏" : "⚪";
    $("luprog").textContent = s;
  }
  function ask() { return PLAN[round].big ? "Who is the biggest pup left?" : "Who is the smallest pup left?"; }
  function paintRound() {
    var plan = PLAN[round];
    missed = false; placed = 0;
    var picked = pickPups(plan.n), max = Math.max.apply(null, picked.map(kg));
    order = picked.slice().sort(function (a, b) { return plan.big ? kg(b) - kg(a) : kg(a) - kg(b); }).map(function (b) { return b.id; });
    pups = shuffle(picked.slice());
    // never start already in order
    if (pups.map(function (b) { return b.id; }).join() === order.join()) pups.push(pups.shift());
    $("lutitle2").textContent = plan.big ? "Biggest first ⬅ then smaller" : "Smallest first, then bigger ➡";
    $("luline").innerHTML = order.map(function (id, i) { return '<span class="luspot" data-s="' + i + '">' + (i + 1) + "</span>"; }).join("");
    $("lupark").innerHTML = pups.map(function (b, i) {
      var sc = Math.max(0.32, Math.round(Math.cbrt(kg(b) / max) * 100) / 100);
      return '<button type="button" class="lupup" data-i="' + i + '" aria-label="' + (i + 1) + ": " + b.name + ", about " + b.weight + '"><span class="lukey" aria-hidden="true">' + (i + 1) + '</span><span class="luart" style="height:' + Math.round(sc * 100) + '%">' + art(b, "p" + i) + "</span></button>";
    }).join("");
    $("lupark").hidden = false; $("luagain").hidden = true;
    setNote((round === 0 ? "Line the pups up by size! " : "") + ask());
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; paintRound(); }
  function pick(i) {
    if (done) return;
    var b = pups[i], btn = $("lupark").querySelector('.lupup[data-i="' + i + '"]');
    if (!b || !btn || btn.disabled) return;
    if (b.id !== order[placed]) {
      missed = true; btn.classList.remove("luno"); void btn.offsetWidth; btn.classList.add("luno");
      setNote("Not " + b.name + " yet. Look for the " + (PLAN[round].big ? "biggest" : "tiniest") + " pup!", "luoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    btn.disabled = true; btn.classList.add("lugone");
    var spot = $("luline").querySelector('.luspot[data-s="' + placed + '"]');
    spot.innerHTML = btn.querySelector(".luart").outerHTML; spot.classList.add("lufill");
    placed++;
    if (window.PuppySound) PuppySound.play("pop", b);
    if (placed < order.length) { setNote(b.name + " is in line! " + ask()); return; }
    if (!missed) stars++;
    $("luline").classList.remove("luhop"); void $("luline").offsetWidth; $("luline").classList.add("luhop");
    setNote((missed ? "All lined up! " : "Perfect line! ⭐ ") + (PLAN[round].big ? "Biggest to smallest." : "Smallest to biggest."), "luyay");
    if (window.PuppySound) PuppySound.play("yay", b);
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      $("luline").classList.remove("luhop");
      if (round >= ROUNDS) finish(); else paintRound();
    }, window.PuppyLineupFast ? 0 : 1600);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("lupark").hidden = true; $("luagain").hidden = false;
    var msg = "You lined up " + ROUNDS + " rows of pups and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Size star! 🌟" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("luline").innerHTML = '<p class="lustars" aria-hidden="true">' + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + "</p>";
    $("lutitle2").textContent = "";
    setNote(msg, "luyay");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("📏 " + stars + "/" + ROUNDS + " line-up stars!");
    $("luagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("lupark").querySelector(".lupup:not(:disabled)"); if (f) f.focus({ preventScroll: true }); }

  $("lupark").addEventListener("click", function (e) { var t = e.target.closest(".lupup"); if (t) { pick(Number(t.dataset.i)); if (t.disabled) focusFirst(); } });
  $("lineupbtn").onclick = function () { st = load(); begin(); dlg.showModal(); focusFirst(); };
  $("luagain").onclick = function () { begin(); focusFirst(); };
  $("luclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; $("lineupbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey || !/^[1-5]$/.test(e.key)) return;
    e.preventDefault(); pick(Number(e.key) - 1);
  });
  label();
  window.PuppyLineup = {
    current: function () {
      if (done) return null;
      var next = -1; pups.forEach(function (b, i) { if (b.id === order[placed]) next = i; });
      return { round: round, big: PLAN[round].big, pups: pups.map(function (b) { return b.id; }), kg: pups.map(kg), order: order.slice(), placed: placed, next: next };
    },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS
  };
})();
