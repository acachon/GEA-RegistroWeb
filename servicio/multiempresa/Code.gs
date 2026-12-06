/**
 * GEA - Servicio multiempresa (proyecto de Apps Script independiente).
 *
 * VERSIÓN: 06/12/2026 — Bloque 1 del rediseño: varias empresas aisladas, cada una con su Hoja y su carpeta de adjuntos.
 *          Todavía sin usuarios: cada empresa usa sus claves antiguas (escritura y lectura), guardadas en su fila de Empresas.
 *
 * Un solo código para todas las empresas. Cada petición indica su empresa (`tenant`) y el servicio abre SOLO la Hoja de esa
 * empresa. Las empresas se dan de alta en la Hoja «GEA - Panel de Control», pestaña «Empresas», que es privada del proveedor.
 *
 * El `tenant` puede llegar de dos formas (vale cualquiera):
 *  - en el cuerpo de la petición: { tenant: 'elcaimbo-pruebas', clave: …, … }
 *  - en la dirección del servicio: https://script.google.com/macros/s/…/exec?tenant=elcaimbo-pruebas
 *    Así la web, la App y el Panel actuales funcionan sin cambiar nada: basta con poner esa dirección en su Configuración.
 *
 * Peticiones (las mismas de hoy, ahora por empresa):
 *  - GET  …/exec                       → comprueba que el servicio responde
 *  - GET  …/exec?tenant=X              → nombre de la empresa (o error si no existe o no está disponible)
 *  - POST { clave, actividades, incidencias, puntos }         → escribir (clave de escritura de la empresa)
 *  - POST { tipo:'adjunto', clave, nombre, mime, datos }       → adjunto a la carpeta de la empresa (clave de escritura)
 *  - POST { tipo:'leer', clave, rangos, empleados }            → leer (clave de lectura de la empresa)
 *  - POST { tipo:'estado', clave, id, estado, entrada, usuario } → seguimiento de una incidencia (clave de lectura)
 *
 * NADA SECRETO EN ESTE ARCHIVO (el repositorio es público):
 *  - El ID de la Hoja «GEA - Panel de Control» va en Configuración del proyecto → Propiedades del script → PANEL_CONTROL_ID.
 *  - Los IDs de Hoja y carpeta de cada empresa, y sus claves temporales, van en su fila de la pestaña Empresas.
 *
 * Instalación: ver servicio/multiempresa/LEEME.md.
 */

const PROP_PANEL_CONTROL = 'PANEL_CONTROL_ID';                       // Propiedad del script con el ID del Panel de Control
const PESTANA_EMPRESAS = 'Empresas';
const ESTADOS_EN_SERVICIO = ['prueba', 'activo'];                    // «suspendido» y «baja» no tienen servicio
const SEG_CACHE_EMPRESA = 60;                                        // la fila de una empresa se recuerda 1 minuto
// Columnas de la pestaña Empresas (se buscan por su nombre en la fila 1: se pueden reordenar o añadir otras)
const COL = {
  id: 'TenantId', nombre: 'Nombre', hoja: 'HojaId', carpeta: 'CarpetaIncidencias', estado: 'Estado',
  // Solo durante el Bloque 1 (desaparecen en el Bloque 2, cuando cada persona tenga su propio token):
  claveEscritura: 'Clave escritura (temporal)', claveLectura: 'Clave lectura (temporal)'
};
const HOJAS = {actividades: 'Actividades', incidencias: 'Incidencias', puntos: 'Puntos GPS'};
const MAX_DIAS_LECTURA = 3;                                          // máximo de días por consulta

