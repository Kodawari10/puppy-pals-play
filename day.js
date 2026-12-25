/* 🗓️ Pup's Day: a first / next / last sequencing game.
   A real pup from the breed list is the star. 3 (later 4) picture cards of its day or a tiny story
   (wake up, breakfast, walk, bath, play, nap, bedtime; dirty pup -> bath -> clean pup; seed -> sprout -> flower)
   are shuffled. Tap a card to hear it, then tap a slot (First / Next / Last), or drag the card into a slot.
   When every slot is full the order is checked: right = star + happy dance, wrong = gentle "try again"
   and the cards that are out of place wiggle so you can move them. A 💡 hint places the next right card.
   Five rounds (3 cards, then 4). Keyboard: Tab + Enter, or number keys pick a card and F/N/T/L (or 1-4 on slots) place it.
   Best stars saved in puppyPals.pupsday. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.pupsday", ROUNDS = 5;
  var SIZES = [3, 3, 3, 4, 4];
  var LABELS = { 3: ["First", "Next", "Last"], 4: ["First", "Next", "Then", "Last"] };
  var DAY = [
    { e: "🌅", t: "Wake up" }, { e: "🥣", t: "Breakfast" }, { e: "🦮", t: "Walk" }, { e: "🎾", t: "Play" },
    { e: "🛁", t: "Bath" }, { e: "🍽️", t: "Dinner" }, { e: "💤", t: "Nap" }, { e: "🌙", t: "Bedtime" }
  ];
  var STORIES = [
    { name: "Bath time story", cards: [{ e: "🟤", t: "Dirty pup", pup: "mud" }, { e: "🛁", t: "Bath" }, { e: "✨", t: "Clean pup", pup: "sparkle" }] },
    { name: "Little garden", cards: [{ e: "🌰", t: "Seed" }, { e: "🌱", t: "Sprout" }, { e: "🌿", t: "Little plant" }, { e: "🌸", t: "Flower" }] },
    { name: "Bone hunt", cards: [{ e: "🦴", t: "Hide the bone" }, { e: "👃", t: "Sniff, sniff" }, { e: "⛏️", t: "Dig!" }, { e: "😋", t: "Found it!" }] },
    { name: "Rainy walk", cards: [{ e: "☀️", t: "Sunny walk" }, { e: "🌧️", t: "Rain!" }, { e: "☔", t: "Umbrella" }, { e: "🏠", t: "Home again" }] },
    { name: "Birthday", cards: [{ e: "🧁", t: "Bake a pupcake" }, { e: "🕯️", t: "Light the candle" }, { e: "🎂", t: "Make a wish" }, { e: "😋", t: "Yummy!" }] }
  ];
  var st = load(), dlg = $("pupsday"), round = 0, stars = 0, done = true, forced = null;
  var pup = null, cards = [], slots = [], tray = [], sel = null, story = null, missed = false, hinted = false, lock = false, starGot = [];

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
  function label() { var el = $("pdbest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyDayQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function setNote(msg, cls) { $("pdnote").textContent = msg; $("pdnote").className = "colnote" + (cls ? " " + cls : ""); $("pdlive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? (starGot[i] ? "⭐" : "🐾") : i === round && !done ? "🐶" : "⚪"; $("pdprog").textContent = s; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function labels() { return LABELS[cards.length]; }

  function pickStory() {
    // rounds 0-2: 3 cards, rounds 3-4: 4 cards. Mix the daily routine with mini stories.
    var n = SIZES[round], pool = [];
    if (round === 1 || round === 3) pool = STORIES.filter(function (s) { return s.cards.length >= n; });
    if (!pool.length || rnd(3) === 0) {
      // a slice of the day, in time order
      var start = rnd(DAY.length - n + 1), slice = DAY.slice(start, start + n).map(function (c) { return { e: c.e, t: c.t }; });
      return { name: "A pup's day", cards: slice };
    }
    var s = pool[rnd(pool.length)];
    // 3-card round from a 4-card story: take 3 in a row
    var st0 = rnd(s.cards.length - n + 1);
    return { name: s.name, cards: s.cards.slice(st0, st0 + n).map(function (c) { return { e: c.e, t: c.t, pup: c.pup }; }) };
  }

  function cardHTML(i) {
    var c = cards[i], art = '<span class="pdemoji" aria-hidden="true">' + c.e + "</span>";
    if (c.pup) art = '<span class="pdpupart' + (c.pup === "mud" ? " muddy" : "") + '" aria-hidden="true">' + DogArt.svg(pup, { id: "pd-" + round + "-" + i, title: false }) + "</span>" + art;
    return art + '<span class="pdtxt">' + esc(c.t) + "</span>";
  }
  function draw() {
    var L = labels(), h = "";
    slots.forEach(function (ci, s) {
      h += '<div class="pdslot' + (ci !== null ? " full" : "") + '" data-slot="' + s + '"><span class="pdlab">' + L[s] + '</span>' +
        (ci !== null ? '<button type="button" class="pdcard placed" data-card="' + ci + '" aria-label="' + esc(L[s] + ": " + cards[ci].t + ". Tap to take it back.") + '">' + cardHTML(ci) + "</button>"
          : '<span class="pdempty" aria-hidden="true">?</span>') + "</div>";
    });
    $("pdslots").innerHTML = h;
    $("pdslots").setAttribute("aria-label", "Slots: " + L.join(", "));
    var t = "";
    tray.forEach(function (ci) {
      t += '<button type="button" class="pdcard' + (sel === ci ? " sel" : "") + '" data-card="' + ci + '" aria-pressed="' + (sel === ci) + '" aria-label="' + esc(cards[ci].t) + '">' + cardHTML(ci) + "</button>";
    });
    $("pdtray").innerHTML = t || '<span class="pdtraydone">All cards placed!</span>';
    // slot drop targets are buttons for keyboard users when empty
    $("pdslots").querySelectorAll(".pdslot").forEach(function (el) { el.tabIndex = 0; el.setAttribute("role", "button"); var s = +el.dataset.slot; el.setAttribute("aria-label", L[s] + " slot" + (slots[s] !== null ? ", " + cards[slots[s]].t : ", empty")); });
  }

  function paintRound() {
    lock = false; missed = false; hinted = false; sel = null;
    pup = B[rnd(B.length)];
    story = pickStory(); cards = story.cards;
    var idx = cards.map(function (_, i) { return i; }), guard = 0;
    do { shuffle(idx); guard++; } while (guard < 20 && idx.every(function (v, i) { return v === i; }));
    tray = idx.slice(); slots = cards.map(function () { return null; });
    $("pdpup").innerHTML = DogArt.svg(pup, { id: "pd-star-" + round, title: false });
    $("pdq").innerHTML = "Round " + (round + 1) + " of " + ROUNDS + ": <b>" + esc(pup.name) + "</b> · " + esc(story.name) + ". Put the cards in order!";
    $("pdplay").hidden = false; $("pdagain").hidden = true; $("pdhintbtn").disabled = false;
    draw(); setNote("Tap a card to hear it, then tap a slot. Or drag the card!"); progress();
    speak((round === 0 ? "Welcome to Pup's Day! " : "") + pup.name + "'s " + story.name + ". Put the cards in order: " + labels().join(", ") + ".");
  }
  function begin() { round = 0; stars = 0; done = false; starGot = []; $("pdstars").textContent = ""; paintRound(); }

  function selectCard(ci) {
    if (done || lock) return;
    if (tray.indexOf(ci) < 0) return;
    sel = sel === ci ? null : ci;
    speak(cards[ci].t);
    draw();
    if (sel !== null) setNote('"' + cards[ci].t + '" picked! Now tap where it goes: ' + labels().join(", ") + ".");
  }
  function place(ci, s) {
    if (done || lock || slots[s] !== null) return false;
    var ti = tray.indexOf(ci); if (ti < 0) return false;
    tray.splice(ti, 1); slots[s] = ci; sel = null;
    if (window.PuppySound) PuppySound.play("pop");
    draw();
    if (slots.every(function (x) { return x !== null; })) check();
    else setNote("Nice! " + tray.length + (tray.length === 1 ? " card" : " cards") + " left.");
    return true;
  }
  function takeBack(s) {
    if (done || lock || slots[s] === null) return;
    var ci = slots[s]; slots[s] = null; tray.push(ci); sel = null;
    speak(cards[ci].t); draw(); setNote('"' + cards[ci].t + '" is back. Where does it go?');
  }
  function tapSlot(s) {
    if (done || lock) return;
    if (slots[s] !== null) { takeBack(s); return; }
    if (sel === null) { setNote("Tap a card first, then tap the " + labels()[s] + " slot."); return; }
    place(sel, s);
  }
  function check() {
    var wrong = [];
    slots.forEach(function (ci, s) { if (ci !== s) wrong.push(s); });
    if (!wrong.length) return win();
    missed = true; lock = true;
    wrong.forEach(function (s) { var el = $("pdslots").querySelector('.pdslot[data-slot="' + s + '"]'); if (el) el.classList.add("pdwrong"); });
    setNote("Almost! 🐾 Some cards are out of place. Tap a wiggly card to take it back and try again.");
    speak("Almost! Try again.");
    if (window.PuppySound) PuppySound.play("oops");
    var fin = function () { if (!dlg.open) return; wrong.forEach(function (s) { if (slots[s] !== null && slots[s] !== s) { tray.push(slots[s]); slots[s] = null; } }); lock = false; draw(); };
    if (window.PuppyDayFast) fin(); else setTimeout(fin, 1100);
  }
  function win() {
    lock = true;
    var star = !missed && !hinted; starGot[round] = star; if (star) stars++;
    $("pdslots").classList.add("pdwin");
    var order = cards.map(function (c) { return c.t; }).join(", ");
    var line = (star ? "⭐ " : "🐾 ") + "Yes! " + order + "!" + (star ? "" : " Well done!");
    setNote(line, "colyay"); speak("Yes! " + order + "!");
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", pup); }
    round++; progress();
    var next = function () { if (!dlg.open || done) return; $("pdslots").classList.remove("pdwin"); if (round >= ROUNDS) finish(); else paintRound(); };
    if (window.PuppyDayFast) next(); else setTimeout(next, 2200);
  }
  function hint() {
    if (done || lock) return null;
    // place the right card in the first empty slot (taking it back from a wrong slot if needed)
    var s = -1; for (var q = 0; q < slots.length; q++) if (slots[q] !== q) { s = q; break; }
    if (s < 0) return null;
    hinted = true;
    if (slots[s] !== null) { tray.push(slots[s]); slots[s] = null; } // wrong card sitting in this slot goes back
    var at = slots.indexOf(s); if (at >= 0) slots[at] = null;
    var ti = tray.indexOf(s); if (ti >= 0) tray.splice(ti, 1);
    slots[s] = s; sel = null;
    draw();
    var el = $("pdslots").querySelector('.pdslot[data-slot="' + s + '"]'); if (el) el.classList.add("pdhint");
    setNote("💡 " + labels()[s] + ": " + cards[s].t + "!"); speak(labels()[s] + ": " + cards[s].t);
    if (slots.every(function (x) { return x !== null; })) check();
    return { slot: s, card: s };
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("pdplay").hidden = true; $("pdagain").hidden = false;
    $("pdq").textContent = "What a lovely day! 🥰";
    var msg = "You finished " + ROUNDS + " stories and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Day planner star! 🏆" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "colyay"); speak(msg.replace(/[⭐🐾🏆🥰💡]/g, ""));
    $("pdstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🗓️ " + stars + "/" + ROUNDS + " Pup's Day stars!");
    $("pdagain").focus({ preventScroll: true });
  }

  // taps
  $("pdtray").addEventListener("click", function (e) { if (dragMoved) { dragMoved = false; return; } var b = e.target.closest(".pdcard"); if (b) selectCard(+b.dataset.card); });
  $("pdslots").addEventListener("click", function (e) {
    if (dragMoved) { dragMoved = false; return; }
    var card = e.target.closest(".pdcard"), slot = e.target.closest(".pdslot");
    if (!slot) return;
    if (card && slots[+slot.dataset.slot] !== null) { takeBack(+slot.dataset.slot); return; }
    tapSlot(+slot.dataset.slot);
  });
  $("pdslots").addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var slot = e.target.closest(".pdslot"); if (!slot || e.target !== slot) return;
    e.preventDefault(); tapSlot(+slot.dataset.slot);
  });
  // drag with pointer (mouse, touch, pen)
  var drag = null, dragMoved = false;
  dlg.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".pdtray .pdcard"); if (!b || done || lock) return;
    drag = { ci: +b.dataset.card, x: e.clientX, y: e.clientY, el: b, ghost: null, on: false };
  });
  dlg.addEventListener("pointermove", function (e) {
    if (!drag) return;
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    if (!drag.on) { drag.on = true; drag.ghost = drag.el.cloneNode(true); drag.ghost.className = "pdcard pdghost"; document.body.appendChild(drag.ghost); drag.el.classList.add("dragging"); }
    drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
    var t = document.elementFromPoint(e.clientX, e.clientY), sl = t && t.closest && t.closest(".pdslot");
    $("pdslots").querySelectorAll(".pdslot").forEach(function (el) { el.classList.toggle("over", el === sl && slots[+el.dataset.slot] === null); });
    e.preventDefault();
  });
  function endDrag(e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.on) return;
    dragMoved = true; setTimeout(function () { dragMoved = false; }, 300);
    if (d.ghost) d.ghost.remove(); d.el.classList.remove("dragging");
    $("pdslots").querySelectorAll(".pdslot").forEach(function (el) { el.classList.remove("over"); });
    var t = document.elementFromPoint(e.clientX, e.clientY), sl = t && t.closest && t.closest(".pdslot");
    if (sl && dlg.contains(sl)) { if (slots[+sl.dataset.slot] === null) place(d.ci, +sl.dataset.slot); else setNote("That slot already has a card. Tap it to take it back."); }
  }
  dlg.addEventListener("pointerup", endDrag);
  dlg.addEventListener("pointercancel", function () { if (drag && drag.ghost) drag.ghost.remove(); if (drag) drag.el.classList.remove("dragging"); drag = null; });
  // keyboard: 1-4 pick a tray card; F N T L or arrows? use letters of labels
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || done || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (/^[1-4]$/.test(k)) { var i = +k - 1; if (i < tray.length) { e.preventDefault(); selectCard(tray[i]); } return; }
    var L = labels() || [], map = { f: 0, n: 1, l: L.length - 1 };
    if (L.length === 4) map.t = 2;
    if (k in map && sel !== null) { e.preventDefault(); var s = map[k]; if (slots[s] === null) place(sel, s); else setNote("The " + L[s] + " slot already has a card."); }
    if (k === "h") { e.preventDefault(); hint(); }
  });
  // after a touch drag, some phones skip the following click, so buttons also act on touch release
  function touchButton(id, fn) {
    var skip = false;
    $(id).addEventListener("pointerup", function (e) { if (e.pointerType && e.pointerType !== "mouse") { skip = true; setTimeout(function () { skip = false; }, 500); fn(); } });
    $(id).onclick = function () { if (skip) { skip = false; return; } fn(); };
  }
  touchButton("pdhintbtn", hint);
  $("pupsdaybtn").onclick = function () { st = load(); begin(); dlg.showModal(); $("pdtray").querySelector(".pdcard") && $("pdtray").querySelector(".pdcard").focus({ preventScroll: true }); };
  touchButton("pdagain", function () { begin(); });
  touchButton("pdclose", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("pupsdaybtn").focus({ preventScroll: true }); });
  label();
  window.PuppyDay = {
    current: function () { return done ? null : { round: round, n: cards.length, cards: cards.map(function (c) { return c.t; }), tray: tray.slice(), slots: slots.slice(), sel: sel, stars: stars, missed: missed, hinted: hinted, pup: pup && pup.name, story: story && story.name, labels: labels() }; },
    select: selectCard, place: place, hint: hint, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS, sizes: SIZES
  };
})();
