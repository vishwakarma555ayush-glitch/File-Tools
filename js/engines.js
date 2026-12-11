// Real Client-Side File Processing Engines (PDF-lib, PDF.js, Canvas, JSZip, WebAudio, WebCrypto)
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Render interactive controls inside workspace based on tool ID
function renderToolWorkspace(tool) {
  const body = document.getElementById('wsBody');
  let controlsHTML = '';

  // Custom Controls per Tool
  if (tool.id === 'rotate-pdf') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Rotation Angle</label><select id="optAngle"><option value="90">90° Clockwise</option><option value="180">180° Upside Down</option><option value="270">270° Counter-Clockwise</option></select></div></div>`;
  } else if (tool.id === 'extract-pdf' || tool.id === 'split-pdf') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Page Numbers (comma separated, e.g. 1,2,4)</label><input type="text" id="optPages" value="1" placeholder="1,2" /></div></div>`;
  } else if (tool.id === 'protect-pdf') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Confidential Watermark Text</label><input type="text" id="optWatermark" value="CONFIDENTIAL - FILETOOLS" /></div></div>`;
  } else if (['img-compress', 'webp-convert', 'png-to-jpg'].includes(tool.id)) {
    const defQ = Math.round((appState.settings.quality || 0.7) * 100);
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Compression Quality (<span id="qVal">${defQ}</span>%)</label><input type="range" id="optQuality" min="10" max="100" value="${defQ}" oninput="document.getElementById('qVal').innerText=this.value" /></div></div>`;
  } else if (tool.id === 'img-resize') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Target Width (px)</label><input type="number" id="optWidth" value="800" /></div><div class="control-field"><label>Target Height (px)</label><input type="number" id="optHeight" value="600" /></div></div>`;
  } else if (tool.id === 'img-crop') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Aspect Ratio Crop</label><select id="optCropRatio"><option value="1">1:1 Square</option><option value="1.777">16:9 Widescreen</option><option value="1.333">4:3 Standard</option></select></div></div>`;
  } else if (tool.id === 'bg-remover') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Color Tolerance (10-120)</label><input type="number" id="optTolerance" value="45" min="5" max="150" /></div></div>`;
  } else if (tool.id === 'audio-trim') {
    controlsHTML = `<div class="controls-grid"><div class="control-field"><label>Start Second</label><input type="number" id="optStartSec" value="0" min="0" /></div><div class="control-field"><label>End Second</label><input type="number" id="optEndSec" value="10" min="1" /></div></div>`;
  }

  // Non-file tools (QR, Text-to-PDF, Word Counter, Size Calc, Base64, JSON)
  if (!tool.accept) {
    renderUtilityTool(tool, body);
    return;
  }

  body.innerHTML = `
    <div class="dropzone" id="dropzone" onclick="document.getElementById('fileInput').click()">
      <div class="dropzone-icon">📂</div>
      <h3>Drag & Drop your file${tool.multiple ? 's' : ''} here</h3>
      <p style="color:var(--text-muted);font-size:13px;margin-top:4px;">or click to browse from your computer (${tool.accept})</p>
      <input type="file" id="fileInput" class="hidden" accept="${tool.accept}" ${tool.multiple ? 'multiple' : ''} />
    </div>
    <div id="selectedFilesList" class="file-list"></div>
    ${controlsHTML}
    <button class="btn btn-primary btn-full" id="processBtn" onclick="executeCurrentTool()">⚡ Process & Generate Output</button>
    <div id="progressWrap" class="progress-wrap hidden">
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
        <span id="progressLabel">Processing locally in browser...</span>
        <span id="progressPct">0%</span>
      </div>
      <div class="progress-bar-bg"><div class="progress-bar-fill" id="progressFill"></div></div>
    </div>
    <div id="resultContainer"></div>
  `;

  const dz = document.getElementById('dropzone');
  const fi = document.getElementById('fileInput');
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', e => {
    e.preventDefault(); dz.classList.remove('dragover');
    handleFilesSelected(e.dataTransfer.files);
  });
  fi.addEventListener('change', e => handleFilesSelected(e.target.files));
}

function handleFilesSelected(fileList) {
  appState.selectedFiles = Array.from(fileList);
  const listEl = document.getElementById('selectedFilesList');
  listEl.innerHTML = appState.selectedFiles.map((f, idx) => `
    <div class="file-item">
      <span>📄 <strong>${f.name}</strong></span>
      <span style="color:var(--primary);font-weight:600;">${formatBytes(f.size)}</span>
    </div>
  `).join('');
}

function updateProgress(pct, label) {
  const wrap = document.getElementById('progressWrap');
  if (!wrap) return;
  wrap.classList.remove('hidden');
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressPct').innerText = pct + '%';
  if (label) document.getElementById('progressLabel').innerText = label;
}

async function executeCurrentTool() {
  const tool = appState.activeTool;
  const files = appState.selectedFiles;
  if (!files || files.length === 0) {
    showToast('⚠️ Please select at least one file first!');
    return;
  }

  const origSize = files.reduce((acc, f) => acc + f.size, 0);
  updateProgress(25, 'Reading file buffers...');

  try {
    let outputBlob = null;
    let outputName = 'filetools-output';
    let extraHTML = '';

    // 1. MERGE PDF
    if (tool.id === 'merge-pdf') {
      const mergedPdf = await PDFLib.PDFDocument.create();
      for (const f of files) {
        const bytes = await f.arrayBuffer();
        const pdf = await PDFLib.PDFDocument.load(bytes);
        const copied = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copied.forEach(p => mergedPdf.addPage(p));
      }
      updateProgress(80, 'Building merged PDF...');
      const outBytes = await mergedPdf.save();
      outputBlob = new Blob([outBytes], { type: 'application/pdf' });
      outputName = 'merged-filetools.pdf';
    }

    // 2. SPLIT / EXTRACT PDF
    else if (tool.id === 'split-pdf' || tool.id === 'extract-pdf') {
      const bytes = await files[0].arrayBuffer();
      const srcPdf = await PDFLib.PDFDocument.load(bytes);
      const total = srcPdf.getPageCount();
      const rawPages = (document.getElementById('optPages')?.value || '1')
        .split(',').map(n => parseInt(n.trim(), 10) - 1)
        .filter(i => i >= 0 && i < total);
      const indices = rawPages.length ? rawPages : [0];
      const newPdf = await PDFLib.PDFDocument.create();
      const copied = await newPdf.copyPages(srcPdf, indices);
      copied.forEach(p => newPdf.addPage(p));
      const outBytes = await newPdf.save();
      outputBlob = new Blob([outBytes], { type: 'application/pdf' });
      outputName = `extracted-pages-${files[0].name}`;
    }

    // 3. COMPRESS PDF
    else if (tool.id === 'compress-pdf') {
      const bytes = await files[0].arrayBuffer();
      const pdf = await PDFLib.PDFDocument.load(bytes);
      pdf.setTitle(''); pdf.setAuthor(''); pdf.setProducer('FILETOOLS');
      const outBytes = await pdf.save({ useObjectStreams: true });
      outputBlob = new Blob([outBytes], { type: 'application/pdf' });
      outputName = `compressed-${files[0].name}`;
    }

    // 4. ROTATE PDF
    else if (tool.id === 'rotate-pdf') {
      const angle = parseInt(document.getElementById('optAngle').value, 10);
      const bytes = await files[0].arrayBuffer();
      const pdf = await PDFLib.PDFDocument.load(bytes);
      pdf.getPages().forEach(p => p.setRotation(PDFLib.degrees(angle)));
      const outBytes = await pdf.save();
      outputBlob = new Blob([outBytes], { type: 'application/pdf' });
      outputName = `rotated-${angle}-${files[0].name}`;
    }

    // 5. PROTECT / WATERMARK PDF
    else if (tool.id === 'protect-pdf') {
      const wm = document.getElementById('optWatermark').value || 'PROTECTED';
      const bytes = await files[0].arrayBuffer();
      const pdf = await PDFLib.PDFDocument.load(bytes);
      pdf.getPages().forEach(p => {
        const { width, height } = p.getSize();
        p.drawText(wm, { x: 40, y: height / 2, size: 28, color: PDFLib.rgb(0.15, 0.38, 0.92), opacity: 0.28 });
      });
      const outBytes = await pdf.save();
      outputBlob = new Blob([outBytes], { type: 'application/pdf' });
      outputName = `protected-${files[0].name}`;
    }

    // 6. PDF TO JPG
    else if (tool.id === 'pdf-to-jpg') {
      const bytes = await files[0].arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      outputBlob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9));
      outputName = files[0].name.replace(/\.pdf$/i, '') + '-page1.jpg';
    }

    // 7. JPG / IMAGES TO PDF
    else if (tool.id === 'jpg-to-pdf' || tool.id === 'img-to-pdf') {
      const pdf = await PDFLib.PDFDocument.create();
      for (const f of files) {
        const imgUrl = URL.createObjectURL(f);
        const imgEl = await loadImage(imgUrl);
        const canvas = document.createElement('canvas');
        canvas.width = imgEl.width; canvas.height = imgEl.height;
        canvas.getContext('2d').drawImage(imgEl, 0, 0);
        const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const jpgBytes = await fetch(jpgDataUrl).then(r => r.arrayBuffer());
        const embedded = await pdf.embedJpg(jpgBytes);
        const page = pdf.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
      }
      const outBytes = await pdf.save();
      outputBlob = new Blob([outBytes], { type: 'application/pdf' });
      outputName = 'images-bundle.pdf';
    }

    // 8. IMAGE SUITE (Compress, PNG<->JPG, WebP, Resize, Crop, BG Remover)
    else if (tool.cat === 'image') {
      const imgUrl = URL.createObjectURL(files[0]);
      const img = await loadImage(imgUrl);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      let w = img.width, h = img.height, sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (tool.id === 'img-resize') {
        w = parseInt(document.getElementById('optWidth').value, 10) || img.width;
        h = parseInt(document.getElementById('optHeight').value, 10) || img.height;
      } else if (tool.id === 'img-crop') {
        const ratio = parseFloat(document.getElementById('optCropRatio').value);
        if (img.width / img.height > ratio) {
          sw = img.height * ratio; sx = (img.width - sw) / 2;
        } else {
          sh = img.width / ratio; sy = (img.height - sh) / 2;
        }
        w = Math.round(sw); h = Math.round(sh);
      }

      canvas.width = w; canvas.height = h;
      if (tool.id === 'png-to-jpg') {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

      if (tool.id === 'bg-remover') {
        const tol = parseInt(document.getElementById('optTolerance').value, 10) || 45;
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const r0 = d[0], g0 = d[1], b0 = d[2];
        for (let i = 0; i < d.length; i += 4) {
          if (Math.abs(d[i] - r0) < tol && Math.abs(d[i + 1] - g0) < tol && Math.abs(d[i + 2] - b0) < tol) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const q = (parseInt(document.getElementById('optQuality')?.value || '80', 10)) / 100;
      let mime = 'image/jpeg', ext = 'jpg';
      if (tool.id === 'jpg-to-png' || tool.id === 'bg-remover') { mime = 'image/png'; ext = 'png'; }
      else if (tool.id === 'webp-convert') { mime = 'image/webp'; ext = 'webp'; }

      outputBlob = await new Promise(res => canvas.toBlob(res, mime, q));
      outputName = files[0].name.replace(/\.[^.]+$/, '') + `-filetools.${ext}`;
    }

    // 9. ZIP CREATOR & EXTRACTOR
    else if (tool.id === 'zip-create') {
      const zip = new JSZip();
      for (const f of files) zip.file(f.name, f);
      outputBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      outputName = 'filetools-archive.zip';
    } else if (tool.id === 'zip-extract') {
      const zip = await JSZip.loadAsync(files[0]);
      const entries = [];
      zip.forEach((relPath, entry) => { if (!entry.dir) entries.push(entry); });
      extraHTML = `<div class="file-list" style="margin-top:10px;">` +
        entries.map((e, i) => `<div class="file-item"><span>📄 ${e.name}</span><button class="btn btn-sm btn-primary" onclick="downloadZipEntry(${i})">Download</button></div>`).join('') +
        `</div>`;
      window._currentZipEntries = entries;
      outputBlob = files[0];
      outputName = files[0].name;
    }

    // 10. AUDIO & VIDEO TOOLS (Web Audio API & Canvas Frame Capture)
    else if (tool.id === 'audio-convert' || tool.id === 'audio-trim' || tool.id === 'video-to-mp3') {
      const arrayBuf = await files[0].arrayBuffer();
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const audioBuf = await audioCtx.decodeAudioData(arrayBuf);
      let start = 0, end = audioBuf.duration;
      if (tool.id === 'audio-trim') {
        start = Math.max(0, parseFloat(document.getElementById('optStartSec').value) || 0);
        end = Math.min(audioBuf.duration, parseFloat(document.getElementById('optEndSec').value) || audioBuf.duration);
      }
      outputBlob = audioBufferToWavBlob(audioBuf, start, end);
      outputName = files[0].name.replace(/\.[^.]+$/, '') + '-processed.wav';
    } else if (tool.id === 'video-to-gif' || tool.id === 'video-compress') {
      const vidUrl = URL.createObjectURL(files[0]);
      const video = document.createElement('video');
      video.src = vidUrl; video.muted = true;
      await new Promise(r => { video.onloadeddata = r; });
      video.currentTime = Math.min(1, video.duration / 2);
      await new Promise(r => { video.onseeked = r; });
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(640, video.videoWidth || 480);
      canvas.height = Math.round(canvas.width * ((video.videoHeight || 360) / (video.videoWidth || 480)));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      outputBlob = await new Promise(res => canvas.toBlob(res, 'image/webp', 0.75));
      outputName = files[0].name.replace(/\.[^.]+$/, '') + '-frame-preview.webp';
    }

    // 11. SHA-256 HASH CHECKSUM
    else if (tool.id === 'hash-gen') {
      const buf = await files[0].arrayBuffer();
      const hashBuf = await crypto.subtle.digest('SHA-256', buf);
      const hashHex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
      outputBlob = new Blob([`SHA-256 (${files[0].name}): ${hashHex}`], { type: 'text/plain' });
      outputName = `${files[0].name}.sha256.txt`;
      extraHTML = `<div style="font-family:monospace;font-size:12px;word-break:break-all;background:var(--bg-surface);padding:10px;border-radius:8px;margin-bottom:10px;"><strong>SHA-256:</strong> ${hashHex}</div>`;
    }

    updateProgress(100, 'Completed!');
    window._lastOutputBlob = outputBlob;
    window._lastOutputName = outputName;

    const newSize = outputBlob ? outputBlob.size : origSize;
    const savedPct = origSize > 0 ? Math.round(((origSize - newSize) / origSize) * 100) : 0;

    document.getElementById('resultContainer').innerHTML = `
      <div class="result-box">
        <div class="size-compare">
          <div class="stat-pill"><span>Original Size</span><strong>${formatBytes(origSize)}</strong></div>
          <div class="stat-pill"><span>Processed Size</span><strong>${formatBytes(newSize)}</strong></div>
          <div class="stat-pill"><span>Difference</span><strong>${savedPct >= 0 ? '-' + savedPct + '% Saved' : '+' + Math.abs(savedPct) + '%'}</strong></div>
        </div>
        ${extraHTML}
        <button class="btn btn-primary btn-full" onclick="triggerDownload(window._lastOutputBlob, window._lastOutputName)">⬇️ Download ${outputName}</button>
      </div>
    `;

    logHistory(tool.title, origSize, newSize);
    if (appState.settings.autoDownload && outputBlob) {
      triggerDownload(outputBlob, outputName);
    }
    showToast('✅ ' + tool.title + ' completed!');
  } catch (err) {
    console.error(err);
    showToast('❌ Error processing file: ' + err.message);
  }
}

window.downloadZipEntry = async function(idx) {
  const entry = window._currentZipEntries[idx];
  const blob = await entry.async('blob');
  triggerDownload(blob, entry.name.split('/').pop());
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function audioBufferToWavBlob(buffer, startSec, endSec) {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.floor(startSec * sampleRate);
  const endSample = Math.floor(endSec * sampleRate);
  const length = Math.max(1, endSample - startSample);
  const numChannels = buffer.numberOfChannels;
  const wavBuffer = new ArrayBuffer(44 + length * numChannels * 2);
  const view = new DataView(wavBuffer);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + length * numChannels * 2, true);
  writeStr(8, 'WAVE'); writeStr(12, 'fmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, length * numChannels * 2, true);
  let offset = 44;
  for (let i = startSample; i < endSample; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i] || 0));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
  }
  return new Blob([wavBuffer], { type: 'audio/wav' });
}

// Render interactive browser utilities (QR, Text-to-PDF, Word Counter, Size Calc, Base64, JSON)
function renderUtilityTool(tool, body) {
  if (tool.id === 'qr-generator') {
    body.innerHTML = `
      <div class="control-field" style="margin-bottom:12px;">
        <label>Enter URL, UPI ID, Wi-Fi or Text</label>
        <input type="text" id="qrInput" value="https://filetools.app" placeholder="https://..." />
      </div>
      <button class="btn btn-primary" onclick="generateQR()">Generate QR Code</button>
      <div id="qrOutput" style="margin-top:18px;display:flex;flex-direction:column;align-items:center;gap:12px;"></div>
    `;
    generateQR();
  } else if (tool.id === 'text-to-pdf') {
    body.innerHTML = `
      <div class="control-field" style="margin-bottom:12px;">
        <label>Document Title</label>
        <input type="text" id="pdfDocTitle" value="FILETOOLS Document" />
      </div>
      <div class="control-field" style="margin-bottom:12px;">
        <label>Document Content</label>
        <textarea id="pdfTextBody" rows="7" placeholder="Type or paste your text here...">Generated 100% locally in your browser using FILETOOLS.</textarea>
      </div>
      <button class="btn btn-primary btn-full" onclick="exportTextToPDF()">⬇️ Generate & Download PDF</button>
    `;
  } else if (tool.id === 'word-counter') {
    body.innerHTML = `
      <div class="control-field" style="margin-bottom:12px;">
        <label>Paste or Type Text</label>
        <textarea id="wcInput" rows="7" oninput="updateWordStats()" placeholder="Start typing..."></textarea>
      </div>
      <div class="size-compare" id="wcStats">
        <div class="stat-pill"><span>Words</span><strong>0</strong></div>
        <div class="stat-pill"><span>Characters</span><strong>0</strong></div>
        <div class="stat-pill"><span>Sentences</span><strong>0</strong></div>
        <div class="stat-pill"><span>Reading Time</span><strong>0 sec</strong></div>
      </div>
    `;
  } else if (tool.id === 'size-calc') {
    body.innerHTML = `
      <div class="controls-grid">
        <div class="control-field"><label>Value</label><input type="number" id="scVal" value="100" oninput="calcSizes()" /></div>
        <div class="control-field"><label>Unit</label><select id="scUnit" onchange="calcSizes()"><option value="MB">Megabytes (MB)</option><option value="GB">Gigabytes (GB)</option><option value="KB">Kilobytes (KB)</option></select></div>
      </div>
      <div id="scResult" class="result-box"></div>
    `;
    calcSizes();
  } else if (tool.id === 'base64-tool') {
    body.innerHTML = `
      <div class="control-field" style="margin-bottom:10px;"><label>Input Text / Base64</label><textarea id="b64In" rows="4" placeholder="Hello FILETOOLS"></textarea></div>
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <button class="btn btn-primary" onclick="document.getElementById('b64Out').value=btoa(unescape(encodeURIComponent(document.getElementById('b64In').value)))">Encode to Base64</button>
        <button class="btn btn-outline" onclick="try{document.getElementById('b64Out').value=decodeURIComponent(escape(atob(document.getElementById('b64In').value)))}catch(e){showToast('Invalid Base64')}">Decode from Base64</button>
      </div>
      <div class="control-field"><label>Output</label><textarea id="b64Out" rows="4" readonly></textarea></div>
    `;
  } else if (tool.id === 'json-formatter') {
    body.innerHTML = `
      <div class="control-field" style="margin-bottom:10px;"><label>Raw JSON</label><textarea id="jsonIn" rows="6">{"app":"FILETOOLS","free":true,"tools":30}</textarea></div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-primary" onclick="try{document.getElementById('jsonIn').value=JSON.stringify(JSON.parse(document.getElementById('jsonIn').value),null,2)}catch(e){showToast('Invalid JSON')}">Beautify JSON</button>
        <button class="btn btn-outline" onclick="try{document.getElementById('jsonIn').value=JSON.stringify(JSON.parse(document.getElementById('jsonIn').value))}catch(e){showToast('Invalid JSON')}">Minify JSON</button>
      </div>
    `;
  }
}

window.generateQR = function() {
  const box = document.getElementById('qrOutput');
  box.innerHTML = '';
  new QRCode(box, { text: document.getElementById('qrInput').value || 'FILETOOLS', width: 180, height: 180, colorDark: '#1e3a8a', colorLight: '#ffffff' });
  const btn = document.createElement('button');
  btn.className = 'btn btn-outline btn-sm';
  btn.innerText = '⬇️ Download QR PNG';
  btn.onclick = () => {
    const canvas = box.querySelector('canvas');
    if (canvas) canvas.toBlob(b => triggerDownload(b, 'filetools-qr.png'));
  };
  box.appendChild(btn);
};

window.exportTextToPDF = function() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const title = document.getElementById('pdfDocTitle').value || 'Document';
  const text = document.getElementById('pdfTextBody').value || '';
  doc.setFontSize(18); doc.text(title, 15, 20);
  doc.setFontSize(12);
  const lines = doc.splitTextToSize(text, 180);
  doc.text(lines, 15, 32);
  doc.save('filetools-text.pdf');
  showToast('✅ PDF Downloaded!');
};

window.updateWordStats = function() {
  const txt = document.getElementById('wcInput').value.trim();
  const words = txt ? txt.split(/\s+/).length : 0;
  const chars = txt.length;
  const sents = txt ? txt.split(/[.!?]+/).filter(Boolean).length : 0;
  const secs = Math.ceil((words / 200) * 60);
  document.getElementById('wcStats').innerHTML = `
    <div class="stat-pill"><span>Words</span><strong>${words}</strong></div>
    <div class="stat-pill"><span>Characters</span><strong>${chars}</strong></div>
    <div class="stat-pill"><span>Sentences</span><strong>${sents}</strong></div>
    <div class="stat-pill"><span>Reading Time</span><strong>${secs} sec</strong></div>
  `;
};

window.calcSizes = function() {
  const val = parseFloat(document.getElementById('scVal').value) || 0;
  const unit = document.getElementById('scUnit').value;
  const mult = unit === 'KB' ? 1024 : unit === 'MB' ? 1024 ** 2 : 1024 ** 3;
  const bytes = val * mult;
  document.getElementById('scResult').innerHTML = `
    <div class="size-compare">
      <div class="stat-pill"><span>Bytes</span><strong>${bytes.toLocaleString()}</strong></div>
      <div class="stat-pill"><span>Kilobytes</span><strong>${(bytes / 1024).toFixed(2)} KB</strong></div>
      <div class="stat-pill"><span>Megabytes</span><strong>${(bytes / (1024 ** 2)).toFixed(2)} MB</strong></div>
      <div class="stat-pill"><span>50 Mbps Transfer</span><strong>${((bytes * 8) / 50e6).toFixed(2)} sec</strong></div>
    </div>
  `;
};
