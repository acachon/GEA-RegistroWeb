/**
 * GEA - Servicio multiempresa (proyecto de Apps Script independiente).
 *
 * VERSIÓN: 29/12/2026 — Ajustes de cada móvil (toma de GPS y envío) para la vista «Ahora» del Supervisor.
 *          06/12/2026 — Bloque 2 del rediseño: cada persona tiene su propio token y un rol (operario, supervisor o
 *          administrador). Se acabaron las claves compartidas. Auditoría por empresa y límite de intentos fallidos.
 *
 * Un solo código para todas las empresas. Cada petición indica su empresa (`tenant`) y el servicio abre SOLO la Hoja de esa
 * empresa. Las empresas se dan de alta en la Hoja «GEA - Panel de Control», pestaña «Empresas», que es privada del proveedor.
 * Las personas de cada empresa están en la pestaña «Usuarios» de la Hoja de esa empresa: un token solo vale en su empresa.
 *
 * El `tenant` puede ir en el cuerpo ({ tenant: 'elcaimbo-pruebas', … }) o en la dirección (…/exec?tenant=elcaimbo-pruebas).
 * El `token` va siempre en el cuerpo. En la Hoja NO se guarda el token, solo su huella SHA-256: quien vea la Hoja no puede
 * usarlo. El token se muestra una sola vez, al dar de alta a la persona o al cambiarle el token.
 *
 * Peticiones (POST con JSON, salvo las GET):
 *  - GET  …/exec                                    → comprueba que el servicio responde
 *  - GET  …/exec?tenant=X                           → nombre de la empresa (o error si no existe o no está en servicio)
 *  - { token, tipo:'yo' }                           → quién soy: nombre, rol y empresa (todos los roles)
 *  - { token, actividades, incidencias, puntos }    → escribir lo suyo (todos los roles). El servidor pone el «Empleado»:
 *                                                     el que mande el móvil se ignora. No se puede sobrescribir una fila ajena.
 *                                                     Con `ajustes:{gps, envio}` se apuntan los de ese móvil (pestaña «Móviles»)
 *  - { token, tipo:'adjunto', nombre, mime, datos } → adjunto a la carpeta de la empresa (todos los roles)
 *  - { token, tipo:'leer', rangos, empleados }      → leer: supervisor y administrador ven a todos; un operario, solo lo suyo
 *  - { token, tipo:'estado', id, estado, entrada }  → seguimiento de una incidencia (supervisor y administrador)
 *  - { token, tipo:'usuarios', accion, … }          → personas de la empresa (solo administrador):
 *        accion 'listar' | 'alta' {nombre, rol, nota} | 'revocar' {id} | 'reactivar' {id} | 'rotar' {id} | 'rol' {id, rol}
 *  - { token, tipo:'auditoria', limite }            → últimas entradas de la Auditoría (solo administrador)
 *
 * NADA SECRETO EN ESTE ARCHIVO (el repositorio es público):
 *  - El ID de la Hoja «GEA - Panel de Control» va en Configuración del proyecto → Propiedades del script → PANEL_CONTROL_ID.
 *  - Los IDs de Hoja y carpeta de cada empresa van en su fila de la pestaña Empresas.
 *
 * Instalación: ver servicio/multiempresa/LEEME.md.
 */

const PROP_PANEL_CONTROL = 'PANEL_CONTROL_ID';                       // Propiedad del script con el ID del Panel de Control
const PESTANA_EMPRESAS = 'Empresas';
const ESTADOS_EN_SERVICIO = ['prueba', 'activo'];                    // «suspendido» y «baja» no tienen servicio
const SEG_CACHE_EMPRESA = 60;                                        // la fila de una empresa se recuerda 1 minuto
// Columnas de la pestaña Empresas (se buscan por su nombre en la fila 1: se pueden reordenar o añadir otras)
const COL = {id: 'TenantId', nombre: 'Nombre', hoja: 'HojaId', carpeta: 'CarpetaIncidencias', estado: 'Estado'};
const HOJAS = {actividades: 'Actividades', incidencias: 'Incidencias', puntos: 'Puntos GPS'};
const MAX_DIAS_LECTURA = 3;                                          // máximo de días por consulta

