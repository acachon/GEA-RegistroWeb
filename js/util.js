/* Utilidades, constantes, geometría y helpers de red para GEA - Registro */
(function (root) {
  const G = (root.GEA = root.GEA || {});

  G.VERSION = 'v1.1';
  G.VERSION_OTRA = { href: 'v0/', texto: 'Abrir la versión 0 (congelada)' };

  G.$ = id => document.getElementById(id);
  G.el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  G.boton = (cls, txt) => {
    const b = G.el('button', cls, txt);
    b.type = 'button';
    return b;
  };
  G.ico = (n, t = 20, cls = '') =>
    `<svg${cls ? ` class="${cls}"` : ''} width="${t}" height="${t}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  G.plural = (n, s, p = s + 's') => (n === 1 ? s : p);

  G.nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  G.pad = n => String(n).padStart(2, '0');

  // Hash compacto y determinista (64 bits, doble FNV-1a) para firmas de sincronización
  G.hashTexto = s => {
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193);
      h2 = Math.imul(h2 ^ c, 0x85ebca6b);
    }
    return 'h:' + (h1 >>> 0).toString(36) + '-' + (h2 >>> 0).toString(36);
  };

  /* ---------- Fechas y formatos ---------- */
  G.DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  G.DIAS_S = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  G.MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  G.MESES_C = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  G.fechaHora = d => {
    const off = -d.getTimezoneOffset(), s = off >= 0 ? '+' : '-', a = Math.abs(off);
    return `${d.getFullYear()}-${G.pad(d.getMonth() + 1)}-${G.pad(d.getDate())} ${G.pad(d.getHours())}:${G.pad(d.getMinutes())}:${G.pad(d.getSeconds())} (UTC${s}${G.pad(Math.floor(a / 60))}:${G.pad(a % 60)})`;
  };
  G.diaKey = d => `${d.getFullYear()}-${G.pad(d.getMonth() + 1)}-${G.pad(d.getDate())}`;
  G.hoyKey = () => G.diaKey(new Date());
  G.diaDe = r => G.diaKey(new Date(r.iso));
  G.fechaCorta = d => `${G.pad(d.getDate())}/${G.pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)}`;
  G.hhmm = d => `${G.pad(d.getHours())}:${G.pad(d.getMinutes())}`;
  G.porHora = (a, b) => new Date(a.iso) - new Date(b.iso);
  G.urlMapa = x => `https://maps.google.com/?q=${x.lat.toFixed(6)},${x.lon.toFixed(6)}`;
  G.conPosicion = x => Number.isFinite(x.lat) && Number.isFinite(x.lon);
  G.fechaRegistro = r => {
    const d = new Date(r.iso);
    return `${G.pad(d.getDate())}/${G.pad(d.getMonth() + 1)} - ${G.hhmm(d)}`;
  };
  G.coma = (n, d = 1) => n.toFixed(d).replace('.', ',');
  G.durHHMM = ms => {
    const min = Math.max(0, Math.floor(ms / 60000));
    return `${G.pad(Math.floor(min / 60))}h:${G.pad(min % 60)}m`;
  };
  G.cronometro = desde => {
    const s = Math.max(0, Math.floor((Date.now() - new Date(desde)) / 1000));
    return `${G.pad(Math.floor(s / 3600))}:${G.pad(Math.floor(s / 60) % 60)}:${G.pad(s % 60)}`;
  };
  G.rango = (lista, mismoDia) => {
    const fh = x => `${G.fechaCorta(new Date(x.iso))} ${G.hhmm(new Date(x.iso))}`;
    const a = lista[0], b = lista[lista.length - 1];
    return lista.length === 1 ? fh(a) : `${fh(a)} – ${mismoDia ? G.hhmm(new Date(b.iso)) : fh(b)}`;
  };
  G.sinRepetir = l => [...new Set(l.filter(Boolean))].join(', ');
  G.limpio = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  G.tamano = b => (b >= 1048576 ? G.coma(b / 1048576) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  G.mmss = s => `${Math.floor(s / 60)}:${G.pad(Math.floor(s % 60))}`;

  /* ---------- Constantes de dominio ---------- */
  G.FINCA = { lat: 37.852699, lon: -3.730443 };
  G.INICIO = 'Inicio Jornada';
  G.FIN = 'Fin Jornada';
  G.FINACT = 'Fin Actividad';
  G.PAUSAACT = 'Pausa Actividad';
  G.MARCAS = [G.INICIO, G.FIN, G.FINACT, G.PAUSAACT];
  G.ACT_FIJAS = [G.INICIO, G.FIN];
  G.MAX_DIAS = 31; // como máximo este número de días a la vez en el calendario (suelto o en periodo)
  G.PAUSAS_MIN = [15, 30, 60, 90];
  G.TIPOS_SERIE = ['Olivo', 'Vehículo/Herramienta', 'Acceso/Nave', 'Riego', 'Producto', 'Otros'];
  G.TAREAS_SERIE = ['Poda', 'Riego', 'Recolección', 'Suelos', 'Tractor', 'Reparación', 'Almuerzo', 'Otros'];
  G.TAREAS_ANT = ['Poda', 'Riego', 'Recolección', 'Otros'];
  G.TAREAS_ANT2 = ['Poda', 'Riego', 'Recolección', 'Preparación de suelos', 'Tractor', 'Reparación', 'Almuerzo', 'Otros'];
  G.NOMBRE_ADJ = { foto: 'Foto', video: 'Vídeo', audio: 'Audio' };
  G.VER_ADJ = { foto: 'Ver foto', video: 'Ver vídeo', audio: 'Escuchar audio' };
  G.ZONAS_PRUEBA = {
    [G.INICIO]: [0, 0], Poda: [0.0013, -0.0014], Riego: [-0.0012, 0.0017],
    Recolección: [-0.0016, -0.0012], Otros: [0.0015, -0.0011], [G.FIN]: [0.0002, 0.0003]
  };

  /* ---------- Validación y archivos ---------- */
  G.telefonoLimpio = v => {
    let t = (v || '').replace(/[^\d+]/g, '');
    if (t.startsWith('+')) t = t.slice(1);
    else if (t.startsWith('00')) t = t.slice(2);
    else if (t.length === 9) t = '34' + t;
    return t;
  };
  G.emailsValidos = v => v.split(',').map(x => x.trim()).filter(Boolean).every(x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  G.tipoDeMime = m => (m.startsWith('image/') ? 'foto' : m.startsWith('video/') ? 'video' : m.startsWith('audio/') ? 'audio' : null);
  G.extDe = (mime, nombre) => {
    const m = (nombre || '').match(/\.([a-z0-9]{2,5})$/i);
    if (m) return m[1].toLowerCase();
    return ({
      'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
      'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
      'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/aac': 'aac'
    })[(mime || '').split(';')[0]] || 'bin';
  };
  G.aBase64 = blob => new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });
  // Reduce fotos a máximo 1600 px y JPEG 80 % para ahorrar espacio y datos
  G.reducirFoto = async file => {
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
      return b && b.size < file.size ? b : file;
    } catch (e) { return file; }
  };

  /* ---------- Geometría de recorridos ---------- */
  G.metrosEntre = (a, b) => {
    const R = 6371000, rad = Math.PI / 180, dLa = (b.lat - a.lat) * rad, dLo = (b.lon - a.lon) * rad;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  G.envolvente = pts => {
    const u = [...new Map(pts.map(q => [q.join(), q])).values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    if (u.length < 3) return u;
    const cruz = (o, a, b) => (a[1] - o[1]) * (b[0] - o[0]) - (a[0] - o[0]) * (b[1] - o[1]);
    const medio = orden => {
      const h = [];
      orden.forEach(q => { while (h.length > 1 && cruz(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); });
      h.pop();
      return h;
    };
    return medio(u).concat(medio(u.slice().reverse()));
  };
  G.areaM2 = trazo => {
    const h = G.envolvente(trazo.map(x => [x.lat, x.lon]));
    if (h.length < 3) return 0;
    const kx = 111320 * Math.cos(h[0][0] * Math.PI / 180), ky = 110574;
    let a = 0;
    h.forEach((q, i) => { const w = h[(i + 1) % h.length]; a += (q[1] * kx) * (w[0] * ky) - (w[1] * kx) * (q[0] * ky); });
    return Math.abs(a) / 2;
  };

  /* ---------- Generadores multimedia para datos de prueba ---------- */
  G.wav = (seg = 3, hz = 440) => {
    const sr = 8000, n = sr * seg, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / 800, (n - i) / 800);
      v.setInt16(44 + i * 2, Math.sin(2 * Math.PI * hz * i / sr) * env * 6000 * (1 + 0.3 * Math.sin(i / 900)), true);
    }
    return new Blob([b], { type: 'audio/wav' });
  };
  G.foto = titulo => new Promise(ok => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 480;
    const g = c.getContext('2d');
    const cielo = g.createLinearGradient(0, 0, 0, 260); cielo.addColorStop(0, '#8ec5e8'); cielo.addColorStop(1, '#dfeef5');
    g.fillStyle = cielo; g.fillRect(0, 0, 640, 260); g.fillStyle = '#b59a6a'; g.fillRect(0, 260, 640, 220);
    g.fillStyle = '#5f7d3a'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(60 + i * 90, 250, 38, 0, 7); g.fill(); }
    g.save(); g.translate(320, 360); g.rotate(-0.18); g.fillStyle = '#6b4a2b'; g.fillRect(-230, -22, 460, 44); g.restore();
    g.fillStyle = '#4d6b2c'; g.beginPath(); g.arc(530, 330, 70, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 430, 640, 50); g.fillStyle = '#fff'; g.font = 'bold 24px sans-serif'; g.fillText(titulo, 18, 463);
    c.toBlob(b => ok(b), 'image/jpeg', 0.82);
  });
  G.videoEj = () => new Promise(ok => {
    try {
      const c = document.createElement('canvas'); c.width = 320; c.height = 240;
      const g = c.getContext('2d');
      if (!c.captureStream || !window.MediaRecorder) return ok(null);
      const st = c.captureStream(12);
      const tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(st, tipo ? { mimeType: tipo } : undefined), trozos = [];
      rec.ondataavailable = e => { if (e.data && e.data.size) trozos.push(e.data); };
      rec.onstop = () => { st.getTracks().forEach(t => t.stop()); const mime = (rec.mimeType || tipo || 'video/webm').split(';')[0]; ok(trozos.length ? new Blob(trozos, { type: mime }) : null); };
      let f = 0;
      const dibuja = () => {
        const cielo = g.createLinearGradient(0, 0, 0, 140); cielo.addColorStop(0, '#8ec5e8'); cielo.addColorStop(1, '#dfeef5');
        g.fillStyle = cielo; g.fillRect(0, 0, 320, 140); g.fillStyle = '#b59a6a'; g.fillRect(0, 140, 320, 100);
        g.fillStyle = '#5f7d3a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(30 + i * 66, 135, 22, 0, 7); g.fill(); }
        g.fillStyle = '#e8a317'; g.beginPath(); g.arc(40 + f * 9, 40, 16, 0, 7); g.fill();
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 200, 320, 40); g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.fillText('Vídeo de prueba', 12, 226);
        f++;
      };
      dibuja(); const iv = setInterval(dibuja, 100); rec.start();
      setTimeout(() => { clearInterval(iv); if (rec.state !== 'inactive') rec.stop(); }, 2000);
    } catch (e) { ok(null); }
  });

  /* ---------- Red con timeout (AbortController) ---------- */
  G.fetchJson = async (url, datos, timeoutMs = 45000) => {
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ac ? setTimeout(() => ac.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, { method: 'POST', body: JSON.stringify(datos), signal: ac ? ac.signal : undefined });
      if (!res.ok) throw new Error(`el servicio respondió ${res.status}`);
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || 'error del servicio');
      return j;
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error('tiempo de espera agotado (sin respuesta del servicio)');
      throw e;
    } finally {
      if (t) clearTimeout(t);
    }
  };
})(window);
