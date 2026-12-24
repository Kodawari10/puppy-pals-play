/* 🌀 Pup Maze: guide a pup through a small grid maze to its bone (or ball).
   Tap a neighbouring square, swipe, or use the arrow keys. Six mazes that gently grow (4x4 up to 7x7),
   a star for each maze solved without using the hint, a 💡 hint that shows the next step,
   a happy finish dance, read-aloud of short instructions. Best stars saved in puppyPals.maze. */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.maze", ROUNDS = 6;
  var SIZES = [[4, 4], [4, 5], [5, 5], [5, 6], [6, 6], [6, 7]];
  var DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  var st = load(), dlg = $("mazepup"), round = 0, stars = 0, done = true, hinted = false, forced = null;
  var mz = null, pos = [0, 0], pup = null, moves = 0, lock = false, trail = [];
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
  function label() { var el = $("mazebest"); if (el) el.textContent = st.games ? "⭐ " + st.best + "/" + ROUNDS : ""; }
  function rnd(n) { return forced ? forced(n) : Math.floor(Math.random() * n); }
  function speak(text) {
    var s = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
    if (!s || window.PuppyMazeQuiet) return;
    try { s.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 1.3; s.speak(u); } catch (e) {}
  }
  function setNote(msg, cls) { var n = $("mznote"); n.textContent = msg; n.className = "colnote" + (cls ? " " + cls : ""); $("mzlive").textContent = msg; }
  function progress() { var s = ""; for (var i = 0; i < ROUNDS; i++) s += i < round ? (starGot[i] ? "⭐" : "🐾") : i === round && !done ? "🐶" : "⚪"; $("mzprog").textContent = s; }
  var starGot = [];
  // perfect maze by recursive backtracker; walls[r][c] = {up,down,left,right: true if wall}
  function generate(rows, cols) {
    var walls = [], seen = [], r, c;
    for (r = 0; r < rows; r++) { walls.push([]); seen.push([]); for (c = 0; c < cols; c++) { walls[r].push({ up: true, down: true, left: true, right: true }); seen[r].push(false); } }
    var OPP = { up: "down", down: "up", left: "right", right: "left" };
    var stack = [[0, 0]]; seen[0][0] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1], opts = [];
      Object.keys(DIRS).forEach(function (d) { var nr = cur[0] + DIRS[d][0], nc = cur[1] + DIRS[d][1]; if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen[nr][nc]) opts.push([d, nr, nc]); });
      if (!opts.length) { stack.pop(); continue; }
      var pick = opts[rnd(opts.length)];
      walls[cur[0]][cur[1]][pick[0]] = false; walls[pick[1]][pick[2]][OPP[pick[0]]] = false;
      seen[pick[1]][pick[2]] = true; stack.push([pick[1], pick[2]]);
    }
    return { rows: rows, cols: cols, walls: walls, goal: [rows - 1, cols - 1] };
  }
  function open(a, d) { return !mz.walls[a[0]][a[1]][d]; }
  function step(a, d) { return [a[0] + DIRS[d][0], a[1] + DIRS[d][1]]; }
  function key(a) { return a[0] + "," + a[1]; }
  // shortest path from a to goal (BFS); returns list of cells after a
  function pathFrom(a) {
    var prev = {}, q = [a]; prev[key(a)] = null;
    while (q.length) {
      var c = q.shift();
      if (c[0] === mz.goal[0] && c[1] === mz.goal[1]) break;
      for (var d in DIRS) if (open(c, d)) { var n = step(c, d); if (!(key(n) in prev)) { prev[key(n)] = c; q.push(n); } }
    }
    var out = [], k = key(mz.goal);
    if (!(k in prev)) return out;
    while (prev[k]) { var p = k.split(",").map(Number); out.unshift(p); k = key(prev[k]); }
    return out;
  }
  function cell(r, c) { return $("mzgrid").querySelector('[data-r="' + r + '"][data-c="' + c + '"]'); }
  function draw() {
    var g = $("mzgrid"), h = "";
    g.style.setProperty("--mzc", mz.cols); g.style.setProperty("--mzr", mz.rows);
    for (var r = 0; r < mz.rows; r++) for (var c = 0; c < mz.cols; c++) {
      var w = mz.walls[r][c], cls = "mzc" + (w.up ? " wu" : "") + (w.down ? " wd" : "") + (w.left ? " wl" : "") + (w.right ? " wr" : "");
      if (trail.indexOf(r + "," + c) >= 0) cls += " mztrail";
      var isGoal = r === mz.goal[0] && c === mz.goal[1], isPup = r === pos[0] && c === pos[1];
      var inner = isPup ? '<span class="mzpup">' + DogArt.svg(pup, { id: "mz-" + round + "-" + moves, title: false }) + "</span>" : isGoal ? '<span class="mzgoal">' + (round % 2 ? "🎾" : "🦴") + "</span>" : "";
      h += '<button type="button" class="' + cls + '" data-r="' + r + '" data-c="' + c + '" aria-label="Row ' + (r + 1) + ", column " + (c + 1) + (isPup ? ", the pup is here" : isGoal ? ", " + (round % 2 ? "ball" : "bone") : "") + '">' + inner + "</button>";
    }
    g.innerHTML = h;
  }
  function clearHint() { $("mzgrid").querySelectorAll(".mzhint").forEach(function (e) { e.classList.remove("mzhint"); }); }
  function paintRound() {
    hinted = false; lock = false; moves = 0; trail = []; pos = [0, 0];
    var s = SIZES[round]; mz = generate(s[0], s[1]);
    var p = B[rnd(B.length)]; pup = p;
    $("mzq").innerHTML = "Maze " + (round + 1) + " of " + ROUNDS + ": help <b>" + p.name + "</b> find its " + (round % 2 ? "ball 🎾" : "bone 🦴") + "!";
    $("mzplay").hidden = false; $("mzagain").hidden = true; $("mzhintbtn").disabled = false;
    draw(); setNote("Tap a square next to the pup, swipe, or use the arrow keys."); progress();
    if (round === 0) speak("Welcome to Pup Maze! Help the pup find its bone. Tap a square next to the pup, swipe, or use the arrow keys.");
  }
  function begin() { round = 0; stars = 0; done = false; starGot = []; $("mzstars").textContent = ""; paintRound(); }
  function bump(d) {
    var c = cell(pos[0], pos[1]); if (!c) return;
    c.classList.remove("mzbump"); void c.offsetWidth; c.classList.add("mzbump", "mzb-" + d);
    if (window.PuppySound) PuppySound.play("oops");
  }
  function move(d) {
    if (done || lock || !mz || !DIRS[d]) return false;
    if (!open(pos, d)) { bump(d); return false; }
    clearHint();
    trail.push(pos[0] + "," + pos[1]);
    pos = step(pos, d); moves++;
    draw();
    if (window.PuppySound) PuppySound.play("pop");
    if (pos[0] === mz.goal[0] && pos[1] === mz.goal[1]) arrive();
    return true;
  }
  function arrive() {
    lock = true; var star = !hinted; starGot[round] = star; if (star) stars++;
    var c = cell(pos[0], pos[1]); if (c) c.classList.add("mzwin");
    var line = (star ? "⭐ " : "🐾 ") + "Yay! " + pup.name + " found its " + (round % 2 ? "ball" : "bone") + "!" + (star ? "" : " Well done with a little help.");
    setNote(line, "colyay"); speak("Yay! " + pup.name + " found its " + (round % 2 ? "ball" : "bone") + "!");
    if (window.PuppySound) { PuppySound.play("yay"); PuppySound.play("bark", pup); }
    round++; progress();
    var next = function () { if (!dlg.open || done) return; if (round >= ROUNDS) finish(); else paintRound(); };
    if (window.PuppyMazeFast) next(); else setTimeout(next, 1800);
  }
  function hint() {
    if (done || lock || !mz) return null;
    var pth = pathFrom(pos); if (!pth.length) return null;
    hinted = true; clearHint();
    var n = pth[0], el = cell(n[0], n[1]); if (el) el.classList.add("mzhint");
    var dir = Object.keys(DIRS).filter(function (d) { var s = step(pos, d); return s[0] === n[0] && s[1] === n[1]; })[0];
    setNote("💡 Go " + dir + "! The glowing square is the next step."); speak("Go " + dir + "!");
    return { cell: n, dir: dir };
  }
  function finish() {
    done = true; st.games += 1;
    var newBest = stars > st.best; if (newBest) st.best = stars;
    save(); label(); progress();
    $("mzplay").hidden = true; $("mzagain").hidden = false;
    $("mzq").textContent = "All mazes done! 🥰";
    var msg = "You solved " + ROUNDS + " mazes and got " + stars + " of " + ROUNDS + " stars" + (stars === ROUNDS ? ". Maze master! 🏆" : "!");
    if (newBest && st.games > 1) msg += " New best!";
    setNote(msg, "colyay"); speak(msg.replace(/[⭐🐾🏆🥰💡]/g, ""));
    $("mzstars").textContent = "⭐".repeat(stars) + "☆".repeat(ROUNDS - stars);
    if (window.PuppySound) PuppySound.play("fanfare");
    if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🌀 " + stars + "/" + ROUNDS + " maze stars!");
    $("mzagain").focus({ preventScroll: true });
  }
  function tapCell(r, c) {
    if (done || lock) return;
    for (var d in DIRS) { var s = step(pos, d); if (s[0] === r && s[1] === c) { if (open(pos, d)) move(d); else bump(d); return; } }
  }
  $("mzgrid").addEventListener("click", function (e) { var t = e.target.closest(".mzc"); if (t) tapCell(Number(t.dataset.r), Number(t.dataset.c)); });
  var sx = 0, sy = 0, swiping = false;
  $("mzgrid").addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; swiping = true; swallow = false; });
  $("mzgrid").addEventListener("pointerup", function (e) {
    if (!swiping) return; swiping = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 24) {
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      swallow = true; setTimeout(function () { swallow = false; }, 400);
    } else if (e.pointerType && e.pointerType !== "mouse") { // touch/pen: act on release, since a click may not follow a swipe
      var t = document.elementFromPoint(e.clientX, e.clientY); t = t && t.closest(".mzc");
      if (t) { tapCell(Number(t.dataset.r), Number(t.dataset.c)); swallow = true; setTimeout(function () { swallow = false; }, 400); }
    }
  });
  var swallow = false;
  $("mzgrid").addEventListener("click", function (e) { if (swallow) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  $("mzgrid").addEventListener("pointercancel", function () { swiping = false; });
  document.addEventListener("keydown", function (e) {
    if (!dlg.open) return;
    var m = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key];
    if (m && !done) { e.preventDefault(); move(m); }
  });
  // touch taps don't always produce a click after a swipe on the maze, so buttons also act on touch release
  function touchButton(id, fn) {
    var skip = false;
    $(id).addEventListener("pointerup", function (e) { if (e.pointerType && e.pointerType !== "mouse") { skip = true; setTimeout(function () { skip = false; }, 500); fn(); } });
    $(id).onclick = function () { if (skip) { skip = false; return; } fn(); };
  }
  touchButton("mzhintbtn", hint);
  $("mazebtn").onclick = function () { st = load(); begin(); dlg.showModal(); $("mzgrid").focus({ preventScroll: true }); };
  touchButton("mzagain", function () { begin(); $("mzgrid").focus({ preventScroll: true }); });
  touchButton("mzclose", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { done = true; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} $("mazebtn").focus({ preventScroll: true }); });
  label();
  window.PuppyMaze = {
    current: function () { return done || !mz ? null : { round: round, pos: pos.slice(), goal: mz.goal.slice(), rows: mz.rows, cols: mz.cols, moves: moves, hinted: hinted, stars: stars, walls: JSON.parse(JSON.stringify(mz.walls)) }; },
    path: function () { return mz && !done ? pathFrom(pos) : []; },
    move: move, hint: hint, get: function () { return JSON.parse(JSON.stringify(st)); },
    setRandom: function (fn) { forced = typeof fn === "function" ? fn : null; }, rounds: ROUNDS, sizes: SIZES
  };
})();
