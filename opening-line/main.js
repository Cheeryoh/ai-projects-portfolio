// Opening Line page: two small enhancements. The page reads fully without this file.
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // 1. The spine: starts under the hero headline, ends at the footer dot, draws as you scroll.
  var page = document.querySelector(".page");
  var spine = document.querySelector(".spine");
  var line = document.querySelector(".spine-line");
  var title = document.getElementById("hero-title");
  var end = document.querySelector(".spine-end");
  var top = 0, height = 0;

  function place() {
    if (!page || !spine || !title || !end) return;
    var p = page.getBoundingClientRect();
    var t = title.getBoundingClientRect();
    var e = end.getBoundingClientRect();
    top = t.bottom - p.top + 24;
    var bottom = e.top - p.top + e.height / 2;
    height = Math.max(0, bottom - top);
    spine.style.top = top + "px";
    spine.style.bottom = "auto";
    spine.style.height = height + "px";
    draw();
  }

  function draw() {
    if (!line || !height) return;
    if (reduce.matches) { line.style.transform = "none"; return; }
    var pageTop = page.getBoundingClientRect().top + window.scrollY;
    var reached = window.scrollY + window.innerHeight * 0.75 - (pageTop + top);
    var k = Math.min(1, Math.max(0, reached / height));
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) k = 1;
    line.style.transform = "scaleY(" + k.toFixed(4) + ")";
  }

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; draw(); });
  }, { passive: true });
  window.addEventListener("resize", place);
  window.addEventListener("load", place);
  document.addEventListener("toggle", place, true); // details open and close change the page height
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  place();

  // 2. "Play all four": plays the films in order, each one in place. Without JS the button is a link to Track 1.
  var playAll = document.querySelector("[data-play-all]");
  var videos = Array.prototype.slice.call(document.querySelectorAll(".track video"));
  var allVideos = Array.prototype.slice.call(document.querySelectorAll("video"));
  var playlist = null;

  function pauseOthers(active) {
    allVideos.forEach(function (video) {
      if (video !== active && !video.paused) video.pause();
    });
  }

  allVideos.forEach(function (video) {
    video.addEventListener("play", function () {
      if (video.paused) return;
      if (playlist && playlist.video !== video) playlist = null;
      pauseOthers(video);
    });
    video.addEventListener("ended", function () {
      if (!playlist || playlist.video !== video || !video.ended) return;
      var next = playlist.index + 1;
      if (next < videos.length) start(next);
      else playlist = null;
    });
    video.addEventListener("error", function () {
      if (playlist && playlist.video === video) playlist = null;
    });
  });

  if (playAll && videos.length) {
    playAll.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      start(0);
    });
  }

  function start(i) {
    var video = videos[i];
    var entry = { index: i, video: video };
    playlist = entry;
    pauseOthers(video);
    video.currentTime = 0;
    video.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "center" });
    var played = video.play();
    if (played && played.catch) {
      played.catch(function () {
        if (playlist === entry) playlist = null;
      });
    }
  }
})();
