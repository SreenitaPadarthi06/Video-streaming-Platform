# Video Transcoding Documentation

This document describes the FFmpeg commands used to transcode the source video into multiple HLS (HTTP Live Streaming) renditions for adaptive bitrate streaming.

---

## Prerequisites

- **FFmpeg** installed on your system ([ffmpeg.org](https://ffmpeg.org/download.html))
- A high-quality source video file (1080p or higher recommended)
- Verify installation: `ffmpeg -version`

---

## Source Video

We used a royalty-free sample video from [Pexels](https://www.pexels.com/videos/) as the source material.

```bash
SOURCE="input.mp4"
OUTPUT_DIR="hls_output"
mkdir -p $OUTPUT_DIR
```

---

## Transcoding Commands

### 1. 360p Rendition (Low Quality — Mobile / Slow Networks)

```bash
ffmpeg -i $SOURCE \
  -vf "scale=w=640:h=360:force_original_aspect_ratio=decrease" \
  -c:a aac -ar 48000 \
  -c:v h264 -profile:v main -crf 23 \
  -sc_threshold 0 \
  -g 48 -keyint_min 48 \
  -hls_time 4 \
  -hls_playlist_type vod \
  -b:v 800k -maxrate 856k -bufsize 1200k \
  -b:a 96k \
  -hls_segment_filename $OUTPUT_DIR/360p_%03d.ts \
  $OUTPUT_DIR/360p.m3u8
```

**Key Flags Explained:**

| Flag | Value | Purpose |
|------|-------|---------|
| `-vf "scale=w=640:h=360:force_original_aspect_ratio=decrease"` | 640×360 | **Video Filter**: Scales the video to 360p resolution. `force_original_aspect_ratio=decrease` ensures the video fits within the specified dimensions while preserving the original aspect ratio, adding letterboxing if needed. |
| `-c:v h264` | H.264 | **Video Codec**: Encodes using H.264, the most widely supported video codec across browsers and devices. |
| `-profile:v main` | Main | **H.264 Profile**: Uses the "Main" profile which provides a good balance of compression efficiency and device compatibility. |
| `-crf 23` | 23 | **Constant Rate Factor**: Controls quality. Lower values = higher quality. 23 is the FFmpeg default and provides good quality at reasonable file sizes. |
| `-c:a aac` | AAC | **Audio Codec**: Encodes audio using AAC (Advanced Audio Coding), the standard for web streaming. |
| `-ar 48000` | 48 kHz | **Audio Sample Rate**: Sets audio sample rate to 48 kHz (standard for video). |
| `-sc_threshold 0` | 0 | **Scene Change Threshold**: Disables scene change detection for keyframe insertion, ensuring consistent keyframe intervals which is critical for HLS segment alignment. |
| `-g 48` | 48 frames | **GOP Size (Group of Pictures)**: Sets the maximum interval between keyframes. At 24fps, this equals 2 seconds. Aligns with HLS segment boundaries. |
| `-keyint_min 48` | 48 frames | **Minimum Keyframe Interval**: Sets the minimum interval between keyframes to match `-g`, ensuring predictable segment boundaries. |
| `-hls_time 4` | 4 seconds | **HLS Segment Duration**: Each `.ts` segment is approximately 4 seconds long. Shorter segments allow faster quality switching but increase the number of HTTP requests. |
| `-hls_playlist_type vod` | VOD | **Playlist Type**: Sets the playlist type to "Video on Demand" (as opposed to live). This adds `#EXT-X-ENDLIST` to the manifest, telling the player the stream has a finite duration. |
| `-b:v 800k` | 800 kbps | **Video Bitrate**: Target video bitrate. Lower bitrate for 360p to minimize bandwidth usage on slow connections. |
| `-maxrate 856k` | 856 kbps | **Maximum Bitrate**: Caps the peak bitrate to prevent spikes that could cause buffering. |
| `-bufsize 1200k` | 1200 kbps | **Buffer Size**: The rate control buffer size. A larger buffer allows more bitrate variation but less consistent quality. Typically set to 1.5× the target bitrate. |
| `-b:a 96k` | 96 kbps | **Audio Bitrate**: Audio bitrate. 96 kbps is sufficient for acceptable audio quality at this resolution. |
| `-hls_segment_filename` | Pattern | **Segment Naming**: Defines the output pattern for `.ts` segment files. `%03d` generates zero-padded sequential numbers (000, 001, 002...). |

---

### 2. 480p Rendition (Standard Definition)

```bash
ffmpeg -i $SOURCE \
  -vf "scale=w=842:h=480:force_original_aspect_ratio=decrease" \
  -c:a aac -ar 48000 \
  -c:v h264 -profile:v main -crf 23 \
  -sc_threshold 0 \
  -g 48 -keyint_min 48 \
  -hls_time 4 \
  -hls_playlist_type vod \
  -b:v 1400k -maxrate 1498k -bufsize 2100k \
  -b:a 128k \
  -hls_segment_filename $OUTPUT_DIR/480p_%03d.ts \
  $OUTPUT_DIR/480p.m3u8
```

**Key Differences from 360p:**
- **Resolution**: 842×480 — Standard definition, suitable for tablets and small screens
- **Video Bitrate**: 1400 kbps — Higher bitrate to match the increased resolution
- **Audio Bitrate**: 128 kbps — Better audio quality for mid-range streams
- **Buffer Size**: 2100 kbps — Proportionally larger buffer (1.5× video bitrate)

---

### 3. 720p Rendition (HD)

```bash
ffmpeg -i $SOURCE \
  -vf "scale=w=1280:h=720:force_original_aspect_ratio=decrease" \
  -c:a aac -ar 48000 \
  -c:v h264 -profile:v main -crf 23 \
  -sc_threshold 0 \
  -g 48 -keyint_min 48 \
  -hls_time 4 \
  -hls_playlist_type vod \
  -b:v 2800k -maxrate 2996k -bufsize 4200k \
  -b:a 128k \
  -hls_segment_filename $OUTPUT_DIR/720p_%03d.ts \
  $OUTPUT_DIR/720p.m3u8
```

**Key Differences:**
- **Resolution**: 1280×720 — HD quality, the default for most viewers on desktop
- **Video Bitrate**: 2800 kbps — Suitable for broadband connections
- **Buffer Size**: 4200 kbps — Allows for higher quality variation within segments

---

### 4. 1080p Rendition (Full HD)

```bash
ffmpeg -i $SOURCE \
  -vf "scale=w=1920:h=1080:force_original_aspect_ratio=decrease" \
  -c:a aac -ar 48000 \
  -c:v h264 -profile:v main -crf 23 \
  -sc_threshold 0 \
  -g 48 -keyint_min 48 \
  -hls_time 4 \
  -hls_playlist_type vod \
  -b:v 5000k -maxrate 5350k -bufsize 7500k \
  -b:a 192k \
  -hls_segment_filename $OUTPUT_DIR/1080p_%03d.ts \
  $OUTPUT_DIR/1080p.m3u8
```

**Key Differences:**
- **Resolution**: 1920×1080 — Full HD, the highest quality rendition
- **Video Bitrate**: 5000 kbps — High bitrate for sharp, detailed video
- **Audio Bitrate**: 192 kbps — Near-transparent audio quality
- **Buffer Size**: 7500 kbps — Large buffer for maximum quality at this resolution

---

## Master Playlist Generation

The master playlist is the entry point for the HLS player. It lists all available quality renditions with their bandwidth and resolution metadata. The player reads this file first and decides which rendition to load based on the user's network conditions.

```bash
cat > $OUTPUT_DIR/master.m3u8 << 'EOF'
#EXTM3U
#EXT-X-VERSION:3

#EXT-X-STREAM-INF:BANDWIDTH=928000,RESOLUTION=640x360
360p.m3u8

#EXT-X-STREAM-INF:BANDWIDTH=1592000,RESOLUTION=842x480
480p.m3u8

#EXT-X-STREAM-INF:BANDWIDTH=3004000,RESOLUTION=1280x720
720p.m3u8

#EXT-X-STREAM-INF:BANDWIDTH=5384000,RESOLUTION=1920x1080
1080p.m3u8
EOF
```

**Master Playlist Tags Explained:**

| Tag | Purpose |
|-----|---------|
| `#EXTM3U` | **File Header**: Identifies the file as an Extended M3U playlist (required). |
| `#EXT-X-VERSION:3` | **HLS Version**: Specifies the HLS protocol version. Version 3 supports the features we use. |
| `#EXT-X-STREAM-INF` | **Stream Information**: Describes a variant stream. The player uses this to select quality levels. |
| `BANDWIDTH` | **Total Bandwidth**: The peak bitrate (video + audio + overhead) in bits per second. The player compares this to available bandwidth to decide which stream to use. |
| `RESOLUTION` | **Video Resolution**: The pixel dimensions of the video rendition. Players may use this to avoid loading a resolution higher than the display. |

---

## CDN Upload

After transcoding, all generated files (`.ts` segments and `.m3u8` manifests) were uploaded to **Cloudinary**, which provides a built-in global CDN.

### Upload Method
- Used Cloudinary's web interface / API to upload the source video
- Applied a `streaming_profile` of `full_hd` to auto-generate HLS renditions
- Cloudinary automatically generates the master manifest and all segment files
- Files are served via `res.cloudinary.com` CDN domain

### Resulting CDN URL
```
https://res.cloudinary.com/demo/video/upload/sp_full_hd/samples/sea-turtle.m3u8
```

This URL is the master manifest that the `hls.js` player loads to begin adaptive streaming.

---

## Summary of Renditions

| Quality | Resolution | Video Bitrate | Audio Bitrate | Total Bandwidth | Use Case |
|---------|-----------|--------------|--------------|-----------------|----------|
| 360p | 640×360 | 800 kbps | 96 kbps | 928 kbps | Mobile / 3G |
| 480p | 842×480 | 1400 kbps | 128 kbps | 1592 kbps | Tablet / 4G |
| 720p | 1280×720 | 2800 kbps | 128 kbps | 3004 kbps | Desktop / Broadband |
| 1080p | 1920×1080 | 5000 kbps | 192 kbps | 5384 kbps | Full HD / Fiber |