// ---------- Entrada ----------
function doGet(e) {
  const tenant = parametro(e, 'tenant');
  if (!tenant) return salida({ok: true, servicio: 'GEA - Servicio multiempresa'});
  const r = empresa(tenant);
  return salida(r.ok ? {ok: true, servicio: 'GEA - Servicio multiempresa', empresa: r.empresa.nombre} : r);
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return salida({ok: false, error: 'Datos no válidos'}); }
  if (!d || typeof d !== 'object') return salida({ok: false, error: 'Datos no válidos'});
  // 1. La empresa: si no existe o no está en servicio, se responde sin abrir ninguna Hoja
  const r = empresa(d.tenant || parametro(e, 'tenant'));
  if (!r.ok) return salida(r);
  const E = r.empresa;
  // 2. Lectura y seguimiento (supervisor): clave de lectura de ESA empresa
  if (d.tipo === 'leer' || d.tipo === 'estado') {
    if (!claveValida(d.clave, E.claveLectura)) return salida({ok: false, error: 'Clave de lectura incorrecta'});
    if (d.tipo === 'estado') return salida(guardarEstado(abrirLibro(E), d));
    try { return salida(leer(abrirLibro(E), d)); }
    catch (err) { return salida({ok: false, error: 'No se pudo leer: ' + err.message}); }
  }
  // 3. Escritura y adjuntos: clave de escritura de ESA empresa
  if (!claveValida(d.clave, E.claveEscritura)) return salida({ok: false, error: 'Clave incorrecta'});
  if (d.tipo === 'adjunto') return salida(guardarAdjunto(E, d));
  // Una sincronización a la vez: si dos móviles envían juntos, el segundo espera
  // (el cerrojo es de todo el servicio, no por empresa: con pocas empresas basta)
  const cerrojo = LockService.getScriptLock();
  if (!cerrojo.tryLock(30000)) return salida({ok: false, error: 'Fichero ocupado, inténtalo de nuevo'});
  try {
    const libro = abrirLibro(E), res = {ok: true};
    Object.keys(HOJAS).forEach(k => { res[k] = volcar(libro.getSheetByName(HOJAS[k]), d[k] || []); });
    return salida(res);
  } catch (err) {
    return salida({ok: false, error: 'No se pudo guardar: ' + err.message});
  } finally {
    cerrojo.releaseLock();
  }
}

const parametro = (e, k) => (e && e.parameter && e.parameter[k]) || '';
// Una clave vacía en la fila de la empresa desactiva esa operación (igual que hoy con CLAVE_LECTURA vacía)
const claveValida = (enviada, buena) => !!buena && typeof enviada === 'string' && enviada === buena;

// ---------- Empresas (plano de control) ----------
// Devuelve {ok:true, empresa:{id, nombre, hoja, carpeta, estado, claveEscritura, claveLectura}} o {ok:false, error}.
function empresa(tenant) {
  const id = String(tenant || '').trim().toLowerCase();
  if (!id) return {ok: false, error: 'Falta la empresa (tenant)'};
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(id)) return {ok: false, error: 'Empresa desconocida'};
  const cache = CacheService.getScriptCache(), k = 'empresa:' + id;
  let E = null;
  const guardada = cache.get(k);
  if (guardada) E = JSON.parse(guardada);
  else {
    try { E = buscarEmpresa(id); }
    catch (err) { return {ok: false, error: 'Servicio sin configurar: ' + err.message}; }
    if (E) cache.put(k, JSON.stringify(E), SEG_CACHE_EMPRESA);
  }
  if (!E) return {ok: false, error: 'Empresa desconocida'};
  if (ESTADOS_EN_SERVICIO.indexOf(E.estado) < 0) return {ok: false, error: 'Empresa no disponible (' + (E.estado || 'sin estado') + ')'};
  if (!E.hoja) return {ok: false, error: 'Empresa sin Hoja de datos'};
  return {ok: true, empresa: E};
}

function panelControl() {
  const idPanel = PropertiesService.getScriptProperties().getProperty(PROP_PANEL_CONTROL);
  if (!idPanel) throw new Error('falta la propiedad del script ' + PROP_PANEL_CONTROL);
  const hoja = SpreadsheetApp.openById(idPanel).getSheetByName(PESTANA_EMPRESAS);
  if (!hoja) throw new Error('el Panel de Control no tiene la pestaña «' + PESTANA_EMPRESAS + '»');
  return hoja;
}