// Usuarios y roles
const PESTANA_USUARIOS = 'Usuarios';
const CAB_USUARIOS = ['ID', 'Nombre', 'Rol', 'Huella del token', 'Estado', 'Alta', 'Último uso', 'Nota'];
const ROLES = ['operario', 'supervisor', 'administrador'];
const VEN_TODO = ['supervisor', 'administrador'];                    // leen a todos y anotan el seguimiento de incidencias
const SEG_ULTIMO_USO = 300;                                          // «Último uso» se apunta como mucho cada 5 minutos

// Auditoría (nunca guarda tokens)
const PESTANA_AUDITORIA = 'Auditoría';
const CAB_AUDITORIA = ['Fecha', 'Usuario ID', 'Nombre', 'Rol', 'Acción', 'Resultado', 'Detalle'];

// Ajustes del móvil de cada persona, los que mandó en su último envío (una fila por persona)
const PESTANA_MOVILES = 'Móviles';
const CAB_MOVILES = ['Usuario ID', 'Nombre', 'GPS cada (s)', 'Envío cada (min, 0 = manual)', 'Último envío'];

// Límite de intentos fallidos. Apps Script no da la IP de quien llama, así que se cuenta por empresa. Pasado el límite,
// los intentos con un token que no vale se rechazan sin más durante un rato (y se anota un solo «bloqueo» en la Auditoría).
// Los tokens buenos siguen funcionando: así nadie puede dejar sin servicio a una empresa mandando tokens falsos.
// Adivinar un token es inviable (43 caracteres aleatorios, unos 256 bits).
const MAX_FALLOS = 10;                                               // fallos seguidos que se admiten…
const SEG_VENTANA_FALLOS = 600;                                      // …en 10 minutos
const SEG_BLOQUEO = 900;                                             // después, 15 minutos de bloqueo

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
  if (!r.ok) {
    // Empresas inventadas: cuentan todas juntas para el límite de intentos
    if (r.desconocida) { if (bloqueada(DESCONOCIDAS)) return salida({ok: false, error: MSG_BLOQUEO}); fallo(DESCONOCIDAS); }
    return salida(r);
  }
  const E = r.empresa;
  let libro;
  try { libro = abrirLibro(E); } catch (err) { return salida({ok: false, error: 'No se puede abrir la Hoja de la empresa'}); }
  // 2. La persona: token válido y activo, de ESTA empresa
  const u = identificar(E, libro, d.token);
  if (!u.ok) return salida(u);
  const U = u.usuario, tipo = d.tipo || 'escribir';
  try {
    return salida(atender(E, libro, U, tipo, d));
  } catch (err) {
    auditar(libro, U, tipo, 'error', err.message);
    return salida({ok: false, error: 'Error del servicio: ' + err.message});
  }
}

function atender(E, libro, U, tipo, d) {
  if (typeof tipo !== 'string' || !Object.prototype.hasOwnProperty.call(PERMISOS, tipo)) return {ok: false, error: 'Petición desconocida'};
  const permitido = PERMISOS[tipo];
  if (permitido.indexOf(U.rol) < 0) {
    auditar(libro, U, tipo, 'denegado', 'su rol (' + U.rol + ') no lo permite');
    return {ok: false, error: 'No tienes permiso para esto'};
  }
  switch (tipo) {
    case 'yo': return {ok: true, id: U.id, nombre: U.nombre, rol: U.rol, empresa: E.nombre, tenant: E.id};
    case 'escribir': return escribir(libro, U, d);
    case 'adjunto': return guardarAdjunto(E, libro, U, d);
    case 'leer': return leer(libro, U, d);
    case 'estado': return guardarEstado(libro, U, d);
    case 'usuarios': return gestionarUsuarios(libro, U, d);
    case 'auditoria': return leerAuditoria(libro, d);
  }
}

// Qué roles pueden hacer cada petición
const TODOS = ROLES;
const PERMISOS = {
  yo: TODOS, escribir: TODOS, adjunto: TODOS, leer: TODOS,          // «leer» de un operario se limita a lo suyo
  estado: VEN_TODO, usuarios: ['administrador'], auditoria: ['administrador']
};

const parametro = (e, k) => (e && e.parameter && e.parameter[k]) || '';

