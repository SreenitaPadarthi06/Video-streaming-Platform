// ============================================================
// StreamVault — Main Application Logic
// ============================================================
// Custom HLS video player with:
// - HLS.js integration with adaptive bitrate streaming
// - Custom controls (play, pause, seek, volume, quality, speed, fullscreen)
// - Progress persistence via localStorage
// - Video completion tracking
// - Full keyboard accessibility
// ============================================================

(function () {
  "use strict";

  // ---- DOM References ----
  const video = document.getElementById("video-player");
  const videoContainer = document.getElementById("video-container");
  const loadingOverlay = document.getElementById("loading-overlay");
  const bigPlayOverlay = document.getElementById("big-play-overlay");
  const bigPlayBtn = document.getElementById("big-play-btn");
  const controlsContainer = document.getElementById("controls-container");

  // Controls
  const playPauseBtn = document.getElementById("play-pause-button");
  const progressBar = document.getElementById("progress-bar");
  const progressBuffer = document.getElementById("progress-buffer");
  const progressTooltip = document.getElementById("progress-tooltip");
  const progressWrapper = document.getElementById("progress-wrapper");
  const volumeSlider = document.getElementById("volume-slider");
  const muteBtn = document.getElementById("mute-button");
  const currentTimeEl = document.getElementById("current-time");
  const durationEl = document.getElementById("duration");
  const qualitySelector = document.getElementById("quality-selector");
  const qualityMenu = document.getElementById("quality-menu");
  const speedSelector = document.getElementById("playback-speed-selector");
  const speedMenu = document.getElementById("speed-menu");
  const fullscreenBtn = document.getElementById("fullscreen-button");
  const bitrateDisplay = document.getElementById("current-bitrate-display");
  const completionBadge = document.getElementById("completion-badge");

  // Icons
  const iconPlay = playPauseBtn.querySelector(".icon-play");
  const iconPause = playPauseBtn.querySelector(".icon-pause");
  const iconVolumeHigh = muteBtn.querySelector(".icon-volume-high");
  const iconVolumeOff = muteBtn.querySelector(".icon-volume-off");
  const iconFsEnter = fullscreenBtn.querySelector(".icon-fs-enter");
  const iconFsExit = fullscreenBtn.querySelector(".icon-fs-exit");

  // ---- State ----
  let hlsInstance = null;
  let lastSaveTime = 0;
  let controlsTimeout = null;
  let isUserSeeking = false;

  // ---- Utility Functions ----
  function formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // ---- HLS Initialization ----
  function initHLS() {
    const manifestUrl = CONFIG.MANIFEST_URL;

    if (Hls.isSupported()) {
      hlsInstance = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        startLevel: -1, // auto
      });

      hlsInstance.loadSource(manifestUrl);
      hlsInstance.attachMedia(video);

      // When manifest is parsed, populate quality selector
      hlsInstance.on(Hls.Events.MANIFEST_PARSED, function (event, data) {
        console.log("[StreamVault] Manifest parsed, levels:", data.levels.length);
        populateQualityMenu(data.levels);
        loadingOverlay.classList.add("hidden");
        restoreProgress();
      });

      // Track level switching for bitrate display
      hlsInstance.on(Hls.Events.LEVEL_SWITCHED, function (event, data) {
        updateBitrateDisplay(data.level);
        updateQualityMenuActive(data.level);
      });

      // Loading state
      hlsInstance.on(Hls.Events.FRAG_LOADING, function () {
        // Optionally show buffer indicator
      });

      hlsInstance.on(Hls.Events.FRAG_LOADED, function () {
        loadingOverlay.classList.add("hidden");
      });

      hlsInstance.on(Hls.Events.ERROR, function (event, data) {
        console.error("[StreamVault] HLS Error:", data.type, data.details);
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn("[StreamVault] Network error, attempting recovery...");
              hlsInstance.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn("[StreamVault] Media error, attempting recovery...");
              hlsInstance.recoverMediaError();
              break;
            default:
              console.error("[StreamVault] Fatal error, cannot recover.");
              hlsInstance.destroy();
              break;
          }
        }
      });

      // Buffer monitoring
      hlsInstance.on(Hls.Events.BUFFER_APPENDED, function () {
        updateBufferDisplay();
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari native HLS support
      video.src = manifestUrl;
      video.addEventListener("loadedmetadata", function () {
        loadingOverlay.classList.add("hidden");
        restoreProgress();
      });
    } else {
      console.error("[StreamVault] HLS is not supported in this browser.");
    }
  }

  // ---- Quality Menu ----
  function populateQualityMenu(levels) {
    qualityMenu.innerHTML = "";

    // Add "Auto" option
    const autoItem = document.createElement("button");
    autoItem.className = "dropdown-item active";
    autoItem.textContent = "Auto";
    autoItem.dataset.level = "-1";
    autoItem.addEventListener("click", function () {
      setQualityLevel(-1);
      closeAllMenus();
    });
    qualityMenu.appendChild(autoItem);

    // Add each quality level
    levels.forEach(function (level, index) {
      const height = level.height;
      const bitrate = Math.round(level.bitrate / 1000);
      const item = document.createElement("button");
      item.className = "dropdown-item";
      item.textContent = `${height}p (${bitrate} kbps)`;
      item.dataset.level = index;
      item.addEventListener("click", function () {
        setQualityLevel(index);
        closeAllMenus();
      });
      qualityMenu.appendChild(item);
    });
  }

  function setQualityLevel(levelIndex) {
    if (!hlsInstance) return;
    hlsInstance.currentLevel = levelIndex;
    const label =
      levelIndex === -1
        ? "Auto"
        : `${hlsInstance.levels[levelIndex].height}p`;
    qualitySelector.innerHTML = qualitySelector.querySelector("svg")
      ? qualitySelector.innerHTML.replace(/Auto|[\d]+p/, label)
      : label;

    // Update text in the button
    const svgMarkup = `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z" /></svg>`;
    qualitySelector.innerHTML = svgMarkup + " " + label;
  }

  function updateQualityMenuActive(levelIndex) {
    const items = qualityMenu.querySelectorAll(".dropdown-item");
    items.forEach(function (item) {
      const lvl = parseInt(item.dataset.level);
      item.classList.toggle(
        "active",
        hlsInstance.currentLevel === -1
          ? lvl === -1
          : lvl === levelIndex
      );
    });
  }

  function updateBitrateDisplay(levelIndex) {
    if (!hlsInstance || !hlsInstance.levels || !hlsInstance.levels[levelIndex]) {
      bitrateDisplay.textContent = "—";
      return;
    }
    const level = hlsInstance.levels[levelIndex];
    const bitrate = Math.round(level.bitrate / 1000);
    bitrateDisplay.textContent = `${level.height}p · ${bitrate} kbps`;
  }

  // ---- Play / Pause ----
  function togglePlay() {
    if (video.paused || video.ended) {
      video.play().catch(function (e) {
        console.warn("[StreamVault] Play failed:", e);
      });
    } else {
      video.pause();
    }
  }

  function updatePlayPauseUI() {
    const isPlaying = !video.paused;
    iconPlay.style.display = isPlaying ? "none" : "block";
    iconPause.style.display = isPlaying ? "block" : "none";
    playPauseBtn.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    playPauseBtn.setAttribute("title", isPlaying ? "Pause (Space)" : "Play (Space)");

    if (isPlaying) {
      bigPlayOverlay.classList.add("hidden");
    }
  }

  // ---- Progress / Seek ----
  function updateProgress() {
    if (isUserSeeking) return;
    if (video.duration && isFinite(video.duration)) {
      const progress = (video.currentTime / video.duration) * 1000;
      progressBar.value = progress;
      progressBar.style.setProperty("--progress", (progress / 10) + "%");
      currentTimeEl.textContent = formatTime(video.currentTime);
    }
  }

  function handleSeek() {
    if (video.duration && isFinite(video.duration)) {
      video.currentTime = (progressBar.value / 1000) * video.duration;
      progressBar.style.setProperty("--progress", (progressBar.value / 10) + "%");
    }
  }

  function updateBufferDisplay() {
    if (video.buffered.length > 0 && video.duration) {
      const bufferedEnd = video.buffered.end(video.buffered.length - 1);
      const bufferPercent = (bufferedEnd / video.duration) * 100;
      progressBuffer.style.width = bufferPercent + "%";
    }
  }

  function handleProgressHover(e) {
    if (!video.duration || !isFinite(video.duration)) return;
    const rect = progressWrapper.getBoundingClientRect();
    const percent = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const time = percent * video.duration;
    progressTooltip.textContent = formatTime(time);
    progressTooltip.style.left = (percent * 100) + "%";
  }

  // ---- Volume ----
  function updateVolume() {
    const vol = volumeSlider.value / 100;
    video.volume = vol;
    video.muted = vol === 0;
    volumeSlider.style.setProperty("--volume", volumeSlider.value + "%");
    updateMuteUI();
    localStorage.setItem(CONFIG.STORAGE_KEYS.VOLUME, volumeSlider.value);
  }

  function toggleMute() {
    video.muted = !video.muted;
    if (video.muted) {
      volumeSlider.value = 0;
    } else {
      const saved = localStorage.getItem(CONFIG.STORAGE_KEYS.VOLUME);
      volumeSlider.value = saved && parseInt(saved) > 0 ? saved : 100;
      video.volume = volumeSlider.value / 100;
    }
    volumeSlider.style.setProperty("--volume", volumeSlider.value + "%");
    updateMuteUI();
    localStorage.setItem(CONFIG.STORAGE_KEYS.MUTED, video.muted);
  }

  function updateMuteUI() {
    const isMuted = video.muted || video.volume === 0;
    iconVolumeHigh.style.display = isMuted ? "none" : "block";
    iconVolumeOff.style.display = isMuted ? "block" : "none";
    muteBtn.setAttribute("aria-label", isMuted ? "Unmute" : "Mute");
    muteBtn.setAttribute("title", isMuted ? "Unmute (M)" : "Mute (M)");
  }

  // ---- Playback Speed ----
  function setSpeed(rate) {
    video.playbackRate = rate;
    speedSelector.textContent = rate === 1 ? "1x" : rate + "x";

    const items = speedMenu.querySelectorAll(".dropdown-item");
    items.forEach(function (item) {
      item.classList.toggle("active", parseFloat(item.dataset.speed) === rate);
    });
    localStorage.setItem(CONFIG.STORAGE_KEYS.SPEED, rate);
  }

  // ---- Fullscreen ----
  function toggleFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (videoContainer.requestFullscreen) {
        videoContainer.requestFullscreen();
      } else if (videoContainer.webkitRequestFullscreen) {
        videoContainer.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  }

  function updateFullscreenUI() {
    const isFS = !!document.fullscreenElement || !!document.webkitFullscreenElement;
    iconFsEnter.style.display = isFS ? "none" : "block";
    iconFsExit.style.display = isFS ? "block" : "none";
    fullscreenBtn.setAttribute("aria-label", isFS ? "Exit fullscreen" : "Fullscreen");
  }

  // ---- Progress Persistence ----
  function saveProgress() {
    const now = Date.now();
    if (now - lastSaveTime < CONFIG.SAVE_INTERVAL * 1000) return;
    lastSaveTime = now;

    if (video.currentTime > 0 && isFinite(video.currentTime)) {
      localStorage.setItem(CONFIG.STORAGE_KEYS.PROGRESS, video.currentTime);
    }

    // Check completion (>= 95%)
    if (
      video.duration &&
      isFinite(video.duration) &&
      video.currentTime / video.duration >= CONFIG.COMPLETION_THRESHOLD
    ) {
      localStorage.setItem(CONFIG.STORAGE_KEYS.COMPLETED, "true");
      completionBadge.style.display = "flex";
    }
  }

  function restoreProgress() {
    // Restore volume
    const savedVol = localStorage.getItem(CONFIG.STORAGE_KEYS.VOLUME);
    if (savedVol !== null) {
      volumeSlider.value = savedVol;
      video.volume = savedVol / 100;
      volumeSlider.style.setProperty("--volume", savedVol + "%");
    }

    const wasMuted = localStorage.getItem(CONFIG.STORAGE_KEYS.MUTED);
    if (wasMuted === "true") {
      video.muted = true;
      volumeSlider.value = 0;
      volumeSlider.style.setProperty("--volume", "0%");
    }
    updateMuteUI();

    // Restore speed
    const savedSpeed = localStorage.getItem(CONFIG.STORAGE_KEYS.SPEED);
    if (savedSpeed) {
      setSpeed(parseFloat(savedSpeed));
    }

    // Restore playback position
    const savedProgress = localStorage.getItem(CONFIG.STORAGE_KEYS.PROGRESS);
    if (savedProgress) {
      const time = parseFloat(savedProgress);
      if (!isNaN(time) && time > 0) {
        video.currentTime = time;
      }
    }

    // Check completion
    const completed = localStorage.getItem(CONFIG.STORAGE_KEYS.COMPLETED);
    if (completed === "true") {
      completionBadge.style.display = "flex";
    }
  }

  // ---- Dropdown Menus ----
  function closeAllMenus() {
    qualityMenu.classList.remove("open");
    speedMenu.classList.remove("open");
  }

  function toggleMenu(menu) {
    const isOpen = menu.classList.contains("open");
    closeAllMenus();
    if (!isOpen) {
      menu.classList.add("open");
    }
  }

  // ---- Controls Visibility ----
  function showControls() {
    videoContainer.classList.add("controls-visible");
    clearTimeout(controlsTimeout);
    controlsTimeout = setTimeout(function () {
      if (!video.paused) {
        videoContainer.classList.remove("controls-visible");
      }
    }, 3000);
  }

  // ---- Keyboard Shortcuts ----
  function handleKeyboard(e) {
    // Don't intercept if user is typing in an input
    if (e.target.tagName === "INPUT" && e.target.type !== "range") return;

    switch (e.key) {
      case " ":
        e.preventDefault();
        togglePlay();
        showControls();
        break;
      case "ArrowRight":
        e.preventDefault();
        video.currentTime = clamp(
          video.currentTime + CONFIG.SEEK_STEP,
          0,
          video.duration || 0
        );
        showControls();
        break;
      case "ArrowLeft":
        e.preventDefault();
        video.currentTime = clamp(
          video.currentTime - CONFIG.SEEK_STEP,
          0,
          video.duration || 0
        );
        showControls();
        break;
      case "ArrowUp":
        e.preventDefault();
        video.volume = clamp(video.volume + CONFIG.VOLUME_STEP, 0, 1);
        volumeSlider.value = Math.round(video.volume * 100);
        volumeSlider.style.setProperty("--volume", volumeSlider.value + "%");
        video.muted = false;
        updateMuteUI();
        showControls();
        break;
      case "ArrowDown":
        e.preventDefault();
        video.volume = clamp(video.volume - CONFIG.VOLUME_STEP, 0, 1);
        volumeSlider.value = Math.round(video.volume * 100);
        volumeSlider.style.setProperty("--volume", volumeSlider.value + "%");
        updateMuteUI();
        showControls();
        break;
      case "m":
      case "M":
        e.preventDefault();
        toggleMute();
        showControls();
        break;
      case "f":
      case "F":
        e.preventDefault();
        toggleFullscreen();
        showControls();
        break;
    }
  }

  // ---- Event Bindings ----
  function bindEvents() {
    // Play / Pause
    playPauseBtn.addEventListener("click", togglePlay);
    bigPlayBtn.addEventListener("click", togglePlay);
    video.addEventListener("click", togglePlay);
    video.addEventListener("play", updatePlayPauseUI);
    video.addEventListener("pause", updatePlayPauseUI);
    video.addEventListener("ended", function () {
      updatePlayPauseUI();
      bigPlayOverlay.classList.remove("hidden");
    });

    // Progress
    video.addEventListener("timeupdate", function () {
      updateProgress();
      saveProgress();
    });

    video.addEventListener("loadedmetadata", function () {
      durationEl.textContent = formatTime(video.duration);
    });

    video.addEventListener("durationchange", function () {
      durationEl.textContent = formatTime(video.duration);
    });

    progressBar.addEventListener("mousedown", function () {
      isUserSeeking = true;
    });
    progressBar.addEventListener("input", function () {
      if (video.duration && isFinite(video.duration)) {
        currentTimeEl.textContent = formatTime(
          (progressBar.value / 1000) * video.duration
        );
        progressBar.style.setProperty("--progress", (progressBar.value / 10) + "%");
      }
    });
    progressBar.addEventListener("change", function () {
      handleSeek();
      isUserSeeking = false;
    });
    progressBar.addEventListener("mouseup", function () {
      handleSeek();
      isUserSeeking = false;
    });

    progressWrapper.addEventListener("mousemove", handleProgressHover);

    // Volume
    volumeSlider.addEventListener("input", updateVolume);
    muteBtn.addEventListener("click", toggleMute);

    // Buffering
    video.addEventListener("progress", updateBufferDisplay);
    video.addEventListener("waiting", function () {
      loadingOverlay.classList.remove("hidden");
    });
    video.addEventListener("canplay", function () {
      loadingOverlay.classList.add("hidden");
    });

    // Quality Selector
    qualitySelector.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleMenu(qualityMenu);
    });

    // Speed Selector
    speedSelector.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleMenu(speedMenu);
    });

    speedMenu.querySelectorAll(".dropdown-item").forEach(function (item) {
      item.addEventListener("click", function () {
        setSpeed(parseFloat(item.dataset.speed));
        closeAllMenus();
      });
    });

    // Fullscreen
    fullscreenBtn.addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", updateFullscreenUI);
    document.addEventListener("webkitfullscreenchange", updateFullscreenUI);

    // Double click to fullscreen
    video.addEventListener("dblclick", function (e) {
      e.preventDefault();
      toggleFullscreen();
    });

    // Controls visibility
    videoContainer.addEventListener("mousemove", showControls);
    videoContainer.addEventListener("mouseleave", function () {
      if (!video.paused) {
        clearTimeout(controlsTimeout);
        controlsTimeout = setTimeout(function () {
          videoContainer.classList.remove("controls-visible");
        }, 1000);
      }
    });

    // Close menus on outside click
    document.addEventListener("click", function (e) {
      if (!qualitySelector.contains(e.target) && !qualityMenu.contains(e.target) &&
          !speedSelector.contains(e.target) && !speedMenu.contains(e.target)) {
        closeAllMenus();
      }
    });

    // Keyboard
    document.addEventListener("keydown", handleKeyboard);
  }

  // ---- Initialize ----
  function init() {
    bindEvents();
    initHLS();
    showControls();
    console.log("[StreamVault] Initialized — Manifest:", CONFIG.MANIFEST_URL);
  }

  // Start the app
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