// Todas las filas de Empresas como objetos (también la usa comprobarConfiguracion)
function leerEmpresas() {
  const hoja = panelControl(), n = hoja.getLastRow(), ncol = hoja.getLastColumn();
  if (n < 2) return [];
  const v = hoja.getRange(1, 1, n, ncol).getValues(), cab = v[0].map(c => String(c).trim());
  const c = {};
  Object.keys(COL).forEach(x => { c[x] = cab.indexOf(COL[x]); });
  if (c.id < 0) throw new Error('la pestaña Empresas no tiene la columna «' + COL.id + '»');
  const val = (f, x) => c[x] < 0 ? '' : String(f[c[x]] === null || f[c[x]] === undefined ? '' : f[c[x]]).trim();
  return v.slice(1).filter(f => val(f, 'id')).map(f => ({
    id: val(f, 'id').toLowerCase(), nombre: val(f, 'nombre') || val(f, 'id'), hoja: val(f, 'hoja'), carpeta: val(f, 'carpeta'),
    estado: val(f, 'estado').toLowerCase(), claveEscritura: val(f, 'claveEscritura'), claveLectura: val(f, 'claveLectura')
  }));
}

function buscarEmpresa(id) {
  return leerEmpresas().filter(E => E.id === id)[0] || null;
}

function abrirLibro(E) {
  return SpreadsheetApp.openById(E.hoja);
}

// ---------- Escritura ----------
// Escribe las filas (objetos {cabecera: valor}) en la hoja: actualiza las que ya están por ID y añade las nuevas al final.
// Las columnas se buscan por su nombre en la fila 1, así que se pueden reordenar o añadir columnas propias.
function volcar(hoja, filas) {
  if (!filas.length) return {nuevas: 0, actualizadas: 0, ids: []};
  const ncol = hoja.getLastColumn(), cab = hoja.getRange(1, 1, 1, ncol).getValues()[0].map(String);
  const ultima = hoja.getLastRow(), filaDe = {};
  if (ultima > 1) hoja.getRange(2, 1, ultima - 1, 1).getValues().forEach((v, i) => { filaDe[String(v[0])] = i + 2; });
  const ahora = new Date(), nuevas = [];
  // Las columnas del Panel (estado de la incidencia) no las envía el móvil: al actualizar una fila se conserva lo que había
  // (solo en la pestaña Incidencias: en Actividades, «Estado» sí lo envía el móvil)
  const propias = hoja.getName() !== HOJAS.incidencias ? [] : cab.map((c, i) => COLUMNAS_PANEL.indexOf(c) >= 0 ? i : -1).filter(i => i >= 0), previo = {};
  if (propias.length && ultima > 1) propias.forEach(i => { previo[i] = hoja.getRange(2, i + 1, ultima - 1, 1).getValues(); });
  let actualizadas = 0;
  filas.forEach(f => {
    const fila = cab.map(c => c === 'Sincronizado' ? ahora : convertir(c, f[c]));
    if (filaDe[f.ID] === -1) return; // repetida en el mismo envío
    if (filaDe[f.ID]) { propias.forEach(i => { fila[i] = previo[i][filaDe[f.ID] - 2][0]; }); hoja.getRange(filaDe[f.ID], 1, 1, ncol).setValues([fila]); actualizadas++; }
    else { nuevas.push(fila); filaDe[f.ID] = -1; }
  });
  if (nuevas.length) {
    const desde = hoja.getLastRow() + 1, faltan = desde + nuevas.length - 1 - hoja.getMaxRows();
    if (faltan > 0) hoja.insertRowsAfter(hoja.getMaxRows(), faltan + 100);
    hoja.getRange(desde, 1, nuevas.length, ncol).setValues(nuevas);
    cab.forEach((c, i) => { if (FORMATOS[c]) hoja.getRange(desde, i + 1, nuevas.length, 1).setNumberFormat(FORMATOS[c]); });
  }
  return {nuevas: nuevas.length, actualizadas: actualizadas, ids: filas.map(f => f.ID)};
}

