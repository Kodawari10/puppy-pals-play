/* 🐶 Jump to the pups: the games menu is long on phones, so a little pill under the title skips
   straight to the search box and the gallery, and a floating "⬆ Games" button appears once you are
   scrolling through the pups to hop back up. No saving, works offline. Reduced motion jumps instantly. */
(function () {
  "use strict";
  var controls = document.querySelector(".controls"), hero = document.querySelector(".hero"), sub = hero && hero.querySelector(".sub");
  if (!controls || !hero || !sub) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function go(el, focusEl) {
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); } }
  }
  var total = document.getElementById("total");
  var jump = document.createElement("button");
  jump.type = "button"; jump.id = "jumpbtn"; jump.className = "jumpbtn";
  function label() { var n = total ? total.textContent : ""; jump.textContent = "🐶 See all " + n + " pups ↓"; }
  label();
  sub.insertAdjacentElement("afterend", jump);
  jump.addEventListener("click", function () { go(controls, document.getElementById("q")); });

  var up = document.createElement("button");
  up.type = "button"; up.id = "upbtn"; up.className = "upbtn"; up.hidden = true;
  up.textContent = "⬆ Games"; up.setAttribute("aria-label", "Back up to the games");
  document.body.appendChild(up);
  up.addEventListener("click", function () { go(hero, document.getElementById("quizbtn")); });
  function check() {
    var past = hero.getBoundingClientRect().bottom < -40; // the games menu is out of sight (the filter bar is sticky on big screens)
    if (up.hidden === past) up.hidden = !past;
  }
  var queued = false;
  window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; check(); }); } }, { passive: true });
  check();
  window.PP_JUMP = { check: check };
})();