// ---------- Empresas (plano de control) ----------
// Devuelve {ok:true, empresa:{id, nombre, hoja, carpeta, estado}} o {ok:false, error}.
function empresa(tenant) {
  const id = String(tenant || '').trim().toLowerCase();
  if (!id) return {ok: false, error: 'Falta la empresa (tenant)'};
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(id)) return {ok: false, error: 'Empresa desconocida', desconocida: true};
  const cache = CacheService.getScriptCache(), k = 'empresa:' + id;
  let E = null;
  const guardada = cache.get(k);
  if (guardada) E = JSON.parse(guardada);
  else {
    try { E = buscarEmpresa(id); }
    catch (err) { return {ok: false, error: 'Servicio sin configurar: ' + err.message}; }
    if (E) cache.put(k, JSON.stringify(E), SEG_CACHE_EMPRESA);
  }
  if (!E) return {ok: false, error: 'Empresa desconocida', desconocida: true};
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
    estado: val(f, 'estado').toLowerCase()
  }));
}

function buscarEmpresa(id) {
  return leerEmpresas().filter(E => E.id === id)[0] || null;
}

function abrirLibro(E) {
  return SpreadsheetApp.openById(E.hoja);
}

// ---------- Identidad: tokens y usuarios ----------
const MSG_BLOQUEO = 'Demasiados intentos fallidos. Espera unos minutos y vuelve a intentarlo';

// Huella SHA-256 (hexadecimal) de un token: es lo único que se guarda en la Hoja
function huella(token) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token), Utilities.Charset.UTF_8)
    .map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

// Token nuevo: 43 caracteres (letras, números, - y _), unos 256 bits aleatorios
function nuevoToken() {
  const semilla = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now();
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, semilla)).replace(/=+$/, '');
}

// Pestaña Usuarios: si no existe se crea con sus cabeceras
function hojaUsuarios(libro) {
  return libro.getSheetByName(PESTANA_USUARIOS) || crearPestana(libro, PESTANA_USUARIOS, CAB_USUARIOS);
}

function crearPestana(libro, nombre, cab) {
  const h = libro.insertSheet(nombre);
  h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
  h.setFrozenRows(1);
  return h;
}

// Lee la pestaña Usuarios: {hoja, col:{campo: índice}, lista:[{fila, id, nombre, rol, huella, estado, nota}]}
function leerUsuarios(libro) {
  const hoja = hojaUsuarios(libro), n = hoja.getLastRow(), ncol = Math.max(hoja.getLastColumn(), 1);
  const v = hoja.getRange(1, 1, Math.max(n, 1), ncol).getValues(), cab = v[0].map(c => String(c).trim());
  const col = {id: cab.indexOf('ID'), nombre: cab.indexOf('Nombre'), rol: cab.indexOf('Rol'), huella: cab.indexOf('Huella del token'),
    estado: cab.indexOf('Estado'), alta: cab.indexOf('Alta'), uso: cab.indexOf('Último uso'), nota: cab.indexOf('Nota')};
  if (col.id < 0 || col.nombre < 0 || col.rol < 0 || col.huella < 0 || col.estado < 0) throw new Error('la pestaña Usuarios no tiene las columnas esperadas');
  const t = (f, k) => col[k] < 0 ? '' : String(f[col[k]] === null || f[col[k]] === undefined ? '' : f[col[k]]).trim();
  const lista = v.slice(1).map((f, i) => ({
    fila: i + 2, id: t(f, 'id'), nombre: t(f, 'nombre'), rol: t(f, 'rol').toLowerCase(), huella: t(f, 'huella').toLowerCase(),
    estado: t(f, 'estado').toLowerCase(), nota: t(f, 'nota'), alta: f[col.alta] || '', uso: col.uso < 0 ? '' : f[col.uso]
  })).filter(x => x.id);
  return {hoja: hoja, col: col, lista: lista};
}