// Fechas y horas como números de fecha/hora de la hoja (días desde 30/12/1899), con su formato: se pueden filtrar,
// agrupar y sumar en tablas dinámicas y no dependen de la zona horaria del script
const FORMATOS = {'Fecha': 'dd/mm/yyyy', 'Hora': 'hh:mm', 'Duración': '[h]:mm', 'Sincronizado': 'dd/mm/yyyy hh:mm'};
function convertir(cabecera, v) {
  if (v === undefined || v === null) return '';
  if (cabecera === 'Fecha' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { const p = v.split('-').map(Number); return (Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(1899, 11, 30)) / 86400000; }
  if (cabecera === 'Hora' && /^\d{2}:\d{2}$/.test(v)) { const p = v.split(':').map(Number); return (p[0] * 60 + p[1]) / 1440; }
  if (cabecera === 'Duración' && typeof v === 'number') return v / 1440; // minutos → días (formato [h]:mm)
  // Un texto que empiece por = + - @ se guarda como texto, nunca como fórmula
  if (typeof v === 'string' && /^[=+\-@]/.test(v) && !/^-?\d/.test(v)) return "'" + v;
  return v;
}

// Guarda un adjunto en la carpeta de incidencias DE ESA EMPRESA con su nombre (fecha_hora_empleado_tipo_adjunto).
// Si ya existe, no lo duplica.
function guardarAdjunto(E, d) {
  if (!E.carpeta) return {ok: false, error: 'La empresa no tiene carpeta de adjuntos'};
  const nombre = String(d.nombre || '').replace(/[\\/]/g, '_').slice(0, 200);
  if (!nombre || !d.datos) return {ok: false, error: 'Adjunto incompleto'};
  try {
    const carpeta = DriveApp.getFolderById(E.carpeta), ya = carpeta.getFilesByName(nombre);
    if (ya.hasNext()) return {ok: true, url: ya.next().getUrl(), existia: true};
    const archivo = carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(d.datos), d.mime || 'application/octet-stream', nombre));
    return {ok: true, url: archivo.getUrl()};
  } catch (err) {
    return {ok: false, error: 'No se pudo guardar el adjunto: ' + err.message};
  }
}

// ---------- Estado de las incidencias (Panel de gestión) ----------
// Columnas de la pestaña Incidencias que solo escribe el Panel. Si no existen, se crean al final la primera vez.
const COLUMNAS_PANEL = ['Estado', 'Nota supervisor', 'Fecha estado'];
// Seguimiento: cada vez que se guarda, se añade una línea «[DD/MM/AAAA] [Usuario] comentario» al final de «Nota supervisor»
// (la fecha es la del día en que se guarda aquí). Así queda el historial de todos los comentarios.
function guardarEstado(libro, d) {
  const estado = d.estado === 'Resuelta' ? 'Resuelta' : 'Pendiente';
  if (!d.id) return {ok: false, error: 'Falta el ID de la incidencia'};
  const cerrojo = LockService.getScriptLock();
  if (!cerrojo.tryLock(30000)) return {ok: false, error: 'Fichero ocupado, inténtalo de nuevo'};
  try {
    const hoja = libro.getSheetByName(HOJAS.incidencias);
    let ncol = hoja.getLastColumn(), cab = hoja.getRange(1, 1, 1, ncol).getValues()[0].map(String);
    const faltan = COLUMNAS_PANEL.filter(c => cab.indexOf(c) < 0);
    if (faltan.length) {
      if (hoja.getMaxColumns() < ncol + faltan.length) hoja.insertColumnsAfter(hoja.getMaxColumns(), ncol + faltan.length - hoja.getMaxColumns());
      hoja.getRange(1, ncol + 1, 1, faltan.length).setValues([faltan]);
      ncol += faltan.length; cab = cab.concat(faltan);
    }
    const n = hoja.getLastRow();
    if (n < 2) return {ok: false, error: 'No hay incidencias'};
    const ids = hoja.getRange(2, 1, n - 1, 1).getValues(), k = ids.findIndex(v => String(v[0]) === String(d.id));
    if (k < 0) return {ok: false, error: 'No se encuentra la incidencia'};
    const fila = k + 2, ahora = new Date();
    hoja.getRange(fila, cab.indexOf('Estado') + 1).setValue(estado);
    const celNota = hoja.getRange(fila, cab.indexOf('Nota supervisor') + 1), linea = s => String(s || '').replace(/[\r\n]+/g, ' ').trim();
    let nota = texto(celNota.getValue()).replace(/^'/, '');
    if (d.entrada !== undefined) {
      const entrada = linea(d.entrada).slice(0, 1000), usuario = linea(d.usuario).replace(/[\[\]]/g, '').slice(0, 40) || 'Supervisor';
      if (entrada) nota = (nota ? nota + '\n' : '') + '[' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy') + '] [' + usuario + '] ' + entrada;
    } else nota = String(d.nota || '').slice(0, 1000);
    nota = nota.slice(-45000); // una celda admite 50.000 caracteres: si el historial se alarga, se quedan los más recientes
    celNota.setValue(convertir('Nota supervisor', nota));
    hoja.getRange(fila, cab.indexOf('Fecha estado') + 1).setValue(ahora).setNumberFormat('dd/mm/yyyy hh:mm');
    return {ok: true, id: d.id, estado: estado, nota: nota, fechaEstado: ahora.toISOString()};
  } catch (err) {
    return {ok: false, error: 'No se pudo guardar el estado: ' + err.message};
  } finally {
    cerrojo.releaseLock();
  }
}

