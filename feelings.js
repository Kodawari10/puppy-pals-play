/* 💛 Pup Feelings: a little story shows how a pup's day is going ("Someone took Mochi's toy"),
   and you pick how the pup feels from three big feeling faces. The right feeling pops up in a
   bubble over the pup, with a kind idea to help ("Take three big breaths together"). Eight rounds,
   a star for each first-try answer; best stars saved in localStorage (puppyPals.feelings).
   🗣️ Hear it reads the story aloud for little ones who are still learning to read. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.feelings", ROUNDS = 8;
  var FEEL = {
    happy: { e: "😊", w: "Happy", kind: "Share the fun and do a happy wiggle together! 💃" },
    sad: { e: "😢", w: "Sad", kind: "A gentle hug and kind words can help. 🤗" },
    sleepy: { e: "😴", w: "Sleepy", kind: "Tuck them in with a cozy blanket. 🛏️" },
    scared: { e: "😨", w: "Scared", kind: "Sit close and talk softly, you're safe together. 🫶" },
    grumpy: { e: "😠", w: "Grumpy", kind: "Take three big slow breaths together. 🌬️" },
    surprised: { e: "😲", w: "Surprised", kind: "Say \"Wow!\" together! ✨" }
  };
  var IDS = Object.keys(FEEL);
  var STORIES = [
    ["happy", "🦴", "{n} found a big, yummy bone!"],
    ["happy", "🐕", "{n}'s best friend came over to play!"],
    ["happy", "☀️", "{n} is splashing in puddles on a sunny day!"],
    ["happy", "🎂", "It's {n}'s birthday party, with balloons and cake!"],
    ["sad", "🎾", "{n}'s favourite ball floated away down the river."],
    ["sad", "👋", "{n}'s friend had to go home, and {n} is all alone."],
    ["sad", "🍦", "{n} dropped a treat and it fell in the mud."],
    ["sad", "🏖️", "A wave washed away {n}'s sandcastle."],
    ["sleepy", "🥱", "{n} played fetch all day and keeps yawning."],
    ["sleepy", "🌙", "The moon is out and it's long past {n}'s bedtime."],
    ["sleepy", "🧺", "{n} is curled up in a warm basket, eyes closing."],
    ["scared", "⛈️", "BOOM! A loud thunderstorm rumbles over {n}'s house."],
    ["scared", "🌑", "{n} hears a strange noise in the dark."],
    ["scared", "🌀", "A big, roaring vacuum cleaner rolls toward {n}."],
    ["grumpy", "🧸", "Someone took {n}'s toy without asking."],
    ["grumpy", "🧱", "Another pup keeps knocking down {n}'s block tower."],
    ["grumpy", "🍽️", "{n} has waited and waited, and dinner still isn't ready."],
    ["surprised", "🎁", "A present pops open and a toy jumps out at {n}!"],
    ["surprised", "❄️", "{n} looks outside: snow everywhere, overnight!"],
    ["surprised", "🌈", "A giant rainbow suddenly appears over {n}'s park!"]
  ];
  var st = load(), dlg = $("feelings"), round = 0, stars = 0, missed = false, done = true, locked = false, forced = null;
  var list = [], cur = null, pup = null, choices = [];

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
    var el = $("feelbest"); if (!el) return;
    el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS + (st.best === ROUNDS ? " kind heart!" : "") : "";
  }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function name(b) { var n = window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(b.id) : ""; return n || b.name; }
  function say(msg) { $("felive").textContent = msg; }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyFeelQuiet) return false;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s'",.!?-]/gu, "")); u.rate = 0.9; u.pitch = 1.2; s.speak(u); } catch (e) {}
    return true;
  }
  function setNote(msg, cls) { var n = $("fenote"); n.textContent = msg; n.className = "fenote" + (cls ? " " + cls : ""); say(msg); }
  function progress() {
    var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? "💛" : i === round && !done ? "🐶" : "⚪";
    $("feprog").textContent = s;
  }
  // eight stories, never the same feeling twice in a row, at least four different feelings
  function pickStories() {
    for (var t = 0; t < 80; t++) {
      var a = shuffle(STORIES.slice()), out = [];
      a.forEach(function (s) { if (out.length < ROUNDS && (!out.length || out[out.length - 1][0] !== s[0])) out.push(s); });
      var kinds = {}; out.forEach(function (s) { kinds[s[0]] = 1; });
      if (out.length === ROUNDS && Object.keys(kinds).length >= 4) return out;
    }
    return STORIES.filter(function (s, i) { return i % 3 === 0; }).slice(0, ROUNDS);
  }
  function story() { return cur[2].replace(/\{n\}/g, name(pup)); }
  function paintRound() {
    cur = list[round]; missed = false; locked = false;
    pup = B[rnd(B.length)];
    var others = shuffle(IDS.filter(function (f) { return f !== cur[0]; })).slice(0, 2);
    choices = shuffle([cur[0]].concat(others));
    $("fescene").innerHTML = '<span class="feart">' + DogArt.svg(pup, { id: "fe-" + round, title: false }) + '</span><span class="feprop" aria-hidden="true">' + cur[1] + '</span><span class="febub" id="febub" aria-hidden="true">?</span>';
    $("festory").textContent = story();
    $("fechoices").innerHTML = choices.map(function (f, i) {
      return '<button type="button" class="fechoice" data-f="' + f + '" aria-label="' + (i + 1) + ": " + FEEL[f].w + '"><span class="fekey" aria-hidden="true">' + (i + 1) + '</span><span class="feface" aria-hidden="true">' + FEEL[f].e + "</span>" + FEEL[f].w + "</button>";
    }).join("");
    $("fechoices").hidden = false; $("feagain").hidden = true; $("fehear").hidden = false;
    setNote((round === 0 ? "How does the pup feel? " : "") + "Pick a feeling face.");
    progress();
  }
  function begin() { round = 0; stars = 0; done = false; list = pickStories(); paintRound(); }
  function pick(i) {
    if (done || locked) return;
    var f = choices[i], btn = $("fechoices").querySelectorAll(".fechoice")[i];
    if (!f || !btn || btn.disabled) return;
    var n = name(pup);
    if (f !== cur[0]) {
      missed = true; btn.disabled = true; btn.classList.add("feno");
      setNote("Hmm, maybe not " + FEEL[f].w.toLowerCase() + ". How would you feel if that happened to you?", "feoops");
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    locked = true;
    if (!missed) stars++;
    btn.classList.add("feyes");
    $("fechoices").querySelectorAll(".fechoice").forEach(function (b) { b.disabled = true; });
    var bub = $("febub"); bub.textContent = FEEL[f].e; bub.classList.add("feon");
    var msg = (missed ? "Yes! " : "Yes! ⭐ ") + n + " feels " + FEEL[f].w.toLowerCase() + ". " + FEEL[f].kind;
    setNote(msg, "feyay");
    if (window.PuppySound) PuppySound.play(f === "happy" || f === "surprised" ? "yay" : "pet", pup);
    round++;
    setTimeout(function () {
      if (!dlg.open || done) return;
      if (round >= ROUNDS) finish(); else { paintRound(); focusFirst(); }
    }, window.PuppyFeelFast ? 0 : 2600);
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("fechoices").hidden = true; $("feagain").hidden = false; $("fehear").hidden = true;
    var msg = "You helped " + ROUNDS + " pups with their feelings and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Kind heart! 💛" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    $("fescene").innerHTML = '<p class="festars" aria-hidden="true">' + "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars) + "</p>";
    $("festory").textContent = "Every feeling is okay. Being kind helps! 💛";
    setNote(msg, "feyay");
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("💛 " + stars + "/" + ROUNDS + " feeling stars!");
    $("feagain").focus({ preventScroll: true });
  }
  function focusFirst() { var f = $("fechoices").querySelector(".fechoice:not(:disabled)"); if (f) f.focus({ preventScroll: true }); }

  $("fechoices").addEventListener("click", function (e) {
    var t = e.target.closest(".fechoice"); if (!t) return;
    var i = Array.prototype.indexOf.call($("fechoices").querySelectorAll(".fechoice"), t);
    pick(i); if (t.disabled && !locked) focusFirst();
  });
  $("fehear").onclick = function () { if (!done && cur) speak(story() + " How does " + name(pup) + " feel?"); };
  $("feelbtn").onclick = function () { st = load(); begin(); dlg.showModal(); focusFirst(); };
  $("feagain").onclick = function () { begin(); focusFirst(); };
  $("feclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("feelbtn").focus({ preventScroll: true }); });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-3]$/.test(e.key)) { e.preventDefault(); pick(Number(e.key) - 1); }
    else if (e.key === "h" || e.key === "H") { e.preventDefault(); $("fehear").click(); }
  });
  label();
  window.PuppyFeelings = {
    current: function () {
      if (done) return null;
      return { round: round, feeling: cur[0], story: story(), pup: pup.id, choices: choices.slice(), answer: choices.indexOf(cur[0]), locked: locked };
    },
    stories: function () { return list.map(function (s) { return s[0]; }); },
    pick: pick, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS, feelings: IDS.slice(), all: STORIES.length
  };
})();
