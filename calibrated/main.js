// Calibrated: page behavior. The rules of the two exercises are in exercises.js.
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const scrollTo = (element, block = "start") =>
    element.scrollIntoView({ behavior: reduceMotion.matches ? "instant" : "smooth", block });

  // el("p", { class: "x" }, "text", child, ...)
  function el(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (value === null || value === undefined || value === false) continue;
      if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
      else node.setAttribute(name, value === true ? "" : value);
    }
    node.append(...children.filter(child => child !== null && child !== undefined));
    return node;
  }
  const button = (text, onclick, className = "btn btn-plain") => el("button", { type: "button", class: className, onclick }, text);

  function ordinaryClick(event) {
    return !event.defaultPrevented && event.button === 0 &&
      !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }

  /* ---------- Films ---------- */

  // A lesson may have no film. Each film keeps its slate until it can play.
  function setUpFilm(box) {
    const video = $("video", box);
    const cover = $(".film-cover", box);
    const status = box.nextElementSibling;
    let missing = false;

    const poster = new Image();
    poster.onload = () => box.classList.add("has-poster");
    poster.src = video.poster;

    function unavailable() {
      missing = true;
      box.classList.remove("is-playing");
      status.textContent = "This film is not online yet. The transcript is below.";
    }
    function play() {
      if (missing || video.error) return unavailable();
      const hadFocus = document.activeElement === cover;
      box.classList.add("is-playing");
      if (hadFocus) video.focus({ preventScroll: true });
      video.play().catch(error => { if (error.name === "NotSupportedError") unavailable(); });
    }
    cover.addEventListener("click", play);
    video.addEventListener("error", () => { missing = true; if (box.classList.contains("is-playing")) unavailable(); });
    video.addEventListener("play", () => {
      box.classList.add("is-playing");
      for (const other of films) if (other.video !== video) other.video.pause();
    });
    return { box, video, play };
  }
  const films = [];
  $$("[data-film]").forEach(box => films.push(setUpFilm(box)));
  const filmIn = panel => films.find(film => panel.contains(film.box));

  /* ---------- Tabs ---------- */

  const tabBox = $("[data-tabs]");
  const tabs = $$("a", tabBox).map(tab => ({ tab, hash: tab.hash, panel: document.getElementById(tab.hash.slice(1)) }));
  const barLinks = $$(".bar a");
  let active = -1;
  let inView = "lessons";

  function markBar() {
    const current = inView === "lessons" ? tabs[active].hash : "#" + inView;
    barLinks.forEach(link => {
      if (link.hash === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function select(index) {
    if (index === active) return;
    active = index;
    tabs.forEach(({ tab, panel }, position) => {
      const selected = position === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (!selected) filmIn(panel)?.video.pause();
    });
    markBar();
  }

  function go(hash) {
    if (location.hash !== hash) history.pushState(history.state, "", hash);
  }
  const tabFor = hash => tabs.findIndex(entry => entry.hash === hash);

  tabBox.setAttribute("role", "tablist");
  tabs.forEach(({ tab, hash, panel }, index) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", hash.slice(1));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const last = tabs.length - 1;
      const target = { ArrowLeft: index ? index - 1 : last, ArrowRight: index < last ? index + 1 : 0, Home: 0, End: last, " ": index }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target);
      go(tabs[target].hash);
      tabs[target].tab.focus({ preventScroll: true });
    });
  });

  // Shows a lesson from elsewhere on the page: switch, scroll to the tabs, focus its heading.
  function openLesson(index, { focus = true, smooth = true } = {}) {
    select(index);
    const top = $(".panel");
    if (smooth) scrollTo(top);
    else top.scrollIntoView({ behavior: "instant", block: "start" });
    if (focus) $("h3", tabs[index].panel).focus({ preventScroll: true });
  }

  // Opens a closed detail block before it is scrolled to.
  function openTarget(hash) {
    const target = hash.length > 1 && document.getElementById(hash.slice(1));
    const closed = target && target.closest("details:not([open])");
    if (closed) closed.open = true;
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href^='#']");
    if (!link || !ordinaryClick(event)) return;
    const index = tabFor(link.hash);
    if (index < 0) return openTarget(link.hash);
    event.preventDefault();
    go(link.hash);
    if (link.hasAttribute("data-play-first")) {
      select(index);
      const film = filmIn(tabs[index].panel);
      scrollTo(film.box, "center");
      film.play();
    } else if (tabBox.contains(link)) select(index);
    else openLesson(index);
  });

  function syncLocation() {
    const index = tabFor(location.hash);
    if (index >= 0) select(index);
    else if (!location.hash) select(0);
    else openTarget(location.hash);
  }
  const first = tabFor(location.hash);
  select(Math.max(0, first));
  window.addEventListener("popstate", syncLocation);
  window.addEventListener("hashchange", syncLocation);
  window.addEventListener("load", () => {
    if (first >= 0) openLesson(first, { focus: false, smooth: false });
    requestAnimationFrame(() => document.documentElement.classList.add("is-loaded"));
  });

  // Highlights the current section in the bar as each one crosses the upper third of the screen.
  const sections = ["lessons", "plan", "current"].map(id => document.getElementById(id));
  const bar = $(".bar-in");
  const watcher = new IntersectionObserver(() => {
    const line = innerHeight * 0.35;
    const now = sections.filter(section => section.getBoundingClientRect().top <= line).pop() || sections[0];
    if (now.id === inView) return;
    inView = now.id;
    markBar();
    const left = inView === "lessons" ? 0 : $("a[aria-current]", bar).offsetLeft - 40;
    bar.scrollTo({ left, behavior: reduceMotion.matches ? "instant" : "smooth" });
  }, { rootMargin: "-35% 0px -65% 0px" });
  sections.forEach(section => watcher.observe(section));

  /* ---------- Nine duties ---------- */

  // One open text per row, so each one sits directly under its own card.
  const duties = $$("button.duty-link").map(control => {
    const panel = document.getElementById(control.getAttribute("aria-controls"));
    const show = open => {
      control.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
    };
    show(false);
    return { control, panel, show };
  });
  duties.forEach(({ control, panel, show }) => control.addEventListener("click", () => {
    const open = panel.hidden;
    duties.filter(other => other.panel.dataset.row === panel.dataset.row).forEach(other => other.show(false));
    show(open);
  }));

  /* ---------- Practice question ---------- */

  $$("[data-question]").forEach(question => {
    const options = $$(".option", question);
    options.forEach(option => $("button", option).addEventListener("click", () => {
      if (question.classList.contains("is-answered")) return;
      question.classList.add("is-answered");
      options.forEach(entry => {
        const chosen = entry === option;
        const key = entry.dataset.option === question.dataset.key;
        const marks = $(".marks", entry);
        entry.classList.toggle("is-chosen", chosen);
        entry.classList.toggle("is-key", key);
        if (chosen) marks.append(el("span", { class: "mark mark-you" }, "Your answer"));
        if (key) marks.append(el("span", { class: "mark mark-ok" }, "Correct"));
        marks.hidden = !marks.childNodes.length;
        $(".why", entry).hidden = false;
        $("button", entry).setAttribute("aria-disabled", "true");
      });
      $(".q-test", question).hidden = false;
      $("[data-question-live]", question).textContent =
        "Your answer: " + option.dataset.option + ". " + $(".why", option).textContent;
    }));
  });

  /* ---------- Exercise 1: Fix this outreach email ---------- */

  (function outreach(root) {
    const rules = window.Calibrated.outreach;
    const text = rules.strings;
    const fill = window.Calibrated.fill;
    let state = rules.start();
    let timers = [];
    let noteTimer = 0;

    const progress = el("span");
    const words = el("span");
    const live = el("p", { class: "sr", "aria-live": "polite" });
    const hintLine = el("p", { class: "hint-line", "aria-hidden": "true" });
    const title = el("h4", { class: "ex-title", tabindex: "-1" }, text.title);
    const email = el("div", { class: "email", role: "group", "aria-label": text.emailLabel });
    const list = el("ol");
    const empty = el("p", { class: "empty" }, text.findingsEmpty);
    const helpers = el("div", { class: "helpers" },
      button(text.hint, showOne), button(text.fixAll, fixAll), button(text.reset, reset), hintLine);
    const endBox = el("div", { class: "end ex1-end", hidden: true });
    const limits = () => el("div", { class: "limits" }, el("p", {}, text.limits), el("p", {}, text.limitsSource), el("p", {}, text.noAdd));

    root.append(
      el("div", { class: "ex-head" }, title, el("p", {}, text.intro), el("p", { class: "ex-small" }, text.fiction)),
      el("div", { class: "ex1-grid" },
        el("div", {}, el("div", { class: "counts" }, progress, words), email, helpers, endBox),
        el("div", { class: "findings" }, el("h5", {}, text.findingsTitle), empty, list, limits())),
      live);

    const nodes = {};
    function segmentNode(id) {
      const node = el("span", { class: "seg", "data-seg": id });
      nodes[id] = node;
      return node;
    }
    function buildEmail() {
      email.replaceChildren(
        el("div", { class: "em-row em-subject" }, el("span", { class: "em-label" }, "Subject:"), segmentNode("S1"), " ", segmentNode("S2")),
        ...rules.bodyLayout.map(ids => {
          const row = el("div", { class: "em-row" });
          ids.forEach((id, index) => row.append(...(index ? [" "] : []), segmentNode(id)));
          return row;
        }));
      rules.segments.forEach(segment => drawSegment(segment.id));
    }

    function segmentContent(id) {
      const { link } = rules.segmentById(id);
      const value = rules.segmentText(state, id);
      if (link) return [value.slice(0, -link.length), el("span", { class: "fake-link" }, link)];
      return value.split("\n").flatMap((line, index) => (index ? [el("br"), line] : [line]));
    }

    function drawSegment(id) {
      const node = nodes[id];
      const status = rules.segmentStatus(state, id);
      if (node.dataset.status === status) return;
      const wasDrawn = Boolean(node.dataset.status);
      node.dataset.status = status;
      node.classList.remove("is-outlined");
      const label = rules.segmentLabel(state, id);
      if (status === "removed") {
        node.replaceChildren(el("span", { class: "sr", tabindex: "-1" }, label));
      } else if (status === "fixed") {
        const control = $("button", node);
        control.setAttribute("aria-label", label);
        control.setAttribute("aria-disabled", "true");
        $("label", node).replaceChildren(...segmentContent(id));
        node.classList.add("is-fixed");
        node.classList.toggle("is-new", wasDrawn);
        node.append(el("span", { class: "fixed-tag", "aria-hidden": "true" }, "Fixed"));
      } else {
        node.classList.remove("is-fixed", "is-new");
        node.replaceChildren(
          el("button", { type: "button", id: "seg-" + id, "aria-label": label, onclick: () => click(id) }),
          el("label", { for: "seg-" + id, "aria-hidden": "true" }, ...segmentContent(id)));
      }
      const row = node.parentNode;
      row.classList.toggle("is-empty", !row.classList.contains("em-subject") && !$("label", row));
    }

    function drawCounts() {
      progress.textContent = fill(text.progress, { n: state.made.length });
      words.textContent = fill(text.words, { w: rules.bodyWords(state) });
      empty.hidden = state.made.length > 0;
    }

    function addFinding(id) {
      const fix = rules.fixes[id];
      list.append(el("li", { class: "finding" }, el("b", {}, fix.label),
        ...fix.findings.flatMap(({ text: line, metric }) => [
          el("p", {}, line),
          el("span", { class: "metric" }, el("span", { "aria-hidden": "true" }, metric), el("span", { class: "sr" }, "Metric: " + metric.toLowerCase() + "."))
        ])));
    }

    function hideNote() {
      clearTimeout(noteTimer);
      $(".keep-note", email)?.remove();
    }
    function showNote(id, message) {
      const row = nodes[id].parentNode;
      row.append(el("div", { class: "keep-note" + (id === "B9" ? " is-above" : ""), "aria-hidden": "true" }, message));
      noteTimer = setTimeout(hideNote, 6000);
    }

    function focusSegment(id) {
      $("button, span[tabindex]", nodes[id]).focus({ preventScroll: true });
    }

    // Applies the new state after one fix. Returns true when the email is finished.
    function afterFix(next, fix) {
      state = next;
      rules.segments.forEach(segment => drawSegment(segment.id));
      drawCounts();
      addFinding(fix);
      hintLine.textContent = "";
      const result = rules.result(state);
      live.textContent = rules.fixAnnouncement(state, fix) + (result.done ? " All six fixes made. " + result.line : "");
      if (result.done) finish(result);
      return result.done;
    }

    function click(id) {
      if (timers.length) return;
      hideNote();
      const outcome = rules.clickSegment(state, id);
      if (outcome.kind === "keep") {
        showNote(id, outcome.message);
        live.textContent = outcome.message;
        focusSegment(id);
      } else if (outcome.kind === "fix" && !afterFix(outcome.state, outcome.fix)) focusSegment(id);
    }

    function showOne() {
      if (timers.length) return;
      hideNote();
      const { state: next, segment } = rules.showOne(state);
      state = next;
      nodes[segment].classList.add("is-outlined");
      const message = "Outlined: " + rules.segmentById(segment).part + ".";
      hintLine.textContent = message;
      live.textContent = message;
      const control = $("button", nodes[segment]);
      control.focus({ preventScroll: true });
      const box = nodes[segment].getBoundingClientRect();
      if (box.top < 70 || box.bottom > innerHeight) scrollTo(nodes[segment], "center");
    }

    function fixAll() {
      if (timers.length) return;
      hideNote();
      const left = rules.remainingFixes(state);
      const step = fix => afterFix(rules.makeFix(state, fix, "shown"), fix);
      if (reduceMotion.matches) return left.forEach(step);
      $$("button", helpers).slice(0, 2).forEach(control => control.setAttribute("aria-disabled", "true"));
      timers = left.map((fix, index) => setTimeout(() => step(fix), index * 250));
    }

    function finish(result) {
      timers = [];
      const heading = el("h5", { tabindex: "-1" }, text.endTitle);
      endBox.replaceChildren(heading,
        el("p", { class: "key" }, result.line),
        el("p", {}, text.endWhat),
        el("div", { class: "end-actions" },
          el("a", { class: "btn btn-next", href: "#lesson-301" }, text.endNext), button(text.reset, reset)));
      helpers.hidden = true;
      endBox.hidden = false;
      heading.focus({ preventScroll: true });
      const box = heading.getBoundingClientRect();
      if (box.top < 70 || box.bottom > innerHeight - 40) scrollTo(email);
    }

    function reset(event) {
      timers.forEach(clearTimeout);
      timers = [];
      hideNote();
      state = rules.start();
      list.replaceChildren();
      endBox.hidden = true;
      helpers.hidden = false;
      hintLine.textContent = "";
      live.textContent = "";
      $$("button", helpers).forEach(control => control.removeAttribute("aria-disabled"));
      buildEmail();
      drawCounts();
      if (event) {
        title.focus({ preventScroll: true });
        if (title.getBoundingClientRect().top < 70) scrollTo(title);
      }
    }

    document.addEventListener("click", event => { if (!email.contains(event.target)) hideNote(); });
    email.addEventListener("keydown", event => { if (event.key === "Escape") hideNote(); });
    reset();
  })(document.getElementById("ex-outreach"));

  /* ---------- Exercise 2: You calibrate it ---------- */

  (function calibrate(root) {
    const rules = window.Calibrated.calibrate;
    const text = rules.strings;
    const fill = window.Calibrated.fill;
    let state = rules.start();

    root.setAttribute("role", "group");
    root.setAttribute("aria-label", text.title + ". " + text.label);

    const tracker = el("ul");
    const stage = el("div");
    const live = el("p", { class: "sr", "aria-live": "polite" });
    const resetRow = el("p", { class: "ex2-reset" }, button(text.reset, reset));
    // The role brief sits beside the film; the batches use the full width below.
    document.getElementById("ex-calibrate-brief").append(
      el("p", { class: "ex2-label" }, text.label),
      el("h4", { class: "ex-title" }, text.title),
      el("div", { class: "brief" },
        el("div", {}, el("h5", {}, text.roleTitle), el("p", {}, text.roleCompany)),
        el("div", {}, el("p", {}, text.roleLead), el("ol", {}, ...text.rolePoints.map(point => el("li", {}, point))))));
    root.append(
      el("p", { class: "ex2-how" }, text.how),
      el("div", { class: "tracker" }, el("h5", {}, text.toldTitle), tracker),
      stage, resetRow, live);

    // Moves focus, and scrolls only when the target would be out of view.
    function focusOn(node) {
      node.focus({ preventScroll: true });
      const box = node.getBoundingClientRect();
      if (box.top < 70 || box.bottom > innerHeight * 0.7) scrollTo(node);
    }

    function drawTracker() {
      tracker.replaceChildren(...rules.points.map(point => {
        const told = state.told.includes(point.key);
        return el("li", { class: told ? "is-told" : null }, point.label + (told ? ": told" : ": not yet"));
      }));
    }

    function card(profile) {
      const line = el("p", { class: "line" });
      const choice = (decision, label) => el("button", {
        type: "button", "aria-pressed": "false", "aria-label": label + " " + profile.initials,
        onclick: () => {
          const wasComplete = rules.allDecided(state);
          state = rules.decide(state, profile.slot, decision);
          $$("button", box).forEach(control => control.setAttribute("aria-pressed", String(control === buttons[decision])));
          line.textContent = rules.rationale(profile, decision);
          live.textContent = profile.initials + " " + line.textContent;
          if (rules.allDecided(state)) drawNotes(!wasComplete);
        }
      }, label);
      const buttons = { approve: choice("approve", text.approve), reject: choice("reject", text.reject) };
      const box = el("article", {
        class: "profile", role: "group", "data-slot": profile.slot,
        "aria-label": "Profile " + profile.initials + ", " + profile.title + ". " +
          profile.rows.map(row => row.label + ": " + row.value + ".").join(" ")
      },
        el("div", { class: "profile-top" }, el("span", { class: "initials" }, profile.initials), el("p", { class: "profile-title" }, profile.title)),
        el("dl", { class: "rows" }, ...profile.rows.map(row => el("div", { class: row.changed ? "is-changed" : null },
          el("dt", {}, row.label, row.changed ? el("span", { class: "chip-changed", "aria-hidden": "true" }, text.changed) : null),
          el("dd", {}, row.value, row.changed ? el("span", { class: "sr" }, ". Matches your note.") : null)))),
        el("div", { class: "choice" }, buttons.approve, buttons.reject), line);
      return box;
    }

    let noteBox;
    function drawNotes(moveFocus) {
      const options = rules.noteOptions(state);
      const heading = el("h5", { tabindex: "-1" }, text.noteTitle, el("span", { class: "sr" }, ". " + options.length + " options."));
      noteBox.replaceChildren(heading, el("p", {}, text.noteHelp),
        el("ul", { class: "notes-list" }, ...options.map(option => el("li", {}, el("button", {
          type: "button", "data-kind": option.kind, "data-point": option.point,
          "aria-label": option.kind === "skip" ? text.skipLabel : null, onclick: () => send(option)
        }, option.text)))));
      noteBox.hidden = false;
      if (moveFocus) {
        heading.focus({ preventScroll: true });
        const box = noteBox.getBoundingClientRect();
        if (box.bottom > innerHeight) scrollTo(noteBox, box.height > innerHeight - 90 ? "start" : "end");
      }
    }

    function send(option) {
      state = rules.sendNote(state, option);
      live.textContent = "";
      draw();
      focusOn(state.end ? $(".end h5", stage) : $(".strip", stage));
    }

    function draw() {
      drawTracker();
      resetRow.hidden = Boolean(state.end);
      if (state.end) return stage.replaceChildren(endPanel());
      const { strip } = state;
      const batch = fill(text.batch, { b: state.batch });
      noteBox = el("div", { class: "note-box", hidden: true });
      stage.replaceChildren(
        ...(strip ? [el("div", { class: "strip" + (strip.changed ? "" : " is-flat"), role: "status", tabindex: "-1" },
          el("span", { class: "sr" }, batch + ". "), el("b", {}, strip.heading), " ", el("p", {}, strip.body),
          strip.hint ? el("p", { class: "hint" }, strip.hint) : null)] : []),
        el("h5", { class: "batch-n", tabindex: "-1", "aria-live": "off" }, batch),
        el("div", { class: "cards" }, ...rules.profiles(state).map(card)),
        noteBox);
    }

    function endPanel() {
      const result = rules.result(state);
      const copy = result.end === "A" ? text.endA : text.endB;
      const lines = result.end === "A"
        ? [result.body + (result.shortest ? " " + result.shortest : ""), copy.next, copy.rule, copy.addon]
        : [result.body, copy.docs, copy.tip, copy.rule];
      return el("div", { class: "end ex2-end" + (result.end === "B" ? " is-b" : "") },
        el("h5", { tabindex: "-1", "aria-label": result.spoken }, result.title),
        ...lines.map((line, index) => el("p", { class: index ? null : "key" }, line)),
        el("div", { class: "log" }, el("h6", {}, text.logTitle),
          el("ol", {}, ...result.log.map(entry => el("li", {}, el("b", {}, entry.label), el("span", {}, " " + entry.note + " " + entry.effect)))),
          el("p", {}, result.decisions)),
        el("p", { class: "ex-small" }, text.label),
        el("div", { class: "end-actions" }, el("a", { class: "btn btn-next", href: "#story" }, text.next), button(text.reset, reset)));
    }

    function reset() {
      state = rules.start();
      live.textContent = "";
      draw();
      focusOn($(".batch-n", stage));
    }
    draw();
  })(document.getElementById("ex-calibrate"));
})();