// ---------- Lectura ----------
const texto = x => x instanceof Date ? x.toISOString() : String(x === null || x === undefined ? '' : x);
const numero = x => (x === '' || x === null || x === undefined || isNaN(Number(x))) ? null : Number(x);

// Filas de una hoja cuya «Fecha y hora ISO» cae en alguno de los rangos [desde, hasta). Las filas se añaden por orden de envío, así que se
// lee desde el final por lotes y se para cuando un lote entero es anterior (con 7 días de margen por envíos tardíos) al primer rango:
// la hoja puede crecer meses sin que la consulta se vuelva lenta.
function filasEnRangos(libro, nombre, rangos, empleados) {
  const hoja = libro.getSheetByName(nombre), n = hoja.getLastRow();
  if (n < 2) return {cab: [], filas: []};
  const ncol = hoja.getLastColumn(), cab = hoja.getRange(1, 1, 1, ncol).getValues()[0].map(String);
  const ci = cab.indexOf('Fecha y hora ISO'), ce = cab.indexOf('Empleado');
  const minimo = rangos.reduce((m, r) => r[0] < m ? r[0] : m, '9999');
  const margen = new Date(new Date(minimo).getTime() - 7 * 86400000).toISOString();
  const filas = [], LOTE = 20000;
  let fin = n;
  while (fin >= 2) {
    const ini = Math.max(2, fin - LOTE + 1), v = hoja.getRange(ini, 1, fin - ini + 1, ncol).getValues();
    let recientes = false;
    v.forEach(f => {
      const t = texto(f[ci]);
      if (t >= margen) recientes = true;
      if (rangos.some(r => t >= r[0] && t < r[1]) && (!empleados || empleados[texto(f[ce])])) filas.push(f);
    });
    if (!recientes) break;
    fin = ini - 1;
  }
  return {cab: cab, filas: filas};
}

