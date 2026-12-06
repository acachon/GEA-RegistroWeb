/* Almacenamiento multimedia (IndexedDB) y puente con plugins nativos de Capacitor */
(function (root) {
  const G = (root.GEA = root.GEA || {});

  // Adjuntos en IndexedDB con respaldo en memoria si no está disponible
  const mediaMem = new Map();
  G.mediaMem = mediaMem;
  G.media = {
    db: null,
    abrir() {
      if (this.db) return this.db;
      this.db = new Promise((ok, ko) => {
        try {
          const rq = indexedDB.open('gea_media', 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore('adjuntos');
          rq.onsuccess = () => ok(rq.result);
          rq.onerror = () => ko(rq.error);
        } catch (e) { ko(e); }
      });
      return this.db;
    },
    async op(modo, fn) {
      const db = await this.abrir();
      return new Promise((ok, ko) => {
        const tx = db.transaction('adjuntos', modo);
        const rq = fn(tx.objectStore('adjuntos'));
        tx.oncomplete = () => ok(rq && rq.result);
        tx.onerror = () => ko(tx.error);
      });
    },
    async guardar(id, blob) { try { await this.op('readwrite', s => s.put(blob, id)); } catch (e) { mediaMem.set(id, blob); } },
    async leer(id) { if (mediaMem.has(id)) return mediaMem.get(id); try { return await this.op('readonly', s => s.get(id)); } catch (e) { return null; } },
    async borrar(id) { mediaMem.delete(id); try { await this.op('readwrite', s => s.delete(id)); } catch (e) {} }
  };

  // Plugins nativos de la App (sin @capacitor/core empaquetado: usa PluginHeaders inyectado por Android)
  G.nativo = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  function plugin(nombre) {
    if (!G.nativo) return null;
    const cap = window.Capacitor;
    try { if (typeof cap.registerPlugin === 'function') return cap.registerPlugin(nombre); } catch (e) {}
    if (cap.Plugins && cap.Plugins[nombre]) return cap.Plugins[nombre];
    const cab = (cap.PluginHeaders || []).find(h => h.name === nombre);
    if (!cab) return null;
    const o = {};
    cab.methods.forEach(m => {
      o[m.name] = m.rtype === 'promise'
        ? (opc = {}) => cap.nativePromise(nombre, m.name, opc)
        : (opc = {}, cb) => Promise.resolve(cap.nativeCallback(nombre, m.name, opc, cb));
    });
    return o;
  }
  const sinFallo = n => { try { return plugin(n); } catch (e) { return null; } };
  G.BG = sinFallo('BackgroundGeolocation');
  G.NOTIF = sinFallo('LocalNotifications');
  G.FS = sinFallo('Filesystem');
  G.SHARE = sinFallo('Share');
  G.segNativo = G.nativo && !!G.BG;

  // Compartir archivos: Web Share en navegador, o CACHE + plugin Share en Android (limpiando temporales previos)
  G.compartirArchivos = async (files, titulo, texto) => {
    if (G.nativo && G.SHARE && G.FS) {
      try {
        try { await G.FS.rmdir({ path: 'compartir', directory: 'CACHE', recursive: true }); } catch (e) {}
        const uris = [], vistos = new Set();
        for (const f of files) {
          let nom = f.name || 'archivo';
          if (vistos.has(nom)) nom = `${vistos.size}_${nom}`;
          vistos.add(nom);
          uris.push((await G.FS.writeFile({ path: `compartir/${nom}`, data: await G.aBase64(f), directory: 'CACHE', recursive: true })).uri);
        }
        await G.SHARE.share({ title: titulo, text: texto || undefined, files: uris.length ? uris : undefined, dialogTitle: titulo });
        return 'ok';
      } catch (e) {
        return /cancel/i.test(String(e && e.message)) ? 'cancelado' : 'No se pudo compartir: ' + (e && e.message || e);
      }
    }
    const datos = { title: titulo, files };
    if (texto) datos.text = texto;
    if (navigator.canShare && navigator.canShare(datos)) {
      try { await navigator.share(datos); return 'ok'; }
      catch (e) { return e.name === 'AbortError' ? 'cancelado' : 'No se pudieron compartir los archivos.'; }
    }
    return 'Este navegador no permite compartir archivos. Usa WhatsApp o Email.';
  };
})(window);
