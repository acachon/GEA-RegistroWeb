/* Mapas Leaflet, marcadores y controles de pantalla completa */
(function (root) {
  const G = (root.GEA = root.GEA || {});

  G.ICONOS = {
    [G.INICIO]: { color: '#d62828', cuad: true },
    [G.FIN]: { color: '#111111', cuad: true },
    [G.FINACT]: { color: '#6b7280', cuad: true },
    [G.PAUSAACT]: { color: '#b86e00', cuad: true },
    Poda: { color: '#2a9d3f' },
    Riego: { color: '#1f6fd1' },
    Recolección: { color: '#8a4fd0' },
    Otros: { color: '#e08a00' }
  };
  G.ICONO_OTRO = { color: '#6b7280' };
  G.iconoDe = r => G.ICONOS[r.actividad] || G.ICONO_OTRO;

  G.crearPin = (ic, texto) => {
    const p = G.el('div', 'pin' + (ic.cuad ? ' cuad' : ''), texto);
    p.style.background = ic.color;
    return p;
  };
  G.SVG_TRI = '<svg viewBox="0 0 30 28" aria-hidden="true"><path d="M15 2 L28.5 26 H1.5 Z" fill="#f2b600" stroke="#1f2617" stroke-width="2" stroke-linejoin="round"/></svg>';
  G.PALETA_INC = ['#f2b600', '#d62828', '#1d6fd6', '#2e9e4f', '#8a4fd0', '#e8590c', '#0ea5a4', '#c2185b', '#6d4c41', '#7a8b00'];
  G.textoSobre = hex => {
    const n = parseInt(hex.slice(1), 16), l = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    return l > 150 ? '#111' : '#fff';
  };
  G.crearPinInc = (texto, color) => {
    const p = G.el('div', 'pin inc');
    p.innerHTML = G.SVG_TRI.replace('#f2b600', color);
    const s = G.el('span', null, texto);
    s.style.color = G.textoSobre(color);
    p.appendChild(s);
    return p;
  };
  G.divIcon = (pin, w, h, ax, ay) => L.divIcon({ className: '', html: pin.outerHTML, iconSize: [w, h], iconAnchor: [ax, ay] });
  G.globo = (tituloTxt, lineas) => {
    const pop = G.el('div', 'popreg');
    pop.appendChild(G.el('b', null, tituloTxt));
    lineas.filter(Boolean).forEach(t => pop.append(t, G.el('br')));
    return pop;
  };
  G.enlaceMaps = x => {
    const a = G.el('a', 'popmaps', 'Abrir en Google Maps');
    a.href = G.urlMapa(x);
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  };

  // Fondos a elegir; cada mapa recuerda el último usado en este móvil
  G.ponerFondos = (mapa, claveFondo, fondoInicial, store) => {
    const fondos = {
      Mapa: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }),
      'Aérea': L.tileLayer.wms('https://www.ign.es/wms-inspire/pnoa-ma', {
        layers: 'OI.OrthoimageCoverage', format: 'image/jpeg', version: '1.3.0', maxZoom: 21, maxNativeZoom: 20,
        attribution: 'PNOA &copy; <a href="https://www.scne.es/" target="_blank" rel="noopener">IGN</a> (CC BY 4.0)'
      }),
      'Satélite': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19, maxNativeZoom: 18, attribution: 'Imágenes &copy; Esri, Maxar, Earthstar Geographics'
      })
    };
    (fondos[store.get(claveFondo, fondoInicial)] || fondos[fondoInicial]).addTo(mapa);
    L.control.layers(fondos, null, { collapsed: true }).addTo(mapa);
    mapa.on('baselayerchange', e => store.set(claveFondo, e.name));
  };

  // Mapa con fondo Aérea, botones «Ir a mi ubicación», «Ver todo», pantalla completa y Recorrido / Área
  G.crearMapa = (sfx, nombres, conVista, { store, keyCapa, ayudaUbicacion }) => {
    const textoNada = `No hay ${nombres} marcadas con ubicación.`;
    const idMapa = 'mapa' + sfx, nota = G.$('mapaNota' + sfx);
    let mapa = null, capas = null, ctlVista = null, encuadre = [];
    const ver = { recorrido: true, area: true };

    function aplicarModo() {
      if (ver.recorrido) capas.lin.addTo(mapa); else mapa.removeLayer(capas.lin);
      if (ver.area) capas.pol.addTo(mapa); else mapa.removeLayer(capas.pol);
      ctlVista.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', ver[b.dataset.m]));
    }
    function irAMiUbicacion() {
      if (!('geolocation' in navigator)) { nota.textContent = 'Este navegador no puede dar tu ubicación.'; return; }
      nota.textContent = 'Buscando tu ubicación…';
      navigator.geolocation.getCurrentPosition(p => {
        const pos = [p.coords.latitude, p.coords.longitude];
        capas.yo.clearLayers();
        if (p.coords.accuracy <= 100) L.circle(pos, { radius: p.coords.accuracy, color: '#1a73e8', weight: 1, fillOpacity: 0.12 }).addTo(capas.yo);
        L.circleMarker(pos, { radius: 8, color: '#fff', weight: 2, fillColor: '#1a73e8', fillOpacity: 1 })
          .bindTooltip(`Estás aquí (±${Math.round(p.coords.accuracy)} m)`).addTo(capas.yo);
        mapa.setView(pos, Math.max(mapa.getZoom(), 17));
        nota.textContent = '';
      }, e => {
        nota.textContent = 'No se ha podido obtener tu ubicación.';
        ayudaUbicacion(e.code);
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    }
    const encuadrar = () => mapa.fitBounds(L.latLngBounds(encuadre).pad(0.3), { maxZoom: 18 });
    const verTodo = () => { if (!encuadre.length) { nota.textContent = textoNada; return; } encuadrar(); };
    function control(pos, clase, crear) {
      const C = L.Control.extend({
        options: { position: pos },
        onAdd() { const c = L.DomUtil.create('div', clase); crear(c); L.DomEvent.disableClickPropagation(c); return c; }
      });
      new C().addTo(mapa);
    }
    let completo = false, btnCompleto = null;
    function pantallaCompleta(v) {
      if (completo === v) return;
      completo = v; G.$(idMapa).classList.toggle('completa', v); document.body.style.overflow = v ? 'hidden' : '';
      etiquetaCompleto();
      if (mapa) setTimeout(() => mapa.invalidateSize(), 50);
    }
    function etiquetaCompleto() {
      if (!btnCompleto) return;
      btnCompleto.textContent = completo ? '✕' : '⤢';
      btnCompleto.title = completo ? 'Salir de pantalla completa' : 'Mapa a pantalla completa';
      btnCompleto.setAttribute('aria-label', btnCompleto.title);
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && completo) pantallaCompleta(false); });
    function iniciar() {
      mapa = L.map(idMapa, { zoomControl: false, preferCanvas: true });
      control('topright', 'leaflet-bar completo', c => {
        const a = L.DomUtil.create('a', '', c); a.href = '#'; a.setAttribute('role', 'button'); btnCompleto = a;
        L.DomEvent.on(a, 'click', e => { L.DomEvent.preventDefault(e); pantallaCompleta(!completo); });
      });
      etiquetaCompleto();
      G.ponerFondos(mapa, `${keyCapa}_${idMapa}`, 'Aérea', store);
      capas = {};
      if (conVista) { capas.pol = L.layerGroup().addTo(mapa); capas.lin = L.layerGroup().addTo(mapa); }
      capas.marc = L.layerGroup().addTo(mapa); capas.yo = L.layerGroup().addTo(mapa);
      if (conVista) {
        control('bottomleft', 'vistamapa', c => {
          ctlVista = c;
          [['recorrido', 'Recorrido'], ['area', 'Área']].forEach(([m, t]) => {
            const bt = L.DomUtil.create('button', '', c); bt.type = 'button'; bt.dataset.m = m; bt.textContent = t;
            L.DomEvent.on(bt, 'click', e => { L.DomEvent.stop(e); ver[m] = !ver[m]; aplicarModo(); });
          });
        });
        aplicarModo();
      }
      control('topleft', 'leaflet-bar ubic', c => [['yo', 'Ir a mi ubicación actual', irAMiUbicacion], ['todo', `Ver todas las ${nombres} seleccionadas`, verTodo]].forEach(([i, t, accion]) => {
        const a = L.DomUtil.create('a', '', c); a.href = '#'; a.setAttribute('role', 'button'); a.title = t; a.setAttribute('aria-label', t); a.innerHTML = G.ico(i, 18);
        L.DomEvent.on(a, 'click', e => { L.DomEvent.preventDefault(e); accion(); });
      }));
    }
    return {
      completo: () => completo,
      salir: () => pantallaCompleta(false),
      dibujar(fn, reencuadrar = true) {
        if (typeof L === 'undefined') { nota.textContent = 'No se ha podido cargar el mapa. Comprueba la conexión a internet.'; G.$(idMapa).hidden = true; return; }
        if (!mapa) iniciar();
        Object.entries(capas).forEach(([k, c]) => { if (k !== 'yo') c.clearLayers(); });
        const r = fn(capas); nota.textContent = r.nota; encuadre = r.encuadre;
        setTimeout(() => {
          mapa.invalidateSize();
          if (!reencuadrar) return;
          if (r.centro) { mapa.setView(r.centro, 18); if (r.marcador) r.marcador.openPopup(); return; }
          if (encuadre.length) encuadrar(); else mapa.setView([G.FINCA.lat, G.FINCA.lon], 16);
        }, 0);
      }
    };
  };
})(window);