// Comprueba el token. Devuelve {ok:true, usuario} o {ok:false, error}. Cuenta los fallos para el límite de intentos:
// con la empresa bloqueada, un token que no vale se rechaza sin anotarlo (uno bueno sigue funcionando).
function identificar(E, libro, token) {
  const rechazo = (error, detalle, U) => {
    if (bloqueada(E.id)) return {ok: false, error: MSG_BLOQUEO};
    fallo(E.id, libro, detalle, U);
    return {ok: false, error: error};
  };
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) {
    return rechazo(token ? 'Token no válido' : 'Falta el token de acceso', token ? 'token con formato no válido' : 'sin token');
  }
  const R = leerUsuarios(libro), h = huella(token), U = R.lista.filter(x => x.huella === h)[0];
  if (!U) return rechazo('Token no válido', 'token desconocido');
  if (U.estado !== 'activo') return rechazo('Acceso revocado', 'token revocado', U);
  if (ROLES.indexOf(U.rol) < 0) { auditar(libro, U, 'acceso', 'error', 'rol desconocido: ' + U.rol); return {ok: false, error: 'Usuario con rol desconocido'}; }
  apuntarUso(E, R, U);
  return {ok: true, usuario: U};
}

// «Último uso», como mucho cada SEG_ULTIMO_USO segundos por persona (para no escribir en la Hoja en cada petición)
function apuntarUso(E, R, U) {
  const cache = CacheService.getScriptCache(), k = 'uso:' + E.id + ':' + U.id;
  if (R.col.uso < 0 || cache.get(k)) return;
  cache.put(k, '1', SEG_ULTIMO_USO);
  try { R.hoja.getRange(U.fila, R.col.uso + 1).setValue(new Date()).setNumberFormat('dd/mm/yyyy hh:mm'); }
  catch (err) { /* no es grave */ }
}

// ---------- Límite de intentos ----------
const DESCONOCIDAS = '?';                                            // contador común de las empresas que no existen

function bloqueada(tenant) {
  return !!CacheService.getScriptCache().get('bloqueo:' + tenant);
}

// Un intento fallido más. Con libro, se anota en la Auditoría de la empresa.
function fallo(tenant, libro, detalle, U) {
  const cache = CacheService.getScriptCache(), k = 'fallos:' + tenant;
  const n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), SEG_VENTANA_FALLOS);
  if (n >= MAX_FALLOS) {
    cache.put('bloqueo:' + tenant, '1', SEG_BLOQUEO);
    cache.remove(k);
    if (libro) auditar(libro, U || null, 'acceso', 'bloqueo', n + ' intentos fallidos: bloqueo de ' + Math.round(SEG_BLOQUEO / 60) + ' minutos para tokens no válidos');
  } else if (libro) auditar(libro, U || null, 'acceso', 'rechazado', detalle);
}