// d.rangos: [[desde, hasta], …] en texto ISO (máximo MAX_DIAS_LECTURA); d.empleados: lista de nombres (opcional, vacío = todos).
// Devuelve actividades e incidencias como objetos y los puntos GPS en formato compacto:
// [id de la actividad, segundos desde 1970, latitud, longitud, precisión]
function leer(libro, d) {
  const rangos = (Array.isArray(d.rangos) ? d.rangos : []).slice(0, MAX_DIAS_LECTURA);
  if (!rangos.length) return {ok: false, error: 'Sin días que leer'};
  let empleados = null;
  if (Array.isArray(d.empleados) && d.empleados.length) { empleados = {}; d.empleados.forEach(x => { empleados[String(x)] = true; }); }
  const A = filasEnRangos(libro, HOJAS.actividades, rangos, empleados), I = filasEnRangos(libro, HOJAS.incidencias, rangos, empleados);
  const P = filasEnRangos(libro, HOJAS.puntos, rangos, empleados);
  const a = n => A.cab.indexOf(n), i = n => I.cab.indexOf(n), p = n => P.cab.indexOf(n);
  const actividades = A.filas.map(f => ({
    id: texto(f[a('ID')]), nombre: texto(f[a('Empleado')]), actividad: texto(f[a('Actividad')]), estado: texto(f[a('Estado')]), iso: texto(f[a('Fecha y hora ISO')]),
    lat: numero(f[a('Latitud')]), lon: numero(f[a('Longitud')]), precision: numero(f[a('Precisión (m)')]),
    km: numero(f[a('Distancia (km)')]), ha: numero(f[a('Área (ha)')]), vel: numero(f[a('Velocidad (km/h)')]),
    pts: numero(f[a('Puntos GPS')]), pausa: numero(f[a('Min pausada')]),
    activa: numero(f[a('Min activa')]), // minutos activos: el Panel de gestión los usa para las duraciones exactas
    prueba: texto(f[a('Datos de prueba')]) === 'Sí'
  }));
  const incidencias = I.filas.map(f => {
    const nombres = texto(f[i('Archivos adjuntos')]).split('\n').filter(Boolean), enlaces = texto(f[i('Enlaces adjuntos')]).split('\n').filter(Boolean);
    return {
      id: texto(f[i('ID')]), nombre: texto(f[i('Empleado')]), tipo: texto(f[i('Tipo')]), comentario: texto(f[i('Comentario')]), iso: texto(f[i('Fecha y hora ISO')]),
      lat: numero(f[i('Latitud')]), lon: numero(f[i('Longitud')]), precision: numero(f[i('Precisión (m)')]), prueba: texto(f[i('Datos de prueba')]) === 'Sí',
      estado: texto(f[i('Estado')]) || 'Pendiente', nota: texto(f[i('Nota supervisor')]), fechaEstado: texto(f[i('Fecha estado')]),
      adjuntos: nombres.map((nombre, k) => {
        const m = nombre.match(/_(foto|video|audio)\d*\.[A-Za-z0-9]+$/);
        return {tipo: m ? m[1] : 'foto', nombre: nombre, url: enlaces.length === nombres.length ? enlaces[k] : ''};
      })
    };
  });
  const puntos = P.filas.map(f => [texto(f[p('ID actividad')]), Math.round(new Date(texto(f[p('Fecha y hora ISO')])).getTime() / 1000),
    numero(f[p('Latitud')]), numero(f[p('Longitud')]), numero(f[p('Precisión (m)')])]);
  return {ok: true, actividades: actividades, incidencias: incidencias, puntos: puntos, generado: new Date().toISOString()};
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Herramientas para ejecutar a mano desde el editor (botón «Ejecutar») ----------

// Revisa la configuración: Propiedad del script, pestaña Empresas y, por cada empresa, que su Hoja y su carpeta se abren.
// El resultado sale en el «Registro de ejecución». Nunca muestra las claves, solo si están puestas.
function comprobarConfiguracion() {
  const lista = leerEmpresas();
  console.log('Panel de Control: OK. Empresas: ' + lista.length);
  lista.forEach(E => {
    const partes = [E.id + ' «' + E.nombre + '» estado=' + (E.estado || '(vacío)')];
    try {
      const libro = abrirLibro(E), faltan = Object.keys(HOJAS).map(k => HOJAS[k]).filter(n => !libro.getSheetByName(n));
      partes.push('Hoja «' + libro.getName() + '»' + (faltan.length ? ' ⚠ faltan pestañas: ' + faltan.join(', ') : ' OK'));
    } catch (err) { partes.push('⚠ Hoja: ' + err.message); }
    try { partes.push(E.carpeta ? 'carpeta «' + DriveApp.getFolderById(E.carpeta).getName() + '» OK' : '⚠ sin carpeta'); }
    catch (err) { partes.push('⚠ carpeta: ' + err.message); }
    partes.push('clave escritura ' + (E.claveEscritura ? 'puesta' : 'VACÍA (escritura desactivada)'));
    partes.push('clave lectura ' + (E.claveLectura ? 'puesta' : 'VACÍA (lectura desactivada)'));
    console.log(partes.join(' · '));
  });
  CacheService.getScriptCache().removeAll(lista.map(E => 'empresa:' + E.id)); // los cambios de Empresas valen ya
}

// Genera una clave aleatoria larga (para las claves temporales de prueba). Sale en el «Registro de ejecución».
function generarClave() {
  const c = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32);
  console.log(c);
  return c;
}
