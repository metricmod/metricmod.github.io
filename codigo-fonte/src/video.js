/* MetricMod — janela de Vídeos (Fase 1).
   Abre MP4 (H.264, HEVC, VP9 e AV1, conforme o navegador), WebM e outros vídeos, pilhas TIFF e sequências de imagens.
   Quadro a quadro com o horário gravado no arquivo; intervalo; escala e tempo; rastreamento manual com distância e
   velocidade; intensidade ao longo do tempo (como o Plot Z-axis Profile do ImageJ); extrair quadros e enviá-los às fotos.
   Módulo separado do restante do app (pode ser liberado à parte). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const UNITS = ['nm', 'µm', 'mm', 'cm', 'm', 'in'];
  const COLORS = ['#35c2a6', '#f5b700', '#ff6b6b', '#5aa9ff', '#c58cff', '#ff9f43', '#7bed9f', '#ff7fd1'];
  const nf = (v, d) => Number.isFinite(v) ? v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
  const num = (v) => Number.isFinite(v) ? String(+v.toPrecision(10)).replace('.', ',') : '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const V = {
    src: null, k: 0, a: 0, b: 0, view: { z: 1, ox: 0, oy: 0 }, tool: 'move',
    scale: null, dt: null, // dt: tempo entre quadros definido pelo usuário (pilhas e sequências sem tempo no arquivo)
    tracks: [], act: -1, auto: true, step: 1,
    roi: null, roiShape: 'rect', series: null, tab: 'track', playing: false, busy: false, drag: null, temp: null,
  };

  /* ================= FONTES ================= */
  const white = (c) => { const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return x; };
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // MP4: tabela de amostras própria + WebCodecs. Quadros em ordem de exibição, com o horário do arquivo.
  async function mp4Source(file) {
    if (!window.VideoDecoder) return null;
    const read = async (p, l) => new Uint8Array(await file.slice(p, Math.min(file.size, p + l)).arrayBuffer());
    let info; try { info = await MM.parseMP4(read, file.size); } catch { return null; }
    if (info.fragmented && !info.samples.length) return null;
    const cfg = { codec: info.codec, codedWidth: info.codedW, codedHeight: info.codedH };
    if (info.description) cfg.description = info.description;
    try { if (!(await VideoDecoder.isConfigSupported(cfg)).supported) return { unsupported: info.codec }; } catch { return { unsupported: info.codec }; }
    const rot = info.rotation, swap = rot === 90 || rot === 270, W = swap ? info.codedH : info.codedW, H = swap ? info.codedW : info.codedH;
    const S = info.samples, n = S.length, cache = new Map(), MAXC = 30;
    const draw = (vf) => { // aplica a rotação gravada pelo celular
      const c = mkCanvas(W, H), x = white(c);
      const fw = vf.displayWidth, fh = vf.displayHeight;
      x.save(); x.translate(W / 2, H / 2); x.rotate(rot * Math.PI / 180); x.drawImage(vf, -fw / 2, -fh / 2, fw, fh); x.restore();
      return c;
    };
    const tsToK = new Map(); S.forEach((s, d) => tsToK.set(s.ts, info.presIdx[d]));
    // decodifica as amostras d0..d1 (ordem de decodificação); onFrame(k, canvas) para cada quadro exibido
    async function decode(d0, d1, onFrame) {
      let err = null; const done = [];
      const dec = new VideoDecoder({ output: (vf) => { try { const k = tsToK.get(vf.timestamp); if (k != null) onFrame(k, draw(vf)); } finally { vf.close(); } }, error: (e) => { err = e; } });
      dec.configure(cfg);
      const lo = S[d0].off; let hi = 0; for (let d = d0; d <= d1; d++) hi = Math.max(hi, S[d].off + S[d].size);
      const CH = 32 * 1048576; let bufStart = -1, buf = null;
      for (let d = d0; d <= d1; d++) {
        if (err) break;
        const s = S[d];
        if (bufStart < 0 || s.off < bufStart || s.off + s.size > bufStart + buf.length) { bufStart = s.off; buf = await read(s.off, Math.max(s.size, Math.min(CH, hi - s.off))); }
        dec.decode(new EncodedVideoChunk({ type: s.key || d === d0 ? 'key' : 'delta', timestamp: s.ts, duration: s.dur, data: buf.subarray(s.off - bufStart, s.off - bufStart + s.size) }));
        if (dec.decodeQueueSize > 12) await new Promise((r) => dec.addEventListener('dequeue', r, { once: true }));
      }
      if (!err) await dec.flush().catch((e) => { err = e; });
      dec.close(); done.push(1);
      if (err) throw err;
    }
    const keyBefore = (d) => { while (d > 0 && !S[d].key) d--; return d; };
    const keyAfter = (d) => { d++; while (d < n && !S[d].key) d++; return d; };
    return {
      kind: 'MP4', codec: info.codec, name: file.name, W, H, n, times: info.times, timeFromFile: true, rotation: rot,
      async frame(k) {
        if (cache.has(k)) { const c = cache.get(k); cache.delete(k); cache.set(k, c); return c; }
        const d = info.order[k], g = keyBefore(d), e = Math.min(keyAfter(d) - 1, d + 24);
        let maxD = d; for (let j = k; j <= Math.min(n - 1, k + 24); j++) { const dj = info.order[j]; if (dj >= g && dj <= e) maxD = Math.max(maxD, dj); }
        await decode(g, maxD, (kk, c) => { if (kk >= k - 2 && kk <= k + 24) { cache.set(kk, c); while (cache.size > MAXC) cache.delete(cache.keys().next().value); } });
        return cache.get(k);
      },
      // percorre os quadros a..b em ordem, decodificando uma vez só
      async each(a, b, step, fn, prog) {
        const want = new Set(); for (let k = a; k <= b; k += step) want.add(k);
        let d0 = Infinity, d1 = -1; for (const k of want) { d0 = Math.min(d0, info.order[k]); d1 = Math.max(d1, info.order[k]); }
        d0 = keyBefore(d0); let got = 0; const pend = new Map(); let next = a;
        await decode(d0, d1, (k, c) => {
          if (!want.has(k)) return; pend.set(k, c);
          while (pend.has(next)) { fn(next, pend.get(next)); pend.delete(next); got++; if (prog) prog(got, want.size); next += step; }
        });
        while (next <= b) { if (pend.has(next)) { fn(next, pend.get(next)); got++; } next += step; }
      },
    };
  }

  // Outros vídeos (WebM, MOV…): o elemento de vídeo do navegador. Os horários dos quadros são lidos numa passada.
  async function htmlVideoSource(file, prog) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(file);
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('formato de vídeo não suportado por este navegador')); });
    const W = v.videoWidth, H = v.videoHeight, times = [];
    if (!v.requestVideoFrameCallback) throw new Error('este navegador não permite ler os quadros do vídeo');
    await new Promise((res) => {
      const cb = (now, md) => { if (!times.length || md.mediaTime > times[times.length - 1] + 1e-6) times.push(md.mediaTime); if (prog) prog(v.currentTime, v.duration); if (!v.ended) v.requestVideoFrameCallback(cb); };
      v.requestVideoFrameCallback(cb); v.onended = () => setTimeout(res, 50); v.playbackRate = 1; v.play().catch(res);
    });
    v.pause(); const t0 = times[0] || 0;
    const cache = new Map();
    const grab = async (k) => {
      const t = times[k], tn = k + 1 < times.length ? times[k + 1] : t + 0.02;
      await new Promise((res) => { v.onseeked = res; v.currentTime = (t + tn) / 2; });
      const c = mkCanvas(W, H); white(c).drawImage(v, 0, 0, W, H); return c;
    };
    return {
      kind: file.type || 'vídeo', name: file.name, W, H, n: times.length, times: times.map((t) => t - t0), timeFromFile: true, approx: true,
      async frame(k) { if (!cache.has(k)) { cache.set(k, await grab(k)); if (cache.size > 20) cache.delete(cache.keys().next().value); } return cache.get(k); },
      async each(a, b, step, fn, p) { let i = 0; const tot = Math.floor((b - a) / step) + 1; for (let k = a; k <= b; k += step) { fn(k, await this.frame(k)); if (p) p(++i, tot); } },
    };
  }

  // Pilha TIFF (várias páginas): valores originais (8, 16 ou 32 bits), escala e intervalo de tempo gravados pelo ImageJ.
  async function tiffSource(file) {
    const buf = await file.arrayBuffer(), r = await MM.decodeTIFF(buf, 3000);
    const desc = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 1 << 20)));
    const fi = /finterval=([0-9.eE+-]+)/.exec(desc), fps = /\bfps=([0-9.eE+-]+)/.exec(desc);
    const dt = fi ? +fi[1] : fps && +fps[1] > 0 ? 1 / +fps[1] : null, p0 = r.pages[0];
    return {
      kind: 'TIFF', name: file.name, W: p0.W, H: p0.H, n: r.pages.length, times: r.pages.map((_, k) => k * (dt || 1)), timeFromFile: !!dt,
      cal: p0.cal, pages: r.pages, total: r.total,
      async frame(k) { const p = this.pages[k]; const c = mkCanvas(p.W, p.H); c.getContext('2d').putImageData(new ImageData(p.rgba, p.W, p.H), 0, 0); return c; },
      raw(k) { return this.pages[k].gray || null; },
      async each(a, b, step, fn, p) { let i = 0; const tot = Math.floor((b - a) / step) + 1; for (let k = a; k <= b; k += step) { fn(k, await this.frame(k)); if (p) p(++i, tot); } },
    };
  }

  // Sequência de imagens (uma por quadro, em ordem de nome).
  async function seqSource(files) {
    files = files.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt', { numeric: true }));
    const load = async (f) => { const bm = await createImageBitmap(f, { colorSpaceConversion: 'none', imageOrientation: 'from-image', premultiplyAlpha: 'none' }); const c = mkCanvas(bm.width, bm.height); white(c).drawImage(bm, 0, 0); bm.close && bm.close(); return c; };
    const c0 = await load(files[0]), cache = new Map([[0, c0]]);
    return {
      kind: 'sequência de imagens', name: `${files[0].name} … (${files.length} imagens)`, W: c0.width, H: c0.height, n: files.length, times: files.map((_, k) => k), timeFromFile: false,
      async frame(k) { if (!cache.has(k)) { cache.set(k, await load(files[k])); if (cache.size > 20) cache.delete(cache.keys().next().value); } return cache.get(k); },
      async each(a, b, step, fn, p) { let i = 0; const tot = Math.floor((b - a) / step) + 1; for (let k = a; k <= b; k += step) { fn(k, await this.frame(k)); if (p) p(++i, tot); } },
    };
  }

  /* ================= TEMPO E ESCALA ================= */
  const tOf = (k) => V.src.timeFromFile ? V.src.times[k] : V.dt ? k * V.dt : k;
  const tUnit = () => V.src && (V.src.timeFromFile || V.dt) ? 's' : 'quadro';
  const ppu = () => V.scale ? V.scale.ppu : 1;
  const sUnit = () => V.scale ? V.scale.unit : 'px';
  const fmtT = (t) => tUnit() === 's' ? `${nf(t, t < 10 ? 3 : 2)} s` : `quadro ${t + 1}`;

  /* ================= INTERFACE ================= */
  const ui = {};
  function build() {
    if ($('vidWin')) return;
    const w = document.createElement('section'); w.id = 'vidWin'; w.hidden = true; w.setAttribute('aria-label', 'Vídeos');
    w.innerHTML = `
    <header class="vHead"><strong>Vídeos</strong>
      <button class="tbtn" id="vOpen" title="Abrir vídeo (MP4, WebM, MOV), pilha TIFF ou várias imagens">Abrir<span class="vLong"> vídeo, pilha ou sequência</span></button>
      <input type="file" id="vFile" accept="video/*,.mp4,.m4v,.mov,.webm,.tif,.tiff,image/*" multiple hidden>
      <span id="vName" class="vName"></span><div class="spacer"></div>
      <button class="tbtn icon" id="vZoomOut" title="Diminuir zoom">−</button><button class="tbtn icon" id="vZoomIn" title="Aumentar zoom">+</button><button class="tbtn" id="vFit">Ajustar</button>
      <button class="tbtn" id="vClose" title="Voltar para as fotos">Fechar</button></header>
    <div class="vBody">
      <aside class="vSide" id="vSide"></aside>
      <div class="vMain"><div class="vStage" id="vStage"><canvas id="vCv"></canvas><div id="vEmpty" class="vEmpty">Abra um vídeo (MP4, WebM, MOV), uma pilha TIFF ou várias imagens em sequência.<br>Nada é enviado: tudo roda neste aparelho.</div></div>
        <div class="vTime" id="vTime">
          <button class="tbtn icon" data-v="first" title="Primeiro quadro (Home)">⏮</button><button class="tbtn icon" data-v="prev" title="Quadro anterior (←)">◀</button>
          <button class="tbtn icon" data-v="play" id="vPlay" title="Reproduzir (espaço)">▶</button><button class="tbtn icon" data-v="next" title="Próximo quadro (→)">▶|</button><button class="tbtn icon" data-v="last" title="Último quadro (End)">⏭</button>
          <input type="range" id="vSlider" min="0" max="0" value="0"><span id="vPos" class="vPos"></span>
          <button class="tbtn" data-v="setA" title="Início do intervalo = quadro atual">[ Início</button><button class="tbtn" data-v="setB" title="Fim do intervalo = quadro atual">Fim ]</button>
        </div></div>
      <aside class="vRes" id="vRes"></aside>
    </div>`;
    document.body.appendChild(w);
    ui.cv = $('vCv'); ui.ctx = ui.cv.getContext('2d');
    $('vOpen').onclick = () => $('vFile').click();
    $('vFile').onchange = (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) openFiles(f); };
    $('vClose').onclick = close;
    $('vFit').onclick = () => { fit(); draw(); };
    $('vZoomIn').onclick = () => zoomAt(1.25); $('vZoomOut').onclick = () => zoomAt(0.8);
    $('vTime').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) timeAct(b.dataset.v); };
    $('vSlider').oninput = (e) => go(+e.target.value);
    $('vSide').onclick = sideClick; $('vSide').onchange = sideChange; $('vRes').onclick = resClick;
    const st = $('vStage');
    st.addEventListener('wheel', (e) => { if (!V.src) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e); }, { passive: false });
    st.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    st.addEventListener('dragover', (e) => e.preventDefault());
    st.addEventListener('drop', (e) => { e.preventDefault(); const f = [...e.dataTransfer.files]; if (f.length) openFiles(f); });
    new ResizeObserver(() => { if (V.src) { sizeCanvas(); draw(); } }).observe(st);
    document.addEventListener('keydown', key);
  }
  const open = () => { build(); $('vidWin').hidden = false; document.body.classList.add('vOpen'); renderSide(); renderRes(); sizeCanvas(); if (V.src) { fit(); draw(); } };
  const close = () => { V.playing = false; $('vidWin').hidden = true; document.body.classList.remove('vOpen'); };
  const toast = (m) => window.MetricMod && MetricMod.toast ? MetricMod.toast(m) : console.log(m);
  const busy = (on, msg) => { V.busy = on; $('vName').textContent = on && msg ? msg : V.src ? `${V.src.name} · ${V.src.kind}` : ''; document.body.style.cursor = on ? 'progress' : ''; };

  async function openFiles(files) {
    busy(true, 'Abrindo…');
    try {
      let src = null; const f = files[0];
      if (files.length > 1 && files.every((x) => /^image\//.test(x.type) || /\.(png|jpe?g|bmp|webp|tiff?)$/i.test(x.name))) src = await seqSource(files.filter((x) => !/\.tiff?$/i.test(x.name)).length === files.length ? files : files);
      else if (/\.tiff?$/i.test(f.name)) src = await tiffSource(f);
      else if (/^image\//.test(f.type)) src = await seqSource([f]);
      else {
        if (/\.(mp4|m4v|mov)$/i.test(f.name) || f.type === 'video/mp4' || f.type === 'video/quicktime') src = await mp4Source(f);
        if (src && src.unsupported) { toast(`Este navegador não decodifica o codec ${src.unsupported} quadro a quadro; tentando pelo reprodutor de vídeo.`); src = null; }
        if (!src) { busy(true, 'Lendo os quadros do vídeo (reprodução rápida)…'); src = await htmlVideoSource(f, (t, d) => busy(true, `Lendo os quadros: ${Math.round(100 * t / (d || 1))}%`)); toast('Vídeo lido pelo reprodutor do navegador: horários dos quadros medidos durante a reprodução. Para quadros exatos, use MP4.'); }
      }
      V.src = src; V.k = 0; V.a = 0; V.b = src.n - 1; V.tracks = []; V.act = -1; V.roi = null; V.series = null; V.dt = null; V.tool = 'move';
      if (src.cal) V.scale = { ppu: src.cal.ppu, unit: src.cal.unit, fromFile: true };
      else if (!V.scale && window.MetricMod && MetricMod.S && (MetricMod.S.scale || MetricMod.S.lastScale)) { const s = MetricMod.S.scale || MetricMod.S.lastScale; V.scale = { ppu: s.ppu, unit: s.unit, inherited: true }; }
      $('vEmpty').hidden = true; $('vSlider').max = src.n - 1;
      busy(false); sizeCanvas(); fit(); await go(0); renderSide(); renderRes();
      if (src.total && src.total > src.n) toast(`A pilha tem ${src.total} páginas; abri as ${src.n} primeiras.`);
      if (!src.timeFromFile) toast('O arquivo não informa o tempo entre os quadros. Defina em "Tempo e escala" para ter velocidades em segundos.');
    } catch (e) { busy(false); toast(`Não consegui abrir: ${e && e.message ? e.message : e}`); }
  }

  /* ---------- tela ---------- */
  let cur = null;
  function sizeCanvas() { const st = $('vStage'), r = st.getBoundingClientRect(), d = devicePixelRatio || 1; ui.cv.width = Math.max(1, r.width * d); ui.cv.height = Math.max(1, r.height * d); ui.cv.style.width = r.width + 'px'; ui.cv.style.height = r.height + 'px'; ui.d = d; }
  function fit() { if (!V.src) return; const w = ui.cv.width / ui.d, h = ui.cv.height / ui.d, z = Math.min(w / V.src.W, h / V.src.H) * 0.96; V.view = { z, ox: (w - V.src.W * z) / 2, oy: (h - V.src.H * z) / 2 }; }
  function zoomAt(f, e) { if (!V.src) return; const r = ui.cv.getBoundingClientRect(), mx = e ? e.clientX - r.left : r.width / 2, my = e ? e.clientY - r.top : r.height / 2, v = V.view; const nz = Math.min(40, Math.max(0.02, v.z * f)); v.ox = mx - (mx - v.ox) * nz / v.z; v.oy = my - (my - v.oy) * nz / v.z; v.z = nz; draw(); }
  const toImg = (e) => { const r = ui.cv.getBoundingClientRect(), v = V.view; return [(e.clientX - r.left - v.ox) / v.z, (e.clientY - r.top - v.oy) / v.z]; };
  async function go(k) {
    if (!V.src) return; k = Math.max(0, Math.min(V.src.n - 1, k | 0)); V.k = k; $('vSlider').value = k;
    try { const c = await V.src.frame(k); if (V.k === k) { cur = c; draw(); } } catch (e) { toast(`Erro ao ler o quadro ${k + 1}: ${e && e.message ? e.message : e}`); }
    pos();
  }
  function pos() { if (!V.src) return; $('vPos').textContent = `Quadro ${V.k + 1} de ${V.src.n} · ${fmtT(tOf(V.k))} · intervalo ${V.a + 1}–${V.b + 1}`; }
  function draw() {
    const x = ui.ctx, d = ui.d || 1, v = V.view; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, ui.cv.width, ui.cv.height);
    if (!V.src || !cur) return;
    x.setTransform(d * v.z, 0, 0, d * v.z, d * v.ox, d * v.oy); x.imageSmoothingEnabled = v.z < 2; x.drawImage(cur, 0, 0);
    const lw = 2 / v.z;
    // trajetórias
    V.tracks.forEach((t, i) => {
      const P = [...t.pts.entries()].sort((a, b) => a[0] - b[0]); if (!P.length) return;
      x.strokeStyle = t.color; x.lineWidth = lw * (i === V.act ? 1.4 : 1); x.globalAlpha = 0.9; x.beginPath();
      P.forEach(([k, p], j) => { if (k > V.k) return; j ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); }); x.stroke();
      x.globalAlpha = 1;
      for (const [k, p] of P) { if (k > V.k) continue; const r = (k === V.k ? 6 : 3) / v.z; x.fillStyle = k === V.k ? '#fff' : t.color; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); if (k === V.k) { x.strokeStyle = t.color; x.lineWidth = 2 / v.z; x.stroke(); } }
      const last = P.filter(([k]) => k <= V.k).pop(); if (last) { x.font = `${13 / v.z}px sans-serif`; x.fillStyle = t.color; x.fillText(t.name, last[1].x + 8 / v.z, last[1].y - 8 / v.z); }
    });
    // região de intensidade
    const roi = V.temp && V.temp.kind === 'roi' ? V.temp : V.roi;
    if (roi) { x.strokeStyle = '#f5b700'; x.lineWidth = lw; x.setLineDash([6 / v.z, 4 / v.z]); x.beginPath(); roiPath(x, roi); x.stroke(); x.setLineDash([]); }
    // linha da escala
    const sl = V.temp && V.temp.kind === 'scale' ? V.temp : V.scaleLine ? { a: V.scaleLine[0], b: V.scaleLine[1] } : null;
    if (sl && (V.tool === 'scale' || V.temp)) { x.strokeStyle = '#f5b700'; x.lineWidth = lw * 1.5; x.beginPath(); x.moveTo(sl.a[0], sl.a[1]); x.lineTo(sl.b[0], sl.b[1]); x.stroke(); }
  }
  // região com cantos em pixels inteiros, como ao desenhar no ImageJ
  const roiBox = (r) => { const x0 = Math.round(Math.min(r.a[0], r.b[0])), y0 = Math.round(Math.min(r.a[1], r.b[1])); return [x0, y0, Math.round(Math.max(r.a[0], r.b[0])) - x0, Math.round(Math.max(r.a[1], r.b[1])) - y0]; };
  const roiPoly = (r) => { const [x0, y0, w, h] = roiBox(r); return r.shape === 'oval' ? MM.ovalPolygon(x0, y0, w, h) : [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]]; };
  // máscara: retângulo pela regra de pixels do polígono; elipse pela regra do ImageJ (OvalRoi)
  const roiMask = (r) => { const [x0, y0, w, h] = roiBox(r), W = V.src.W, H = V.src.H, m = r.shape === 'oval' ? MM.ovalMask(x0, y0, w, h) : MM.rasterPolygon(roiPoly(r), W, H), o = MM.newMask(0, 0, W, H);
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const x = i + m.x, y = j + m.y; if (m.data[j * m.w + i] && x >= 0 && y >= 0 && x < W && y < H) o.data[y * W + x] = 1; } return MM.cropMask(o); };
  const roiPath = (x, r) => { const p = roiPoly(r); p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); };

  /* ---------- tempo ---------- */
  async function timeAct(a) {
    if (!V.src) return;
    if (a === 'first') go(0); else if (a === 'last') go(V.src.n - 1); else if (a === 'prev') go(V.k - 1); else if (a === 'next') go(V.k + 1);
    else if (a === 'setA') { V.a = V.k; if (V.b < V.a) V.b = V.src.n - 1; pos(); renderSide(); }
    else if (a === 'setB') { V.b = V.k; if (V.a > V.b) V.a = 0; pos(); renderSide(); }
    else if (a === 'play') play();
  }
  async function play() {
    if (V.playing) { V.playing = false; $('vPlay').textContent = '▶'; return; }
    V.playing = true; $('vPlay').textContent = '❚❚'; let k = V.k >= V.b ? V.a : V.k; const t0 = performance.now(), base = tOf(k);
    while (V.playing && k <= V.b) {
      await go(k);
      const target = tUnit() === 's' ? (tOf(Math.min(k + 1, V.b)) - base) * 1000 : (k + 1 - V.a) * 100, wait = target - (performance.now() - t0);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      k++;
      if (tUnit() === 's') while (k < V.b && (tOf(k + 1) - base) * 1000 < performance.now() - t0) k++; // pula quadros se a tela não acompanhar
    }
    V.playing = false; $('vPlay').textContent = '▶';
  }
  function key(e) {
    if ($('vidWin').hidden || !V.src || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const big = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(V.k + big); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(V.k - big); }
    else if (e.key === 'Home') go(0); else if (e.key === 'End') go(V.src.n - 1); else if (e.key === ' ') { e.preventDefault(); play(); }
    else if (e.key === 'Escape') { V.temp = null; draw(); }
  }

  /* ---------- ponteiro ---------- */
  function down(e) {
    if (!V.src || e.button === 2) return;
    const p = toImg(e);
    if (V.tool === 'move' || e.button === 1) { V.drag = { pan: true, x: e.clientX, y: e.clientY, ox: V.view.ox, oy: V.view.oy }; return; }
    if (V.tool === 'track') { addPoint(p); return; }
    if (V.tool === 'roi') { V.temp = { kind: 'roi', shape: V.roiShape, a: p, b: p }; V.drag = { roi: true }; return; }
    if (V.tool === 'scale') { V.temp = { kind: 'scale', a: p, b: p }; V.drag = { scale: true }; }
  }
  function move(e) {
    if (!V.drag) return;
    if (V.drag.pan) { V.view.ox = V.drag.ox + e.clientX - V.drag.x; V.view.oy = V.drag.oy + e.clientY - V.drag.y; draw(); return; }
    V.temp.b = toImg(e); draw();
  }
  function up() {
    if (!V.drag) return; const d = V.drag; V.drag = null;
    if (d.roi) { const r = V.temp; V.temp = null; if (Math.abs(r.b[0] - r.a[0]) * V.view.z < 4 || Math.abs(r.b[1] - r.a[1]) * V.view.z < 4) { draw(); return; } V.roi = r; V.series = null; renderSide(); draw(); }
    if (d.scale) { const r = V.temp; V.temp = null; if (Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]) * V.view.z < 8) { draw(); return; } V.scaleLine = [r.a, r.b]; renderSide(); draw(); const i = $('vKnown'); if (i) i.focus(); }
  }

  /* ---------- rastreamento ---------- */
  function newTrack() { const i = V.tracks.length; V.tracks.push({ name: `T${i + 1}`, color: COLORS[i % COLORS.length], pts: new Map() }); V.act = i; V.tool = 'track'; renderSide(); renderRes(); }
  function addPoint(p) {
    if (V.act < 0) newTrack();
    if (p[0] < 0 || p[1] < 0 || p[0] > V.src.W || p[1] > V.src.H) return;
    V.tracks[V.act].pts.set(V.k, { x: p[0], y: p[1] }); renderRes(); draw(); const sel = $('vAct'); if (sel) sel.options[V.act].textContent = `${V.tracks[V.act].name} (${V.tracks[V.act].pts.size} pontos)`;
    if (V.auto && V.k + V.step <= V.src.n - 1) go(V.k + V.step);
  }
  const trackStats = (t) => MM.trackStats([...t.pts.entries()].sort((a, b) => a[0] - b[0]).map(([k, p]) => ({ k, t: tOf(k), x: p.x, y: p.y })), ppu());

  /* ---------- intensidade ao longo do tempo ---------- */
  async function runSeries() {
    if (!V.roi) { toast('Desenhe antes a região (botão "Desenhar região").'); return; }
    const full = roiMask(V.roi);
    if (!MM.maskCount(full)) { toast('A região ficou vazia.'); return; }
    const m = { x: 0, y: 0, w: full.w, h: full.h, data: full.data }, rows = [], tmp = mkCanvas(full.w, full.h), tx = tmp.getContext('2d', { willReadFrequently: true });
    busy(true, 'Medindo a intensidade em cada quadro…');
    try {
      await V.src.each(V.a, V.b, 1, (k, c) => {
        let st;
        const raw = V.src.raw && V.src.raw(k);
        if (raw) { const sub = new Float32Array(full.w * full.h); for (let j = 0; j < full.h; j++) for (let i = 0; i < full.w; i++) sub[j * full.w + i] = raw[(j + full.y) * V.src.W + i + full.x]; st = MM.intensityStats(m, null, full.w, sub); }
        else { tx.clearRect(0, 0, full.w, full.h); tx.drawImage(c, -full.x, -full.y); st = MM.intensityStats(m, tx.getImageData(0, 0, full.w, full.h).data, full.w); }
        rows.push({ k, t: tOf(k), mean: st.mean, sd: st.sd, min: st.min, max: st.max, n: st.n });
      }, (i, n) => busy(true, `Medindo a intensidade: quadro ${i} de ${n}`));
      V.series = { rows, area: MM.maskCount(full), shape: V.roi.shape }; V.tab = 'int';
    } catch (e) { toast(`Não consegui medir: ${e && e.message ? e.message : e}`); }
    busy(false); renderRes();
  }

  /* ---------- extrair ---------- */
  const base = () => (V.src.name || 'video').replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '_').slice(0, 60);
  const frameName = (k) => `${base()}_q${String(k + 1).padStart(String(V.src.n).length, '0')}${tUnit() === 's' ? `_${nf(tOf(k), 3).replace(',', 's')}` : ''}`;
  const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const pngBlob = (c) => new Promise((r) => c.toBlob(r, 'image/png'));
  async function sendFrames(all) {
    if (!window.MetricMod || !MetricMod.addCanvases) return;
    const step = Math.max(1, +($('vEvery') || {}).value || 1), list = [];
    const ks = []; if (all) for (let k = V.a; k <= V.b; k += step) ks.push(k); else ks.push(V.k);
    if (ks.length > 300) { toast(`São ${ks.length} quadros; o limite é 300 por vez. Aumente o "a cada" ou diminua o intervalo.`); return; }
    busy(true, 'Separando os quadros…');
    const want = new Set(ks);
    await V.src.each(ks[0], ks[ks.length - 1], 1, (k, c) => { if (want.has(k)) { const o = mkCanvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); list.push({ name: `${frameName(k)}.png`, canvas: o, scale: V.scale ? { ppu: V.scale.ppu, unit: V.scale.unit } : null }); } }, (i, n) => busy(true, `Separando os quadros: ${i} de ${n}`));
    busy(false); close(); MetricMod.addCanvases(list);
  }
  async function exportZip() {
    const step = Math.max(1, +($('vEvery') || {}).value || 1), files = [];
    const n = Math.floor((V.b - V.a) / step) + 1; if (n > 2000) { toast('Mais de 2000 quadros: aumente o "a cada" ou diminua o intervalo.'); return; }
    busy(true, 'Gerando as imagens…'); const blobs = [];
    await V.src.each(V.a, V.b, step, (k, c) => { const o = mkCanvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); blobs.push([k, pngBlob(o)]); }, (i, t) => busy(true, `Gerando as imagens: ${i} de ${t}`));
    for (const [k, p] of blobs) files.push({ name: `${frameName(k)}.png`, data: new Uint8Array(await (await p).arrayBuffer()) });
    dl(zip(files), `${base()}_quadros.zip`); busy(false); toast(`${files.length} quadros salvos em ZIP (PNG sem perda).`);
  }
  // ZIP sem compressão (as imagens PNG já são comprimidas)
  function zip(files) {
    const T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
    const crc = (d) => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const parts = [], cen = []; let off = 0; const enc = new TextEncoder();
    for (const f of files) {
      const nm = enc.encode(f.name), c = crc(f.data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, c, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, nm.length, true);
      parts.push(h, nm, f.data);
      const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint32(16, c, true); e.setUint32(20, f.data.length, true); e.setUint32(24, f.data.length, true); e.setUint16(28, nm.length, true); e.setUint32(42, off, true);
      cen.push(e, nm); off += 30 + nm.length + f.data.length;
    }
    const cs = cen.reduce((s, x) => s + x.byteLength, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...cen, end], { type: 'application/zip' });
  }

  /* ---------- painel de ações ---------- */
  function renderSide() {
    const s = $('vSide'); if (!s) return;
    if (!V.src) { s.innerHTML = `<div class="vCard"><h4>Começar</h4><p>Abra um vídeo, uma pilha TIFF ou várias imagens. Com o vídeo aberto, aparecem as ações: navegar quadro a quadro, rastrear objetos, medir a intensidade ao longo do tempo e extrair quadros.</p></div>`; return; }
    const S = V.src, dur = S.n > 1 ? tOf(S.n - 1) - tOf(0) : 0, fps = tUnit() === 's' && dur > 0 ? (S.n - 1) / dur : null;
    const tool = (t, label) => `<button class="vTool ${V.tool === t ? 'on' : ''}" data-tool="${t}">${label}</button>`;
    s.innerHTML = `
      <div class="vCard"><h4>Arquivo</h4><p>${esc(S.kind)}${S.codec ? ` (${esc(S.codec)})` : ''} · ${S.W} × ${S.H} px${S.rotation ? ` · girado ${S.rotation}°` : ''}<br>${S.n} quadros${tUnit() === 's' ? ` · ${nf(dur, 2)} s · ${nf(fps, 2)} quadros/s em média` : ''}${S.approx ? '<br><span class="vWarn">Horários medidos pelo reprodutor; para quadros exatos, use MP4.</span>' : ''}</p></div>
      <div class="vCard"><h4>Ferramenta</h4><div class="vTools">${tool('move', 'Mover')}${tool('track', 'Rastrear')}${tool('roi', 'Região')}${tool('scale', 'Escala')}</div></div>
      ${V.tool === 'scale' ? `<div class="vCard"><h4>Escala</h4><p>Arraste uma linha sobre um objeto de tamanho conhecido e informe a medida.</p>
        <div class="vRow"><input type="number" id="vKnown" min="0" step="any" placeholder="medida"><select id="vUnit">${UNITS.map((u) => `<option ${V.scale && V.scale.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select><button class="gbtn" data-a="scaleOk" ${V.scaleLine ? '' : 'disabled'}>Aplicar</button></div></div>` : ''}
      <div class="vCard"><h4>Tempo e escala</h4>
        <p>Escala: ${V.scale ? `1 ${esc(V.scale.unit)} = ${nf(V.scale.ppu, 3)} px${V.scale.fromFile ? ' (do arquivo)' : V.scale.inherited ? ' (das fotos)' : ''}` : 'sem escala (resultados em pixels)'}${V.scale ? ' <button class="link" data-a="noScale">remover</button>' : ''}</p>
        ${S.timeFromFile ? `<p>Tempo: horários gravados no arquivo.</p>` : `<div class="vRow"><label>Tempo entre quadros (s)</label><input type="number" id="vDt" min="0" step="any" value="${V.dt || ''}" placeholder="ex.: 0,5"></div>`}</div>
      <div class="vCard"><h4>Rastrear (manual)</h4><p>Clique no objeto em cada quadro. A trajetória dá distância, deslocamento e velocidade.</p>
        <div class="vRow"><button class="gbtn" data-a="newTrack">Nova trajetória</button><button class="gbtn" data-a="delPt" ${V.act >= 0 ? '' : 'disabled'}>Apagar ponto deste quadro</button></div>
        <label class="chk"><input type="checkbox" id="vAuto" ${V.auto ? 'checked' : ''}> Avançar sozinho após o clique, a cada <input type="number" id="vStep" min="1" value="${V.step}" class="vSmall"> quadro(s)</label>
        ${V.tracks.length ? `<div class="vRow">Ativa: <select id="vAct">${V.tracks.map((t, i) => `<option value="${i}" ${i === V.act ? 'selected' : ''}>${t.name} (${t.pts.size} pontos)</option>`).join('')}</select></div>` : ''}</div>
      <div class="vCard"><h4>Intensidade ao longo do tempo</h4><p>Desenhe uma região e meça a intensidade média em cada quadro do intervalo (como o Plot Z-axis Profile do ImageJ).</p>
        <div class="vRow"><select id="vShape"><option value="rect" ${V.roiShape === 'rect' ? 'selected' : ''}>Retângulo</option><option value="oval" ${V.roiShape === 'oval' ? 'selected' : ''}>Elipse</option></select><button class="gbtn" data-a="roi">Desenhar região</button><button class="gbtn" data-a="series" ${V.roi ? '' : 'disabled'}>Medir</button></div></div>
      <div class="vCard"><h4>Extrair quadros</h4><p>Intervalo atual: quadros ${V.a + 1} a ${V.b + 1}. Use [ Início e Fim ] na barra de tempo.</p>
        <div class="vRow"><label>A cada</label><input type="number" id="vEvery" min="1" value="1" class="vSmall"><label>quadro(s)</label></div>
        <div class="vRow"><button class="gbtn" data-a="sendOne">Quadro atual → fotos</button><button class="gbtn" data-a="sendAll">Intervalo → fotos</button></div>
        <div class="vRow"><button class="gbtn" data-a="png">Salvar quadro (PNG)</button><button class="gbtn" data-a="zip">Intervalo em ZIP</button></div>
        <p class="vNote">Nas fotos, todas as ferramentas do MetricMod funcionam em cada quadro (área, detectar, contar, cobertura…), inclusive em lote.</p></div>`;
  }
  function sideClick(e) {
    const t = e.target.closest('[data-tool]'); if (t) { V.tool = t.dataset.tool; if (V.tool === 'track' && V.act < 0) newTrack(); renderSide(); draw(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'newTrack') newTrack();
    else if (a === 'delPt') { const tr = V.tracks[V.act]; if (tr) { tr.pts.delete(V.k); renderRes(); draw(); renderSide(); } }
    else if (a === 'roi') { V.tool = 'roi'; renderSide(); toast('Arraste sobre a imagem para desenhar a região.'); }
    else if (a === 'series') runSeries();
    else if (a === 'scaleOk') { const L = +$('vKnown').value, u = $('vUnit').value, l = V.scaleLine; if (!(L > 0) || !l) { toast('Informe a medida da linha.'); return; } V.scale = { ppu: Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) / L, unit: u }; V.tool = 'move'; renderSide(); renderRes(); draw(); toast(`Escala: 1 ${u} = ${nf(V.scale.ppu, 3)} px.`); }
    else if (a === 'noScale') { V.scale = null; V.scaleLine = null; renderSide(); renderRes(); }
    else if (a === 'sendOne') sendFrames(false); else if (a === 'sendAll') sendFrames(true);
    else if (a === 'png') pngBlob(cur).then((bl) => dl(bl, `${frameName(V.k)}.png`));
    else if (a === 'zip') exportZip();
  }
  function sideChange(e) {
    const id = e.target.id;
    if (id === 'vDt') { const v = +String(e.target.value).replace(',', '.'); V.dt = v > 0 ? v : null; renderSide(); renderRes(); pos(); }
    else if (id === 'vAuto') V.auto = e.target.checked; else if (id === 'vStep') V.step = Math.max(1, +e.target.value || 1);
    else if (id === 'vAct') { V.act = +e.target.value; V.tool = 'track'; renderSide(); draw(); }
    else if (id === 'vShape') { V.roiShape = e.target.value; if (V.roi) { V.roi.shape = V.roiShape; V.series = null; draw(); renderRes(); } }
  }

  /* ---------- resultados ---------- */
  function renderRes() {
    const r = $('vRes'); if (!r) return;
    const tabs = `<div class="vTabs"><button class="${V.tab === 'track' ? 'on' : ''}" data-tab="track">Trajetórias</button><button class="${V.tab === 'int' ? 'on' : ''}" data-tab="int">Intensidade</button></div>`;
    const u = sUnit(), tu = tUnit(), vu = `${u}/${tu === 's' ? 's' : 'quadro'}`;
    let body = '';
    if (V.tab === 'track') {
      if (!V.tracks.some((t) => t.pts.size)) body = '<p class="vNote">Escolha Rastrear e clique no objeto em cada quadro.</p>';
      else {
        body = `<div class="vScroll"><table class="vTbl"><thead><tr><th>Trajetória</th><th>Pontos</th><th>Distância (${u})</th><th>Deslocamento (${u})</th><th>Duração (${tu})</th><th>Vel. média (${vu})</th><th>Vel. máx. (${vu})</th></tr></thead><tbody>` +
          V.tracks.filter((t) => t.pts.size).map((t) => { const s = trackStats(t); return `<tr><td style="color:${t.color}">${t.name}</td><td>${t.pts.size}</td><td>${nf(s.total, 3)}</td><td>${nf(s.net, 3)}</td><td>${nf(s.duration, 3)}</td><td>${nf(s.vMean, 3)}</td><td>${nf(s.vMax, 3)}</td></tr>`; }).join('') + '</tbody></table></div>' +
          `<canvas id="vChart" class="vChart"></canvas><div class="vRow"><button class="gbtn" data-a="csvTrack">Planilha (CSV)</button><button class="gbtn" data-a="pngChart">Gráfico (PNG)</button></div>`;
      }
    } else {
      if (!V.series) body = '<p class="vNote">Desenhe uma região e clique em Medir.</p>';
      else body = `<p>Região: ${V.series.shape === 'oval' ? 'elipse' : 'retângulo'}, ${V.series.area} pixels · ${V.series.rows.length} quadros</p><canvas id="vChart" class="vChart"></canvas>
        <div class="vRow"><button class="gbtn" data-a="csvInt">Planilha (CSV)</button><button class="gbtn" data-a="pngChart">Gráfico (PNG)</button></div>
        <div class="vScroll"><table class="vTbl"><thead><tr><th>Quadro</th><th>Tempo (${tu})</th><th>Média</th><th>Desvio</th><th>Mín.</th><th>Máx.</th></tr></thead><tbody>${V.series.rows.slice(0, 500).map((q) => `<tr><td>${q.k + 1}</td><td>${nf(q.t, 3)}</td><td>${nf(q.mean, 3)}</td><td>${nf(q.sd, 3)}</td><td>${q.min}</td><td>${q.max}</td></tr>`).join('')}</tbody></table></div>`;
    }
    r.innerHTML = tabs + body; drawChart();
  }
  function resClick(e) {
    const t = e.target.closest('[data-tab]'); if (t) { V.tab = t.dataset.tab; renderRes(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, u = sUnit(), tu = tUnit(), head = `MetricMod ${window.MM_VERSION || ''};${V.src ? esc(V.src.name) : ''};${new Date().toLocaleString('pt-BR')}`;
    const csv = (lines) => dl(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' }), `${base()}_${a === 'csvTrack' ? 'trajetorias' : 'intensidade'}.csv`);
    if (a === 'csvTrack') {
      const L = [head, `Trajetória;Quadro;Tempo (${tu});X (${u});Y (${u});Distância do ponto anterior (${u});Velocidade (${u}/${tu})`];
      for (const t of V.tracks) { const s = trackStats(t); s.rows.forEach((q) => L.push([t.name, q.k + 1, num(q.t), num(q.x / ppu()), num(q.y / ppu()), num(q.d), num(q.v)].join(';'))); }
      L.push('', `Trajetória;Pontos;Distância total (${u});Deslocamento (${u});Duração (${tu});Velocidade média (${u}/${tu});Velocidade média em linha reta (${u}/${tu});Velocidade máxima (${u}/${tu});Retilinidade`);
      for (const t of V.tracks) { if (!t.pts.size) continue; const s = trackStats(t); L.push([t.name, t.pts.size, num(s.total), num(s.net), num(s.duration), num(s.vMean), num(s.vNet), num(s.vMax), num(s.straightness)].join(';')); }
      csv(L);
    } else if (a === 'csvInt' && V.series) {
      const L = [head, `Região: ${V.series.shape === 'oval' ? 'elipse' : 'retângulo'} de ${V.series.area} pixels`, `Quadro;Tempo (${tu});Média;Desvio;Mínimo;Máximo;Pixels`];
      V.series.rows.forEach((q) => L.push([q.k + 1, num(q.t), num(q.mean), num(q.sd), q.min, q.max, q.n].join(';'))); csv(L);
    } else if (a === 'pngChart') { const c = $('vChart'); if (c) pngBlob(c).then((bl) => dl(bl, `${base()}_grafico.png`)); }
  }
  function drawChart() {
    const c = $('vChart'); if (!c) return;
    let series = [], ylab = '', xlab = tUnit() === 's' ? 'tempo (s)' : 'quadro';
    if (V.tab === 'int' && V.series) { series = [{ color: '#f5b700', pts: V.series.rows.map((q) => [q.t, q.mean]) }]; ylab = 'intensidade média'; }
    else if (V.tab === 'track') { series = V.tracks.filter((t) => t.pts.size > 1).map((t) => ({ color: t.color, pts: trackStats(t).rows.slice(1).map((q) => [q.t, q.v]).filter((q) => q[1] != null) })); ylab = `velocidade (${sUnit()}/${tUnit() === 's' ? 's' : 'quadro'})`; }
    const d = devicePixelRatio || 1, W = c.clientWidth || 300, H = 170; c.width = W * d; c.height = H * d; const x = c.getContext('2d'); x.scale(d, d);
    x.fillStyle = '#0b0f10'; x.fillRect(0, 0, W, H);
    const all = series.flatMap((s) => s.pts); if (!all.length) return;
    let x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0])), y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
    if (x1 === x0) x1 = x0 + 1; { const m = Math.max(Math.abs(y0), Math.abs(y1)) * 0.01 || 1; if (y1 - y0 < m) { const c = (y0 + y1) / 2; y0 = c - m / 2; y1 = c + m / 2; } } const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad;
    const L = 46, R = 10, T = 10, B = 28, X = (v) => L + (v - x0) / (x1 - x0) * (W - L - R), Y = (v) => H - B - (v - y0) / (y1 - y0) * (H - T - B);
    x.strokeStyle = '#3a454b'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, T); x.lineTo(L, H - B); x.lineTo(W - R, H - B); x.stroke();
    x.fillStyle = '#93a19d'; x.font = '10px sans-serif'; x.textAlign = 'right';
    const dec = (r) => Math.max(0, Math.min(6, Math.ceil(-Math.log10(r / 4)) + 1));
    for (let i = 0; i <= 4; i++) { const v = y0 + (y1 - y0) * i / 4; x.fillText(nf(v, dec(y1 - y0)), L - 4, Y(v) + 3); }
    x.textAlign = 'center'; for (let i = 0; i <= 4; i++) { const v = x0 + (x1 - x0) * i / 4; x.fillText(nf(v, dec(x1 - x0)), X(v), H - B + 12); }
    x.fillText(xlab, (L + W - R) / 2, H - 3); x.save(); x.translate(10, (T + H - B) / 2); x.rotate(-Math.PI / 2); x.fillText(ylab, 0, 0); x.restore();
    for (const s of series) { x.strokeStyle = s.color; x.lineWidth = 1.6; x.beginPath(); s.pts.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])))); x.stroke(); }
  }

  window.MM_VIDEO = { open, close, openFiles, state: V, _test: { runSeries, renderSide, renderRes } };
})();
