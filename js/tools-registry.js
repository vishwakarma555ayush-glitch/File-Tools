// Complete Registry of 30 Free & Advanced Pro Tools
const TOOLS_REGISTRY = [
  // 1. PDF TOOLS (8)
  { id: 'merge-pdf', cat: 'pdf', icon: '📑', title: 'Merge PDF', desc: 'Combine multiple PDF documents into one organized file.', pro: false, accept: '.pdf', multiple: true },
  { id: 'split-pdf', cat: 'pdf', icon: '✂️', title: 'Split PDF', desc: 'Split a PDF into individual pages or custom page ranges.', pro: false, accept: '.pdf', multiple: false },
  { id: 'compress-pdf', cat: 'pdf', icon: '🗜️', title: 'Compress PDF', desc: 'Optimize PDF structure and shrink file size cleanly.', pro: false, accept: '.pdf', multiple: false },
  { id: 'pdf-to-jpg', cat: 'pdf', icon: '🖼️', title: 'PDF to JPG', desc: 'Render PDF pages into high-resolution JPG images.', pro: false, accept: '.pdf', multiple: false },
  { id: 'jpg-to-pdf', cat: 'pdf', icon: '📄', title: 'JPG to PDF', desc: 'Convert one or multiple images into a single PDF document.', pro: false, accept: 'image/*', multiple: true },
  { id: 'rotate-pdf', cat: 'pdf', icon: '🔄', title: 'Rotate PDF', desc: 'Rotate all or specific PDF pages by 90°, 180°, or 270°.', pro: false, accept: '.pdf', multiple: false },
  { id: 'extract-pdf', cat: 'pdf', icon: '📤', title: 'Extract PDF Pages', desc: 'Pick specific page numbers (e.g., 1,3,5) into a new PDF.', pro: true, accept: '.pdf', multiple: false },
  { id: 'protect-pdf', cat: 'pdf', icon: '🔐', title: 'Protect / Watermark PDF', desc: 'Add security watermark & metadata lock to PDF files.', pro: true, accept: '.pdf', multiple: false },

  // 2. IMAGE TOOLS (8)
  { id: 'img-compress', cat: 'image', icon: '📉', title: 'Image Compressor', desc: 'Shrink JPG, PNG & WebP images with live size comparison.', pro: false, accept: 'image/*', multiple: false },
  { id: 'png-to-jpg', cat: 'image', icon: '🔁', title: 'PNG to JPG', desc: 'Convert transparent PNGs to crisp white-background JPGs.', pro: false, accept: 'image/png', multiple: false },
  { id: 'jpg-to-png', cat: 'image', icon: '✨', title: 'JPG to PNG', desc: 'Convert JPG photos into lossless PNG format.', pro: false, accept: 'image/jpeg', multiple: false },
  { id: 'webp-convert', cat: 'image', icon: '🌐', title: 'WebP Converter', desc: 'Convert images to next-gen ultra-light WebP format.', pro: false, accept: 'image/*', multiple: false },
  { id: 'img-resize', cat: 'image', icon: '📐', title: 'Image Resizer', desc: 'Resize image dimensions by exact width & height pixels.', pro: false, accept: 'image/*', multiple: false },
  { id: 'img-crop', cat: 'image', icon: '✂️', title: 'Image Cropper', desc: 'Crop images to 1:1 Square, 16:9, 4:3 or custom ratio.', pro: false, accept: 'image/*', multiple: false },
  { id: 'img-to-pdf', cat: 'image', icon: '📚', title: 'Batch Images to PDF', desc: 'Merge a folder of photos into an A4 formatted PDF.', pro: true, accept: 'image/*', multiple: true },
  { id: 'bg-remover', cat: 'image', icon: '🪄', title: 'Smart Background Remover', desc: 'AI-style color-key & edge transparency background removal.', pro: true, accept: 'image/*', multiple: false },

  // 3. MEDIA TOOLS (5)
  { id: 'audio-convert', cat: 'media', icon: '🎵', title: 'Audio Converter (WAV)', desc: 'Decode audio tracks and export clean lossless WAV files.', pro: false, accept: 'audio/*', multiple: false },
  { id: 'audio-trim', cat: 'media', icon: '🎚️', title: 'Audio Trimmer', desc: 'Cut exact start and end seconds from any audio clip.', pro: true, accept: 'audio/*', multiple: false },
  { id: 'video-to-gif', cat: 'media', icon: '🎞️', title: 'Video to Animated Strip/GIF', desc: 'Extract animated frame sequences & downloadable preview.', pro: true, accept: 'video/*', multiple: false },
  { id: 'video-compress', cat: 'media', icon: '📹', title: 'Video Bitrate Compressor', desc: 'Re-encode video in browser using MediaRecorder at lower bitrate.', pro: true, accept: 'video/*', multiple: false },
  { id: 'video-to-mp3', cat: 'media', icon: '🎧', title: 'Video to Audio Extractor', desc: 'Extract clean audio track directly from MP4/WebM video.', pro: false, accept: 'video/*', multiple: false },

  // 4. OTHER / DEV / ARCHIVE TOOLS (9)
  { id: 'zip-create', cat: 'other', icon: '🗜️', title: 'ZIP Creator', desc: 'Bundle multiple files into a compressed .ZIP archive.', pro: false, accept: '*/*', multiple: true },
  { id: 'zip-extract', cat: 'other', icon: '📦', title: 'ZIP Extractor', desc: 'Inspect and download individual files from any .ZIP archive.', pro: false, accept: '.zip', multiple: false },
  { id: 'qr-generator', cat: 'other', icon: '📱', title: 'QR Code Generator', desc: 'Generate downloadable high-res QR codes for URLs, UPI & Wi-Fi.', pro: false, accept: '', multiple: false },
  { id: 'text-to-pdf', cat: 'other', icon: '📝', title: 'Text / Markdown to PDF', desc: 'Turn notes, essays, or formatted text into a clean PDF.', pro: false, accept: '', multiple: false },
  { id: 'word-counter', cat: 'other', icon: '🔢', title: 'Word & Reading Counter', desc: 'Real-time words, characters, sentences & reading time.', pro: false, accept: '', multiple: false },
  { id: 'size-calc', cat: 'other', icon: '⚖️', title: 'File Size & Bandwidth Calc', desc: 'Convert Bytes, KB, MB, GB, TB & estimate transfer speed.', pro: false, accept: '', multiple: false },
  { id: 'base64-tool', cat: 'other', icon: '🧬', title: 'Base64 Encoder / Decoder', desc: 'Encode text or files to Base64 or decode Base64 strings.', pro: false, accept: '', multiple: false },
  { id: 'hash-gen', cat: 'other', icon: '🛡️', title: 'SHA-256 File Checksum', desc: 'Verify file integrity using Web Crypto SHA-256 hashing.', pro: true, accept: '*/*', multiple: false },
  { id: 'json-formatter', cat: 'other', icon: '💻', title: 'JSON Formatter & Minifier', desc: 'Beautify, validate, and minify JSON payloads instantly.', pro: true, accept: '', multiple: false }
];
