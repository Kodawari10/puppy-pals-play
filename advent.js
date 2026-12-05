/* 🎄 Advent windows: 24 little paper windows. In December a new one is ready each day.
   Open it and a pup peeks out with a hello and a tiny charm. Missed days can be caught up
   through January 6. Saved in localStorage (puppyPals.advent). */
(function () {
  "use strict";
  var B = window.BREEDS, $ = function (id) { return document.getElementById(id); };
  var KEY = "puppyPals.advent", WINDOWS = 24, MAX_YEARS = 4, COLS = 6;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var CHARMS = [
    { id: "snow", emoji: "❄️", name: "snowflake" },
    { id: "bell", emoji: "🔔", name: "bell" },
    { id: "star", emoji: "⭐", name: "star" },
    { id: "mitten", emoji: "🧤", name: "mitten" },
    { id: "cocoa", emoji: "☕", name: "cocoa cup" },
    { id: "candle", emoji: "🕯️", name: "candle" },
    { id: "candy", emoji: "🍬", name: "candy" },
    { id: "holly", emoji: "🌿", name: "holly sprig" }
  ];
  var forced = null;

  function byId(id) { return B.filter(function (b) { return b.id === id; })[0] || null; }
  function asBreed(b) { return typeof b === "string" ? byId(b) : b; }
  function charmOf(id) { return CHARMS.filter(function (c) { return c.id === id; })[0] || null; }
  function nick(b) { return window.PuppyPals && PuppyPals.nick ? PuppyPals.nick(b.id) : ""; }
  function who(b) {
    var n = nick(b), trait = (b.traits && b.traits[0] ? b.traits[0] : "sweet").toLowerCase();
    return n ? n + " the " + b.name : "the " + trait + " " + b.name;
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
  function hash(s) {
    var h = 2166136261, i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function parseDate(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    var d = new Date(y, mo - 1, da);
    if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
    return d;
  }
  function fmtDate(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function todayKey() { return forced && parseDate(forced) ? forced : fmtDate(new Date()); }
  function prettyDate(key) { var d = parseDate(key); return d ? MONTHS[d.getMonth()] + " " + d.getDate() : ""; }
  // December belongs to that year. January 1–6 still belongs to the December just passed.
  function seasonYear(date) {
    var d = parseDate(date);
    if (!d) return 0;
    if (d.getMonth() === 11) return d.getFullYear();
    if (d.getMonth() === 0 && d.getDate() <= 6) return d.getFullYear() - 1;
    return 0;
  }
  function readyCount(date) {
    var d = parseDate(date), year = seasonYear(date);
    if (!d || !year) return 0;
    if (d.getMonth() === 11) return Math.min(WINDOWS, d.getDate());
    return WINDOWS;
  }
  function hello(b) {
    if (window.PuppyWorld && PuppyWorld.countriesOf && PuppyWorld.countries) {
      var ids = PuppyWorld.countriesOf(b) || [];
      if (ids.length) {
        var row = PuppyWorld.countries().filter(function (c) { return c.id === ids[0]; })[0];
        if (row && row.hi) return row.hi;
      }
    }
    return "Hello!";
  }
  function planYear(year) {
    year = Number(year);
    if (!B.length || !isFinite(year)) return [];
    var ids = [], h = hash("advent" + year), i = 0;
    while (ids.length < WINDOWS && i < B.length * 4) {
      var id = B[(h + i * 13) % B.length].id;
      if (ids.indexOf(id) < 0) ids.push(id);
      i++;
    }
    return ids;
  }
  function plan(year, n) {
    n = Number(n);
    if (n < 1 || n > WINDOWS) return null;
    var ids = planYear(year);
    if (!ids[n - 1]) return null;
    return { pup: ids[n - 1], charm: CHARMS[hash("charm" + year + "-" + n) % CHARMS.length].id };
  }
  function note(breed, n, charmId) {
    var b = asBreed(breed), c = charmOf(charmId);
    n = Number(n);
    if (!b || !c || n < 1 || n > WINDOWS) return "";
    return hello(b) + " " + cap(who(b)) + " peeks out of window " + n + " and leaves you a " + c.name + ".";
  }
  function goodYear(y) { return /^\d{4}$/.test(String(y)) && Number(y) >= 2000 && Number(y) <= 9999; }
  function trim(years) {
    var keys = Object.keys(years).sort();
    while (keys.length > MAX_YEARS) delete years[keys.shift()];
  }
  function load() {
    var raw; try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    var years = {};
    if (raw && raw.years && typeof raw.years === "object" && !Array.isArray(raw.years)) {
      Object.keys(raw.years).forEach(function (y) {
        var bag = raw.years[y];
        if (!goodYear(y) || !bag || typeof bag !== "object" || Array.isArray(bag)) return;
        var keep = {};
        Object.keys(bag).forEach(function (n) {
          var v = bag[n], num = Number(n);
          if (num < 1 || num > WINDOWS || String(num) !== String(Number(n)) || !v || typeof v !== "object") return;
          if (!byId(v.pup) || !charmOf(v.charm)) return;
          keep[String(num)] = { pup: v.pup, charm: v.charm };
        });
        if (Object.keys(keep).length) years[String(Number(y))] = keep;
      });
    }
    trim(years);
    return { years: years };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function savedOf(year, n) {
    var y = st.years[String(year)];
    return y && y[String(n)] ? y[String(n)] : null;
  }
  function count(year) {
    var y = st.years[String(year)];
    return y ? Object.keys(y).length : 0;
  }
  function displayYear(date) {
    var s = seasonYear(date);
    if (s) return s;
    var years = Object.keys(st.years).map(Number).filter(goodYear).sort(function (a, b) { return b - a; });
    if (years.length) return years[0];
    var d = parseDate(date);
    return d ? d.getFullYear() : new Date().getFullYear();
  }
  function label() {
    var el = $("adventbest"), n = count(displayYear(todayKey()));
    if (el) el.textContent = n ? n + " of 24" : "";
  }
  function record(year, n) {
    var p = plan(year, n);
    if (!goodYear(year) || !p || !byId(p.pup) || !charmOf(p.charm)) return false;
    var y = String(Number(year));
    if (!st.years[y]) st.years[y] = {};
    if (!st.years[y][String(n)]) st.years[y][String(n)] = { pup: p.pup, charm: p.charm };
    trim(st.years); save(); label();
    return true;
  }

  var st = load(), dlg = $("advent");

  function skyLine(date) {
    var d = parseDate(date), ready = readyCount(date), year = displayYear(date), n = count(year);
    if (!d) return "";
    if (d.getMonth() === 11 && ready < WINDOWS) return prettyDate(date) + " · " + ready + (ready === 1 ? " window is ready" : " windows are ready");
    if (seasonYear(date) && n === WINDOWS) return prettyDate(date) + " · the whole house is glowing";
    if (seasonYear(date)) return prettyDate(date) + " · every window can still be opened";
    return n ? "The windows are resting until December · " + n + (n === 1 ? " charm kept" : " charms kept") : "The windows open again in December";
  }
  function art(b, n) {
    var d = window.PuppyPals && PuppyPals.dressed ? PuppyPals.dressed(b) : b;
    return DogArt.svg(d, { id: "av-" + n + "-" + b.id, title: false });
  }
  function say(msg) { $("alive").textContent = msg; }
  function setNote(msg) { $("anote").textContent = msg; say(msg); }
  function snow() {
    var box = $("asnow");
    box.innerHTML = "";
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ["❄️", "✨", "❄️", "⭐", "❄️"].forEach(function (bit, i) {
      var s = document.createElement("span");
      s.textContent = bit;
      s.style.setProperty("--i", String(i));
      box.appendChild(s);
    });
  }
  function paint() {
    var date = todayKey(), year = displayYear(date), ready = readyCount(date);
    $("asky").textContent = skyLine(date);
    dlg.dataset.year = String(year);
    dlg.dataset.ready = String(ready);
    $("awins").innerHTML = "";
    var i;
    for (i = 1; i <= WINDOWS; i++) {
      var saved = savedOf(year, i), open = !!saved, soon = !open && i > ready;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "awin" + (open ? " open" : soon ? " soon" : " ready") + (i === ready ? " today" : "");
      btn.dataset.n = String(i);
      btn.setAttribute("aria-pressed", open ? "true" : "false");
      var charm = open ? charmOf(saved.charm) : null;
      btn.setAttribute("aria-label", open
        ? "Window " + i + ", open, " + charm.name
        : soon
          ? (ready ? "Window " + i + ", opens on December " + i : "Window " + i + ", opens in December")
          : "Window " + i + ", ready to open");
      var num = document.createElement("span");
      num.className = "anum";
      num.textContent = String(i);
      var mark = document.createElement("span");
      mark.className = "amark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = open ? charm.emoji : soon ? "·" : "🎁";
      btn.appendChild(num);
      btn.appendChild(mark);
      $("awins").appendChild(btn);
    }
    label();
  }
  function showSaved(year, n, fresh) {
    var saved = savedOf(year, n), b = saved && byId(saved.pup), c = saved && charmOf(saved.charm);
    if (!b || !c) return;
    $("areveal").hidden = false;
    $("aart").innerHTML = art(b, n);
    $("acharmline").textContent = c.emoji + " " + c.name;
    var line = note(b, n, c.id);
    var ready = readyCount(todayKey());
    if (fresh && n === ready && ready < WINDOWS && seasonYear(todayKey())) line += " Window " + (n + 1) + " opens tomorrow.";
    setNote(line);
    $("ameet").hidden = false;
    $("ameet").textContent = "Meet the " + b.name + " 🐾";
    $("ameet").dataset.id = b.id;
    if (fresh) snow();
  }
  function focusWin(n) {
    var btn = n ? $("awins").querySelector('.awin[data-n="' + n + '"]') : null;
    btn = btn || $("awins").querySelector(".awin.today:not(.open)") || $("awins").querySelector(".awin.ready:not(.open)") || $("awins").querySelector(".awin");
    if (btn) btn.focus({ preventScroll: true });
  }
  function shake(n) {
    var btn = $("awins").querySelector('.awin[data-n="' + n + '"]');
    if (!btn) return;
    btn.classList.remove("awiggle"); void btn.offsetWidth; btn.classList.add("awiggle");
  }
  function begin() {
    $("areveal").hidden = true;
    $("ameet").hidden = true;
    $("aart").innerHTML = "";
    $("acharmline").textContent = "";
    $("asnow").innerHTML = "";
    paint();
    var date = todayKey(), ready = readyCount(date), year = displayYear(date);
    if (ready && !savedOf(year, ready)) setNote("Window " + ready + " is ready. Tap it!");
    else if (count(year)) setNote(count(year) === WINDOWS ? "All 24 windows are open. Tap one to peek again." : "Tap an open window to peek again.");
    else setNote(skyLine(date));
  }
  function peek(n) {
    n = Number(n);
    if (n < 1 || n > WINDOWS) return;
    var date = todayKey(), year = displayYear(date), saved = savedOf(year, n), ready = readyCount(date);
    if (!saved && n > ready) {
      setNote(ready ? "Window " + n + " opens on December " + n + ". Come back then!" : "The windows open again in December.");
      shake(n);
      if (window.PuppySound) PuppySound.play("oops");
      return;
    }
    var fresh = false;
    if (!saved) {
      if (!record(year, n)) return;
      fresh = true;
      saved = savedOf(year, n);
    }
    paint();
    showSaved(year, n, fresh);
    focusWin(n);
    var b = byId(saved.pup);
    if (fresh && count(year) === WINDOWS) {
      if (window.PuppySound) PuppySound.play("fanfare");
      if (window.PuppyPals && PuppyPals.toast) PuppyPals.toast("🎄 All 24 windows are open. What a glowing little house!");
    } else if (fresh) {
      if (window.PuppySound) PuppySound.play("bark", b);
    } else if (window.PuppySound) PuppySound.play("pop");
  }

  $("awins").addEventListener("click", function (e) {
    var t = e.target.closest(".awin"); if (!t) return;
    peek(t.dataset.n);
  });
  $("ameet").onclick = function () {
    var id = $("ameet").dataset.id;
    if (!id || !window.PuppyPals) return;
    dlg.dataset.meeting = "1"; dlg.close(); delete dlg.dataset.meeting;
    PuppyPals.openBreed(id);
  };
  $("adventbtn").onclick = function () {
    st = load(); begin(); dlg.showModal(); focusWin(0);
  };
  $("aclose").onclick = function () { dlg.close(); };
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (!dlg.dataset.meeting) $("adventbtn").focus({ preventScroll: true }); });
  dlg.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var dir = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (!dir) return;
    var wins = [].slice.call($("awins").querySelectorAll(".awin"));
    if (!wins.length) return;
    e.preventDefault();
    var i = wins.indexOf(document.activeElement);
    if (i < 0) i = 0;
    else i = Math.max(0, Math.min(wins.length - 1, i + dir));
    wins[i].focus({ preventScroll: true });
  });
  label();
  window.PuppyAdvent = {
    charms: function () { return CHARMS.map(function (c) { return { id: c.id, emoji: c.emoji, name: c.name }; }); },
    windows: WINDOWS, maxYears: MAX_YEARS,
    plan: plan, planYear: planYear, note: note,
    seasonYear: seasonYear, readyCount: readyCount,
    today: todayKey, setToday: function (k) { forced = parseDate(k) ? k : null; label(); },
    get: function () { return JSON.parse(JSON.stringify(st)); },
    count: count, record: record, displayYear: function () { return displayYear(todayKey()); }
  };
})();
