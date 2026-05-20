// ============================================================
// Configuration - Video Streaming Platform
// ============================================================
// This file centralizes all configuration values.
// The HLS manifest URL points to a Cloudinary CDN-hosted stream.
// ============================================================

const CONFIG = {
  // Cloudinary CDN-hosted HLS master manifest URL
  // Uses Cloudinary's streaming profile for adaptive bitrate delivery
  // Domain: res.cloudinary.com (Cloudinary CDN)
  MANIFEST_URL:
    "https://res.cloudinary.com/demo/video/upload/sp_full_hd/samples/sea-turtle.m3u8",

  // localStorage keys for progress persistence
  STORAGE_KEYS: {
    PROGRESS: "video-progress",
    COMPLETED: "video-completed",
    VOLUME: "video-volume",
    MUTED: "video-muted",
    SPEED: "video-speed",
  },

  // How often to save progress (in seconds)
  SAVE_INTERVAL: 3,

  // Completion threshold (95%)
  COMPLETION_THRESHOLD: 0.95,

  // Seek step in seconds for arrow keys
  SEEK_STEP: 5,

  // Volume step for arrow keys
  VOLUME_STEP: 0.05,
};
