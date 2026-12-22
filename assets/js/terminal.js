/* The prompt at the foot of the page: prints lines, keeps the page receding as
   the conversation grows, and hands each reply's flags to EGGS. */
(function () {
  "use strict";

  var log     = document.getElementById("log"),
      input   = document.getElementById("in"),
      page    = document.getElementById("page"),
      started = false,
      turns   = 0,
      tracked = false;   // "someone actually talked to it", once per load

  function line(text, cls) {
    var d = document.createElement("div");
    d.className = cls;
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  // Each exchange dims the page a little further, to a floor -- it never
  // disappears, and the first message is barely a change.
  function recede() {
    turns++;
    page.style.opacity = Math.max(0.16, 1 - 0.12 * turns).toFixed(2);
    page.style.transform = "translateY(-" + (turns * 10) + "px)";
  }

  function begin() {
    if (started) return;
    started = true;
    showHint(false);               // the invitation has been accepted

    // Not reset by `clear`: this counts visitors who engaged, not conversations.
    if (!tracked) {
      tracked = true;
      if (window.umami) { try { umami.track("chat-started"); } catch (e) {} }
    }
  }

  // The hint sits over the input (see .field in site.css); it goes away
  // while you type and once the conversation starts.
  var hint = document.getElementById("hint");
  function showHint(on) { hint.classList.toggle("off", !on); }
  input.addEventListener("input", function () {
    showHint(!started && !input.value);
  });

  var commands = {
    help: function () {
      line("keywords: tinkerbench, thinking machines, rubrics, reward hacking, negation, benchmarks, scale, stanford, arizona", "e");
      line("commands: help, whoami, ls, clear, exit", "e");
    },
    whoami: function () { line("guest", "e"); },
    ls: function () { line("bio  publications  email  scholar  github  linkedin  x", "e"); },
    clear: function () {
      log.innerHTML = "";
      started = false;
      turns = 0;
      page.style.opacity = "";
      page.style.transform = "";
      page.classList.remove("show-mhr");
      showHint(!input.value);
    },
    exit: function () { commands.clear(); }
  };

  EGGS.init({ line: line, page: page });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { commands.clear(); return; }
    if (e.key !== "Enter") return;

    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    begin();
    recede();
    var question = line(text, "u");
    EGGS.rubricMet("talk");

    var cmd = text.toLowerCase().replace(/[^a-z]/g, "");
    if (commands[cmd]) { commands[cmd](); return; }

    // A beat before replying -- instant answers read as a lookup table.
    setTimeout(function () {
      if (!question.isConnected) return;
      var r = ELIZA.respond(text);
      line(r.text, "e");
      ["negate", "storm", "desert", "ego", "hack", "rgsd", "onrub", "mhr"]
        .forEach(function (k) { if (r[k]) EGGS[k](); });
    }, 260);
  });

  // Focus the prompt on desktop only; on touch this would open the keyboard
  // the moment the page loads.
  if (matchMedia("(hover: hover)").matches) input.focus();
  document.addEventListener("click", function (e) {
    if (e.target.closest("a, button, #rubric, .photo")) return;
    input.focus();
  });

  console.log(
    "%cyou opened the console. that's the kind of thing i'd do too.\nsay hi: mhrmhr2004@gmail.com",
    "font:13px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace"
  );
})();