// ---------- Auditoría ----------
// Una fila por acción: fecha, quién (ID, nunca el token), qué y cómo acabó. Si falla, no se interrumpe la petición.
function auditar(libro, U, accion, resultado, detalle) {
  try {
    const h = libro.getSheetByName(PESTANA_AUDITORIA) || crearPestana(libro, PESTANA_AUDITORIA, CAB_AUDITORIA);
    h.appendRow([new Date(), U ? U.id : '—', U ? U.nombre : '—', U ? U.rol : '—', accion, resultado, String(detalle || '').slice(0, 500)]);
    h.getRange(h.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm:ss');
  } catch (err) { console.warn('No se pudo anotar en la Auditoría: ' + err.message); }
}

function leerAuditoria(libro, d) {
  const h = libro.getSheetByName(PESTANA_AUDITORIA);
  if (!h || h.getLastRow() < 2) return {ok: true, entradas: []};
  const limite = Math.min(Math.max(Number(d.limite) || 200, 1), 1000), n = h.getLastRow(), desde = Math.max(2, n - limite + 1);
  const v = h.getRange(desde, 1, n - desde + 1, CAB_AUDITORIA.length).getValues().reverse();
  return {ok: true, entradas: v.map(f => ({fecha: texto(f[0]), id: texto(f[1]), nombre: texto(f[2]), rol: texto(f[3]),
    accion: texto(f[4]), resultado: texto(f[5]), detalle: texto(f[6])}))};
}

// ---------- Personas de la empresa (solo administrador) ----------
function gestionarUsuarios(libro, A, d) {
  const accion = String(d.accion || 'listar');
  const cerrojo = LockService.getScriptLock();
  if (!cerrojo.tryLock(30000)) return {ok: false, error: 'Fichero ocupado, inténtalo de nuevo'};
  try {
    const R = leerUsuarios(libro), publico = x => ({id: x.id, nombre: x.nombre, rol: x.rol, estado: x.estado, nota: x.nota,
      alta: texto(x.alta), ultimoUso: texto(x.uso)});
    if (accion === 'listar') return {ok: true, usuarios: R.lista.map(publico)};

    if (accion === 'alta') {
      const nombre = String(d.nombre || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
      const rol = String(d.rol || 'operario').toLowerCase();
      if (!nombre) return {ok: false, error: 'Falta el nombre'};
      if (/^[=+\-@]/.test(nombre)) return {ok: false, error: 'El nombre no puede empezar por = + - @'};
      if (ROLES.indexOf(rol) < 0) return {ok: false, error: 'Rol no válido'};
      // El nombre es el que se graba en los registros: no puede repetirse en la empresa
      if (R.lista.some(x => x.nombre.toLowerCase() === nombre.toLowerCase())) return {ok: false, error: 'Ya hay una persona con ese nombre'};
      const num = R.lista.reduce((m, x) => Math.max(m, Number((x.id.match(/^u(\d+)$/) || [])[1] || 0)), 0) + 1;
      const id = 'u' + String(num).padStart(3, '0'), token = nuevoToken();
      const fila = [];
      fila[R.col.id] = id; fila[R.col.nombre] = nombre; fila[R.col.rol] = rol; fila[R.col.huella] = huella(token); fila[R.col.estado] = 'activo';
      if (R.col.alta >= 0) fila[R.col.alta] = new Date();
      if (R.col.uso >= 0) fila[R.col.uso] = '';
      if (R.col.nota >= 0) fila[R.col.nota] = String(d.nota || '').slice(0, 200);
      const ancho = R.hoja.getLastColumn(), completa = Array.from({length: ancho}, (_, i) => fila[i] === undefined ? '' : fila[i]);
      R.hoja.appendRow(completa);
      if (R.col.alta >= 0) R.hoja.getRange(R.hoja.getLastRow(), R.col.alta + 1).setNumberFormat('dd/mm/yyyy');
      auditar(libro, A, 'usuarios.alta', 'ok', id + ' ' + nombre + ' (' + rol + ')');
      return {ok: true, usuario: {id: id, nombre: nombre, rol: rol, estado: 'activo'}, token: token};
    }

    const X = R.lista.filter(x => x.id === String(d.id || ''))[0];
    if (!X) return {ok: false, error: 'No existe esa persona'};
    const admins = R.lista.filter(x => x.rol === 'administrador' && x.estado === 'activo');
    const ultimoAdmin = X.rol === 'administrador' && X.estado === 'activo' && admins.length <= 1;
    const poner = (campo, valor) => R.hoja.getRange(X.fila, R.col[campo] + 1).setValue(valor);

    if (accion === 'revocar') {
      if (ultimoAdmin) return {ok: false, error: 'Es el único administrador activo: no se puede revocar'};
      poner('estado', 'revocado');
      auditar(libro, A, 'usuarios.revocar', 'ok', X.id + ' ' + X.nombre);
      return {ok: true, usuario: publico(Object.assign(X, {estado: 'revocado'}))};
    }
    if (accion === 'reactivar') {
      poner('estado', 'activo');
      auditar(libro, A, 'usuarios.reactivar', 'ok', X.id + ' ' + X.nombre);
      return {ok: true, usuario: publico(Object.assign(X, {estado: 'activo'}))};
    }
    if (accion === 'rotar') {
      const token = nuevoToken();
      poner('huella', huella(token));
      auditar(libro, A, 'usuarios.rotar', 'ok', X.id + ' ' + X.nombre + ': token nuevo, el anterior deja de valer');
      return {ok: true, usuario: publico(X), token: token};
    }
    if (accion === 'rol') {
      const rol = String(d.rol || '').toLowerCase();
      if (ROLES.indexOf(rol) < 0) return {ok: false, error: 'Rol no válido'};
      if (ultimoAdmin && rol !== 'administrador') return {ok: false, error: 'Es el único administrador activo: no se le puede quitar el rol'};
      poner('rol', rol);
      auditar(libro, A, 'usuarios.rol', 'ok', X.id + ' ' + X.nombre + ': ' + X.rol + ' → ' + rol);
      return {ok: true, usuario: publico(Object.assign(X, {rol: rol}))};
    }
    return {ok: false, error: 'Acción desconocida'};
  } finally {
    cerrojo.releaseLock();
  }
}

// ---------- Escritura ----------
function escribir(libro, U, d) {
  // Una sincronización a la vez: si dos móviles envían juntos, el segundo espera
  // (el cerrojo es de todo el servicio, no por empresa: con pocas empresas basta)
  const cerrojo = LockService.getScriptLock();
  if (!cerrojo.tryLock(30000)) return {ok: false, error: 'Fichero ocupado, inténtalo de nuevo'};
  try {
    const res = {ok: true}, resumen = [];
    Object.keys(HOJAS).forEach(k => {
      const filas = Array.isArray(d[k]) ? d[k] : [];
      res[k] = volcar(libro.getSheetByName(HOJAS[k]), filas, U.nombre);
      if (filas.length) resumen.push(k + ': ' + res[k].nuevas + ' nuevas, ' + res[k].actualizadas + ' actualizadas' +
        (res[k].rechazadas.length ? ', ' + res[k].rechazadas.length + ' rechazadas' : ''));
    });
    apuntarMovil(libro, U, d.ajustes);
    auditar(libro, U, 'escribir', resumen.some(s => /rechazadas/.test(s)) ? 'parcial' : 'ok', resumen.join(' · ') || 'sin datos');
    return res;
  } finally {
    cerrojo.releaseLock();
  }
}

// Ajustes del móvil de quien envía. Si falla no se pierde el envío: los registros ya están guardados.
function apuntarMovil(libro, U, a) {
  if (!a || typeof a !== 'object') return; // las App anteriores no los mandan
  const entero = (x, max) => typeof x === 'number' && x >= 0 && x <= max ? Math.round(x) : '';
  try {
    const h = libro.getSheetByName(PESTANA_MOVILES) || crearPestana(libro, PESTANA_MOVILES, CAB_MOVILES), n = h.getLastRow();
    const ids = n > 1 ? h.getRange(2, 1, n - 1, 1).getValues() : [], k = ids.findIndex(f => String(f[0]) === U.id), fila = k < 0 ? n + 1 : k + 2;
    if (fila > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 20);
    h.getRange(fila, 1, 1, CAB_MOVILES.length).setValues([[U.id, U.nombre, entero(a.gps, 86400), entero(a.envio, 1440), new Date()]]);
    h.getRange(fila, CAB_MOVILES.length).setNumberFormat('dd/mm/yyyy hh:mm');
  } catch (err) { console.warn('No se pudieron apuntar los ajustes del móvil: ' + err.message); }
}

function leerMoviles(libro, empleados) {
  const h = libro.getSheetByName(PESTANA_MOVILES);
  if (!h || h.getLastRow() < 2) return [];
  return h.getRange(2, 1, h.getLastRow() - 1, CAB_MOVILES.length).getValues()
    .map(f => ({nombre: texto(f[1]), gps: numero(f[2]), envio: numero(f[3]), ultimo: texto(f[4])}))
    .filter(m => m.nombre && (!empleados || empleados[m.nombre]));
}

// Escribe las filas (objetos {cabecera: valor}) en la hoja: actualiza las que ya están por ID y añade las nuevas al final.
// Las columnas se buscan por su nombre en la fila 1, así que se pueden reordenar o añadir columnas propias.
// «Empleado» lo pone el servidor (el nombre de quien envía). Una fila que ya existe y es de otra persona no se toca.
function volcar(hoja, filas, nombre) {
  const r = {nuevas: 0, actualizadas: 0, ids: [], rechazadas: []};
  if (!filas.length) return r;
  const ncol = hoja.getLastColumn(), cab = hoja.getRange(1, 1, 1, ncol).getValues()[0].map(String);
  const ce = cab.indexOf('Empleado');
  const ultima = hoja.getLastRow(), filaDe = {}, duenoDe = {};
  if (ultima > 1) hoja.getRange(2, 1, ultima - 1, ncol).getValues().forEach((v, i) => {
    filaDe[String(v[0])] = i + 2;
    duenoDe[String(v[0])] = ce < 0 ? '' : String(v[ce]);
  });
  const ahora = new Date(), nuevas = [];
  // Las columnas del Panel (estado de la incidencia) no las envía el móvil: al actualizar una fila se conserva lo que había
  // (solo en la pestaña Incidencias: en Actividades, «Estado» sí lo envía el móvil)
  const propias = hoja.getName() !== HOJAS.incidencias ? [] : cab.map((c, i) => COLUMNAS_PANEL.indexOf(c) >= 0 ? i : -1).filter(i => i >= 0), previo = {};
  if (propias.length && ultima > 1) propias.forEach(i => { previo[i] = hoja.getRange(2, i + 1, ultima - 1, 1).getValues(); });
  filas.forEach(f => {
    const id = f && f.ID !== undefined && f.ID !== null ? String(f.ID).trim() : '';
    if (!id || id.length > 64) { r.rechazadas.push(id || '(sin ID)'); return; }
    if (filaDe[id] === -1) return; // repetida en el mismo envío
    if (filaDe[id] && duenoDe[id] !== nombre) { r.rechazadas.push(id); return; } // fila de otra persona
    const fila = cab.map(c => c === 'Sincronizado' ? ahora : c === 'Empleado' ? nombre : c === 'ID' ? id : convertir(c, f[c]));
    if (filaDe[id]) { propias.forEach(i => { fila[i] = previo[i][filaDe[id] - 2][0]; }); hoja.getRange(filaDe[id], 1, 1, ncol).setValues([fila]); r.actualizadas++; }
    else { nuevas.push(fila); filaDe[id] = -1; }
    r.ids.push(id);
  });
  if (nuevas.length) {
    const desde = hoja.getLastRow() + 1, faltan = desde + nuevas.length - 1 - hoja.getMaxRows();
    if (faltan > 0) hoja.insertRowsAfter(hoja.getMaxRows(), faltan + 100);
    hoja.getRange(desde, 1, nuevas.length, ncol).setValues(nuevas);
    cab.forEach((c, i) => { if (FORMATOS[c]) hoja.getRange(desde, i + 1, nuevas.length, 1).setNumberFormat(FORMATOS[c]); });
  }
  r.nuevas = nuevas.length;
  return r;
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
// Queda anotado quién lo subió (descripción del archivo y Auditoría). Si ya existe y es suyo, no lo duplica;
// si es de otra persona, no se devuelve su enlace.
function guardarAdjunto(E, libro, U, d) {
  if (!E.carpeta) return {ok: false, error: 'La empresa no tiene carpeta de adjuntos'};
  const nombre = String(d.nombre || '').replace(/[\\/]/g, '_').slice(0, 200);
  if (!nombre || !d.datos) return {ok: false, error: 'Adjunto incompleto'};
  const firma = 'Subido por ' + U.nombre + ' (' + U.id + ')';
  try {
    const carpeta = DriveApp.getFolderById(E.carpeta), ya = carpeta.getFilesByName(nombre);
    if (ya.hasNext()) {
      const f = ya.next();
      if (f.getDescription() !== firma) { auditar(libro, U, 'adjunto', 'rechazado', nombre + ': ya existe y es de otra persona'); return {ok: false, error: 'Ya existe un adjunto con ese nombre'}; }
      return {ok: true, url: f.getUrl(), existia: true};
    }
    const archivo = carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(d.datos), d.mime || 'application/octet-stream', nombre));
    archivo.setDescription(firma);
    auditar(libro, U, 'adjunto', 'ok', nombre);
    return {ok: true, url: archivo.getUrl()};
  } catch (err) {
    auditar(libro, U, 'adjunto', 'error', nombre + ': ' + err.message);
    return {ok: false, error: 'No se pudo guardar el adjunto: ' + err.message};
  }
}

// ---------- Estado de las incidencias (Panel de gestión) ----------
// Columnas de la pestaña Incidencias que solo escribe el Panel. Si no existen, se crean al final la primera vez.
const COLUMNAS_PANEL = ['Estado', 'Nota supervisor', 'Fecha estado'];
// Seguimiento: cada vez que se guarda, se añade una línea «[DD/MM/AAAA] [Usuario] comentario» al final de «Nota supervisor»
// (la fecha es la del día en que se guarda aquí y el usuario, el del token: el que mande el Panel se ignora).
function guardarEstado(libro, U, d) {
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
    const entrada = linea(d.entrada).slice(0, 1000);
    if (entrada) nota = (nota ? nota + '\n' : '') + '[' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy') + '] [' + U.nombre.replace(/[\[\]]/g, '') + '] ' + entrada;
    nota = nota.slice(-45000); // una celda admite 50.000 caracteres: si el historial se alarga, se quedan los más recientes
    celNota.setValue(convertir('Nota supervisor', nota));
    hoja.getRange(fila, cab.indexOf('Fecha estado') + 1).setValue(ahora).setNumberFormat('dd/mm/yyyy hh:mm');
    auditar(libro, U, 'estado', 'ok', String(d.id) + ' → ' + estado + (entrada ? ' (con comentario)' : ''));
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
// Un operario solo recibe lo suyo, pida lo que pida. Devuelve actividades e incidencias como objetos y los puntos GPS en formato
// compacto: [id de la actividad, segundos desde 1970, latitud, longitud, precisión]
function leer(libro, U, d) {
  const rangos = (Array.isArray(d.rangos) ? d.rangos : []).filter(r => Array.isArray(r) && r.length === 2).slice(0, MAX_DIAS_LECTURA)
    .map(r => [String(r[0]), String(r[1])]);
  if (!rangos.length) return {ok: false, error: 'Sin días que leer'};
  let empleados = null;
  if (VEN_TODO.indexOf(U.rol) < 0) { empleados = {}; empleados[U.nombre] = true; }
  else if (Array.isArray(d.empleados) && d.empleados.length) { empleados = {}; d.empleados.forEach(x => { empleados[String(x)] = true; }); }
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
  auditar(libro, U, 'leer', 'ok', rangos.map(r => r[0].slice(0, 10)).join(', ') + (empleados ? ' · ' + Object.keys(empleados).join(', ') : ' · todos'));
  return {ok: true, actividades: actividades, incidencias: incidencias, puntos: puntos, moviles: leerMoviles(libro, empleados), generado: new Date().toISOString()};
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Herramientas para ejecutar a mano desde el editor (botón «Ejecutar») ----------

// Revisa la configuración: Propiedad del script, pestaña Empresas y, por cada empresa, su Hoja (con Usuarios y Auditoría,
// que se crean si faltan), su carpeta y cuántas personas tiene por rol. Nunca muestra tokens ni huellas.
// También hace que los cambios de Empresas valgan al momento.
function comprobarConfiguracion() {
  const lista = leerEmpresas();
  console.log('Panel de Control: OK. Empresas: ' + lista.length);
  lista.forEach(E => {
    const partes = [E.id + ' «' + E.nombre + '» estado=' + (E.estado || '(vacío)')];
    try {
      const libro = abrirLibro(E), faltan = Object.keys(HOJAS).map(k => HOJAS[k]).filter(n => !libro.getSheetByName(n));
      partes.push('Hoja «' + libro.getName() + '»' + (faltan.length ? ' ⚠ faltan pestañas: ' + faltan.join(', ') : ' OK'));
      if (!libro.getSheetByName(PESTANA_AUDITORIA)) crearPestana(libro, PESTANA_AUDITORIA, CAB_AUDITORIA);
      const activos = leerUsuarios(libro).lista.filter(x => x.estado === 'activo'), cuenta = r => activos.filter(x => x.rol === r).length;
      partes.push('usuarios activos: ' + ROLES.map(r => cuenta(r) + ' ' + r).join(', ') + (cuenta('administrador') ? '' : ' ⚠ SIN ADMINISTRADOR'));
    } catch (err) { partes.push('⚠ Hoja: ' + err.message); }
    try { partes.push(E.carpeta ? 'carpeta «' + DriveApp.getFolderById(E.carpeta).getName() + '» OK' : '⚠ sin carpeta'); }
    catch (err) { partes.push('⚠ carpeta: ' + err.message); }
    console.log(partes.join(' · '));
  });
  const cache = CacheService.getScriptCache();
  cache.removeAll(lista.map(E => 'empresa:' + E.id).concat(lista.map(E => 'bloqueo:' + E.id)));
}
