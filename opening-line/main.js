// Progressive enhancement for the track tabs, films and answer reveals.
(function () {
  "use strict";

  const nav = document.querySelector(".track-tabs");
  if (!nav) return;

  const tracks = [1, 2, 3, 4].map(number => {
    const hash = "#track-" + number;
    const tab = nav.querySelector('a[href="' + hash + '"]');
    const panel = document.getElementById(hash.slice(1));
    const video = panel?.querySelector("video");
    return tab && tab.id === "tab-" + number && video && panel.matches("section.track")
      ? { hash, tab, panel, video } : null;
  });
  if (tracks.some(track => !track)) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let active = -1;
  let playlist = null;

  function pauseOthers(video) {
    for (const track of tracks) {
      if (track.video !== video && !track.video.paused) track.video.pause();
    }
  }

  function select(index, fromPlaylist = false) {
    if (index === active) return;
    if (!fromPlaylist) playlist = null;
    const moveFocus = active >= 0 && tracks[active].panel.contains(document.activeElement);
    active = index;
    pauseOthers(tracks[index].video);
    tracks.forEach(({ tab, panel }, position) => {
      const selected = position === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
    if (moveFocus) tracks[index].tab.focus({ preventScroll: true });
  }

  function trackFromHash() {
    return tracks.findIndex(track => track.hash === location.hash);
  }

  function syncLocation() {
    const index = trackFromHash();
    if (index >= 0) select(index);
    else if (!location.hash) select(0);
    else playlist = null;
  }

  function saveLocation(index, replace = false) {
    const hash = tracks[index].hash;
    if (location.hash === hash) return;
    if (replace) history.replaceState(history.state, "", hash);
    else history.pushState(history.state, "", hash);
  }

  function activate(index) {
    select(index);
    saveLocation(index);
  }

  function ordinaryClick(event) {
    return !event.defaultPrevented && event.button === 0 &&
      !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }

  function play(index, { restart = false, scroll = true } = {}) {
    const video = tracks[index].video;
    const queue = playlist;
    pauseOthers(video);
    if (restart) video.currentTime = 0;
    if (scroll) {
      video.scrollIntoView({ behavior: reduceMotion.matches ? "instant" : "smooth", block: "center" });
    }
    video.play()?.catch(() => {
      if (queue && playlist === queue && queue.index === index) playlist = null;
    });
  }

  function startPlaylist() {
    playlist = { index: 0 };
    select(0, true);
    saveLocation(0);
    play(0, { restart: true });
  }

  nav.setAttribute("role", "tablist");
  tracks.forEach(({ hash, tab, panel, video }, index) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", hash.slice(1));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;

    tab.addEventListener("click", event => {
      if (!ordinaryClick(event)) return;
      event.preventDefault();
      activate(index);
    });

    tab.addEventListener("keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      let target = index;
      if (event.key === "ArrowLeft") target = (index + tracks.length - 1) % tracks.length;
      else if (event.key === "ArrowRight") target = (index + 1) % tracks.length;
      else if (event.key === "Home") target = 0;
      else if (event.key === "End") target = tracks.length - 1;
      else if (event.key !== " ") return;
      event.preventDefault();
      activate(target);
      tracks[target].tab.focus({ preventScroll: true });
    });

    video.addEventListener("play", () => {
      if (video.paused) return;
      if (index !== active) video.pause();
      else pauseOthers(video);
    });

    video.addEventListener("ended", () => {
      if (playlist?.index !== index || !video.ended) return;
      const next = index + 1;
      if (next === tracks.length) {
        playlist = null;
        return;
      }
      playlist.index = next;
      select(next, true);
      saveLocation(next, true);
      play(next, { restart: true });
    });

    video.addEventListener("error", () => {
      if (playlist?.index === index) playlist = null;
    });

    const answers = [...panel.querySelectorAll("details.answer[data-key]")];
    panel.querySelectorAll("fieldset.question, .question fieldset").forEach((question, position) => {
      const answer = question.querySelector("details.answer[data-key]") || answers[position];
      const result = answer?.querySelector(".answer-result");
      if (!result) return;

      function updateAnswer() {
        const choice = question.querySelector('.options input[type="radio"]:checked');
        if (!answer.open || !choice) result.textContent = "";
        else result.textContent = choice.value === answer.dataset.key ? "Correct." : "You chose " + choice.value + ".";
      }

      result.setAttribute("role", "status");
      question.addEventListener("change", updateAnswer);
      answer.addEventListener("toggle", updateAnswer);
      updateAnswer();
    });
  });

  document.querySelectorAll("[data-play-one], [data-play-all]").forEach(link => {
    link.addEventListener("click", event => {
      if (!ordinaryClick(event)) return;
      event.preventDefault();
      if (link.hasAttribute("data-play-all")) startPlaylist();
      else {
        playlist = null;
        play(active);
      }
    });
  });

  select(Math.max(0, trackFromHash()));
  window.addEventListener("hashchange", syncLocation);
  window.addEventListener("popstate", syncLocation);
})();
