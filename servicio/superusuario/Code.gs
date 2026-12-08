/**
 * GEA - Panel de Superusuario (proyecto de Apps Script independiente, separado del servicio multiempresa).
 *
 * VERSIÓN: 07/12/2026 — Bloque 5 del rediseño.
 *
 * Es la consola del proveedor (Angel): ver todas las empresas, suspenderlas o reactivarlas, revisar su personal y su Auditoría,
 * dar un enlace nuevo a un administrador que perdió el suyo, y dar de alta empresas nuevas en un par de clics.
 *
 * SEGURIDAD: aquí no hay ninguna clave. Lo protege Google: la implementación es «Ejecutar como: Yo» y «Quién tiene acceso: Solo
 * yo», así que solo la cuenta del proveedor puede abrirla (Google pide iniciar sesión). Además, cada función comprueba que quien la
 * llama es esa misma cuenta (por si un día se cambiara la implementación por error). Todo lo que se hace queda en la pestaña
 * «Registro superusuario» del Panel de Control y, si toca a una empresa, también en su Auditoría.
 *
 * NADA SECRETO EN ESTE ARCHIVO (el repositorio es público). En Configuración del proyecto → Propiedades del script:
 *  - PANEL_CONTROL_ID     ID de la Hoja «GEA - Panel de Control» (pestaña Empresas)
 *  - PLANTILLA_ID         ID de la Hoja «GEA - Plantilla empresa» (pestañas vacías: Actividades, Incidencias, Puntos GPS,
 *                         Usuarios y Auditoría)
 *  - CARPETA_CLIENTES_ID  ID de la carpeta «GEA - Clientes» (dentro se crea una carpeta por empresa)
 *  - SERVICIO_URL         dirección …/exec del servicio multiempresa (va dentro de los enlaces de acceso)
 *  - PANEL_WEB_URL        dirección del Panel web (p. ej. https://usuario.github.io/GEA-Panel/): los enlaces abren su alta.html
 *
 * Instalación: ver servicio/superusuario/LEEME.md.
 */

const PROP = {panel: 'PANEL_CONTROL_ID', plantilla: 'PLANTILLA_ID', clientes: 'CARPETA_CLIENTES_ID', servicio: 'SERVICIO_URL', web: 'PANEL_WEB_URL'};
const PESTANA_EMPRESAS = 'Empresas';
const PESTANA_REGISTRO = 'Registro superusuario';
const CAB_REGISTRO = ['Fecha', 'Cuenta', 'Empresa', 'Acción', 'Detalle'];
const ESTADOS = ['prueba', 'activo', 'suspendido', 'baja'];
// Columnas de Empresas (se buscan por su nombre en la fila 1)
const COL = {id: 'TenantId', nombre: 'Nombre', hoja: 'HojaId', carpeta: 'CarpetaIncidencias', estado: 'Estado', plan: 'Plan', contacto: 'AdminContacto', alta: 'Alta'};
// Las mismas pestañas, cabeceras, roles, huella y tokens que el servicio multiempresa (deben coincidir con su Code.gs)
const HOJAS_DATOS = ['Actividades', 'Incidencias', 'Puntos GPS'];
const PESTANA_USUARIOS = 'Usuarios';
const CAB_USUARIOS = ['ID', 'Nombre', 'Rol', 'Huella del token', 'Estado', 'Alta', 'Último uso', 'Nota'];
const PESTANA_AUDITORIA = 'Auditoría';
const CAB_AUDITORIA = ['Fecha', 'Usuario ID', 'Nombre', 'Rol', 'Acción', 'Resultado', 'Detalle'];
const ROLES = ['operario', 'supervisor', 'administrador'];
const TENANT_OK = /^[a-z0-9][a-z0-9-]{1,39}$/;
// Cómo aparece el proveedor en la Auditoría de una empresa (sin su email)
const SOPORTE = {id: 'soporte', nombre: 'Soporte GEA', rol: 'superusuario'};

// ---------- Página ----------
function doGet() {
  exigir();
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('GEA · Superusuario')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Solo la cuenta dueña del proyecto (la que ejecuta la implementación) puede usarlo
function exigir() {
  const quien = Session.getActiveUser().getEmail(), dueno = Session.getEffectiveUser().getEmail();
  if (!quien || quien !== dueno) throw new Error('Acceso denegado');
  return quien;
}

function propiedad(k, opcional) {
  const v = PropertiesService.getScriptProperties().getProperty(PROP[k]);
  if (!v && !opcional) throw new Error('Falta la propiedad del script ' + PROP[k] + ' (ver LEEME.md)');
  return v || '';
}

// ---------- Plano de control ----------
function hojaEmpresas() {
  const h = SpreadsheetApp.openById(propiedad('panel')).getSheetByName(PESTANA_EMPRESAS);
  if (!h) throw new Error('El Panel de Control no tiene la pestaña «' + PESTANA_EMPRESAS + '»');
  return h;
}

// Filas de Empresas como objetos, con su número de fila y la posición de cada columna
function leerEmpresas() {
  const h = hojaEmpresas(), n = h.getLastRow(), ncol = Math.max(h.getLastColumn(), 1);
  const v = h.getRange(1, 1, Math.max(n, 1), ncol).getValues(), cab = v[0].map(c => String(c).trim());
  const c = {}; Object.keys(COL).forEach(k => { c[k] = cab.indexOf(COL[k]); });
  if (c.id < 0) throw new Error('La pestaña Empresas no tiene la columna «' + COL.id + '»');
  const val = (f, k) => c[k] < 0 ? '' : texto(f[c[k]]).trim();
  const lista = v.slice(1).map((f, i) => ({fila: i + 2, id: val(f, 'id').toLowerCase(), nombre: val(f, 'nombre'), hoja: val(f, 'hoja'),
    carpeta: val(f, 'carpeta'), estado: val(f, 'estado').toLowerCase(), plan: val(f, 'plan'), contacto: val(f, 'contacto'), alta: val(f, 'alta')}))
    .filter(E => E.id);
  return {hoja: h, col: c, cab: cab, lista: lista};
}

function empresa(id) {
  const T = leerEmpresas(), E = T.lista.filter(x => x.id === String(id || '').toLowerCase())[0];
  if (!E) throw new Error('No existe la empresa ' + id);
  return {T: T, E: E};
}

// Registro de lo que hace el superusuario (en el Panel de Control: nunca guarda tokens)
function registrar(cuenta, tenant, accion, detalle) {
  try {
    const libro = SpreadsheetApp.openById(propiedad('panel'));
    let h = libro.getSheetByName(PESTANA_REGISTRO);
    if (!h) h = crearPestana(libro, PESTANA_REGISTRO, CAB_REGISTRO);
    h.appendRow([new Date(), cuenta, tenant || '—', accion, String(detalle || '').slice(0, 500)]);
    h.getRange(h.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm:ss');
  } catch (err) { console.warn('No se pudo anotar en el registro: ' + err.message); }
}

// Anota en la Auditoría de la empresa lo que ha hecho el soporte
function auditar(libro, accion, resultado, detalle) {
  try {
    const h = libro.getSheetByName(PESTANA_AUDITORIA) || crearPestana(libro, PESTANA_AUDITORIA, CAB_AUDITORIA);
    h.appendRow([new Date(), SOPORTE.id, SOPORTE.nombre, SOPORTE.rol, accion, resultado, String(detalle || '').slice(0, 500)]);
    h.getRange(h.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm:ss');
  } catch (err) { console.warn('No se pudo anotar en la Auditoría: ' + err.message); }
}

// ---------- Lo que pide la página ----------

// Resumen inicial: cuenta, empresas, avisos de configuración y últimas acciones del superusuario
function datos() {
  const cuenta = exigir();
  const faltan = Object.keys(PROP).filter(k => !propiedad(k, true)).map(k => PROP[k]);
  let empresas = [], error = '';
  try { empresas = leerEmpresas().lista.map(E => ({id: E.id, nombre: E.nombre, estado: E.estado, plan: E.plan, contacto: E.contacto, alta: E.alta,
    hojaUrl: E.hoja ? 'https://docs.google.com/spreadsheets/d/' + E.hoja + '/edit' : '', carpetaUrl: E.carpeta ? 'https://drive.google.com/drive/folders/' + E.carpeta : ''})); }
  catch (err) { error = err.message; }
  let registro = [];
  try {
    const h = propiedad('panel', true) && SpreadsheetApp.openById(propiedad('panel')).getSheetByName(PESTANA_REGISTRO);
    if (h && h.getLastRow() > 1) {
      const n = h.getLastRow(), desde = Math.max(2, n - 49);
      registro = h.getRange(desde, 1, n - desde + 1, CAB_REGISTRO.length).getValues().reverse()
        .map(f => ({fecha: texto(f[0]), cuenta: texto(f[1]), empresa: texto(f[2]), accion: texto(f[3]), detalle: texto(f[4])}));
    }
  } catch (err) { /* sin registro todavía */ }
  return {cuenta: cuenta, faltan: faltan, error: error, empresas: empresas, registro: registro};
}

// Personal y Auditoría de una empresa (cada consulta queda en el registro)
function verEmpresa(id) {
  const cuenta = exigir(), r = empresa(id), E = r.E;
  if (!E.hoja) throw new Error('La empresa no tiene Hoja');
  const libro = SpreadsheetApp.openById(E.hoja), U = leerUsuarios(libro);
  let aud = [];
  const h = libro.getSheetByName(PESTANA_AUDITORIA);
  if (h && h.getLastRow() > 1) {
    const n = h.getLastRow(), desde = Math.max(2, n - 99);
    aud = h.getRange(desde, 1, n - desde + 1, CAB_AUDITORIA.length).getValues().reverse()
      .map(f => ({fecha: texto(f[0]), id: texto(f[1]), nombre: texto(f[2]), rol: texto(f[3]), accion: texto(f[4]), resultado: texto(f[5]), detalle: texto(f[6])}));
  }
  registrar(cuenta, E.id, 'ver', 'personal y auditoría');
  return {id: E.id, nombre: E.nombre, estado: E.estado,
    usuarios: U.lista.map(x => ({id: x.id, nombre: x.nombre, rol: x.rol, estado: x.estado, alta: texto(x.alta), ultimoUso: texto(x.uso), nota: x.nota})),
    auditoria: aud};
}

// Suspender, reactivar o dar de baja una empresa (el servicio lo nota en como mucho 1 minuto: recuerda la fila ese tiempo)
function estadoEmpresa(id, estado) {
  const cuenta = exigir();
  if (ESTADOS.indexOf(estado) < 0) throw new Error('Estado no válido');
  const cerrojo = LockService.getScriptLock(); cerrojo.waitLock(30000);
  try {
    const r = empresa(id), antes = r.E.estado;
    if (r.T.col.estado < 0) throw new Error('La pestaña Empresas no tiene la columna Estado');
    r.T.hoja.getRange(r.E.fila, r.T.col.estado + 1).setValue(estado);
    registrar(cuenta, r.E.id, 'estado', antes + ' → ' + estado);
    try { if (r.E.hoja) auditar(SpreadsheetApp.openById(r.E.hoja), 'empresa.estado', 'ok', antes + ' → ' + estado); } catch (err) { /* Hoja no disponible */ }
    return {ok: true, estado: estado};
  } finally { cerrojo.releaseLock(); }
}

// Acciones sobre una persona de una empresa: 'rotar' (enlace nuevo), 'revocar', 'reactivar', 'rol' {rol},
// o 'alta' {nombre, rol} (p. ej. un administrador nuevo si el cliente se quedó sin ninguno). Devuelve el enlace si hay token nuevo.
function usuario(id, accion, uid, extra) {
  const cuenta = exigir(); extra = extra || {};
  const cerrojo = LockService.getScriptLock(); cerrojo.waitLock(30000);
  try {
    const E = empresa(id).E, libro = SpreadsheetApp.openById(E.hoja), R = leerUsuarios(libro);
    if (accion === 'alta') {
      const nombre = String(extra.nombre || '').replace(/\s+/g, ' ').trim().slice(0, 60), rol = String(extra.rol || 'administrador');
      if (!nombre) throw new Error('Falta el nombre');
      if (/^[=+\-@]/.test(nombre)) throw new Error('El nombre no puede empezar por = + - @');
      if (ROLES.indexOf(rol) < 0) throw new Error('Rol no válido');
      if (R.lista.some(x => x.nombre.toLowerCase() === nombre.toLowerCase())) throw new Error('Ya hay una persona con ese nombre');
      const nuevo = altaUsuario(R, nombre, rol, 'Alta por Soporte GEA');
      auditar(libro, 'usuarios.alta', 'ok', nuevo.id + ' ' + nombre + ' (' + rol + ')');
      registrar(cuenta, E.id, 'usuarios.alta', nuevo.id + ' ' + nombre + ' (' + rol + ')');
      return {ok: true, enlace: enlace(E, nuevo.token, nombre, rol), nombre: nombre, rol: rol};
    }
    const X = R.lista.filter(x => x.id === uid)[0];
    if (!X) throw new Error('No existe esa persona');
    const poner = (campo, v) => R.hoja.getRange(X.fila, R.col[campo] + 1).setValue(v);
    const admins = R.lista.filter(x => x.rol === 'administrador' && x.estado === 'activo');
    const ultimoAdmin = X.rol === 'administrador' && X.estado === 'activo' && admins.length <= 1;
    let detalle = X.id + ' ' + X.nombre, res = {ok: true};
    if (accion === 'rotar') {
      const token = nuevoToken(); poner('huella', huella(token));
      detalle += ': token nuevo, el anterior deja de valer';
      res.enlace = enlace(E, token, X.nombre, X.rol); res.nombre = X.nombre; res.rol = X.rol;
    } else if (accion === 'revocar') {
      if (ultimoAdmin) throw new Error('Es el único administrador activo: crea antes otro');
      poner('estado', 'revocado');
    } else if (accion === 'reactivar') {
      poner('estado', 'activo');
    } else if (accion === 'rol') {
      if (ROLES.indexOf(extra.rol) < 0) throw new Error('Rol no válido');
      if (ultimoAdmin && extra.rol !== 'administrador') throw new Error('Es el único administrador activo: no se le puede quitar el rol');
      poner('rol', extra.rol); detalle += ': ' + X.rol + ' → ' + extra.rol;
    } else throw new Error('Acción desconocida');
    auditar(libro, 'usuarios.' + accion, 'ok', detalle);
    registrar(cuenta, E.id, 'usuarios.' + accion, detalle);
    return res;
  } finally { cerrojo.releaseLock(); }
}

// Alta de una empresa nueva: carpeta propia en «GEA - Clientes», copia de la Hoja plantilla, carpeta Incidencias, fila en
// Empresas (estado «prueba») y su primer administrador con su enlace de acceso.
function nuevaEmpresa(d) {
  const cuenta = exigir(); d = d || {};
  const tenant = String(d.tenant || '').trim().toLowerCase(), nombre = String(d.nombre || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const admin = String(d.admin || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!TENANT_OK.test(tenant)) throw new Error('Identificador no válido: minúsculas, números y guiones (2 a 40), sin espacios');
  if (!nombre) throw new Error('Falta el nombre de la empresa');
  if (!admin) throw new Error('Falta el nombre de su administrador');
  if (/^[=+\-@]/.test(nombre) || /^[=+\-@]/.test(admin)) throw new Error('Los nombres no pueden empezar por = + - @');
  const plantilla = propiedad('plantilla'), clientes = propiedad('clientes'); propiedad('servicio'); propiedad('web');
  const cerrojo = LockService.getScriptLock(); cerrojo.waitLock(30000);
  try {
    const T = leerEmpresas();
    if (T.lista.some(E => E.id === tenant)) throw new Error('Ya existe una empresa con el identificador ' + tenant);
    // 1. Carpeta de la empresa, copia de la plantilla y carpeta de adjuntos
    const carpeta = DriveApp.getFolderById(clientes).createFolder(nombre + ' (' + tenant + ')');
    const archivo = DriveApp.getFileById(plantilla).makeCopy('GEA - Registro central · ' + nombre, carpeta);
    const incid = carpeta.createFolder('Incidencias');
    const libro = SpreadsheetApp.openById(archivo.getId());
    // La plantilla debe estar vacía; por si acaso, se comprueban sus pestañas y se crean las que falten
    HOJAS_DATOS.forEach(n => { if (!libro.getSheetByName(n)) throw new Error('La plantilla no tiene la pestaña «' + n + '»'); });
    [libro.getSheetByName(PESTANA_USUARIOS) || crearPestana(libro, PESTANA_USUARIOS, CAB_USUARIOS),
      libro.getSheetByName(PESTANA_AUDITORIA) || crearPestana(libro, PESTANA_AUDITORIA, CAB_AUDITORIA)]
      .concat(HOJAS_DATOS.map(n => libro.getSheetByName(n)))
      .forEach(h => { if (h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, Math.max(h.getLastColumn(), 1)).clearContent(); });
    // 2. Primer administrador
    const R = leerUsuarios(libro), nuevo = altaUsuario(R, admin, 'administrador', 'Primer administrador');
    auditar(libro, 'empresa.alta', 'ok', 'Empresa creada por Soporte GEA; primer administrador ' + nuevo.id + ' ' + admin);
    // 3. Fila en Empresas (al final; las columnas se colocan por su nombre)
    const fila = new Array(T.cab.length).fill('');
    const pon = (k, v) => { if (T.col[k] >= 0) fila[T.col[k]] = v; };
    pon('id', tenant); pon('nombre', nombre); pon('hoja', archivo.getId()); pon('carpeta', incid.getId()); pon('estado', 'prueba');
    pon('plan', String(d.plan || '').slice(0, 100)); pon('contacto', String(d.contacto || '').slice(0, 100)); pon('alta', new Date());
    T.hoja.appendRow(fila);
    if (T.col.alta >= 0) T.hoja.getRange(T.hoja.getLastRow(), T.col.alta + 1).setNumberFormat('dd/mm/yyyy');
    registrar(cuenta, tenant, 'empresa.alta', nombre + ' · primer administrador ' + nuevo.id + ' ' + admin);
    const E = {id: tenant, nombre: nombre};
    return {ok: true, tenant: tenant, enlace: enlace(E, nuevo.token, admin, 'administrador'), nombre: admin, rol: 'administrador',
      hojaUrl: libro.getUrl(), carpetaUrl: carpeta.getUrl()};
  } finally { cerrojo.releaseLock(); }
}

// ---------- Instancia de demostración ----------
// Siempre la misma empresa (TenantId «demo»), con tres personas fijas (Operario 1 / Supervisor 1 / Administrador 1) y un
// código corto de cada una, pensado para escribirlo a mano en una demo en vivo en vez de escanear un QR cada vez:
// a partir de un PIN de 4 cifras (p. ej. 1234) los códigos son O1234 / S1234 / A1234. Por ser cortos y fijos, SOLO valen
// para esta instancia de demostración: una empresa real (en «Nueva empresa», arriba) sigue usando tokens largos y aleatorios.
const DEMO_TENANT = 'demo';
const DEMO_NOMBRE = 'Demo GEA';
const PIN_OK = /^\d{4}$/;
const DEMO_PERSONAS = [{nombre: 'Operario 1', rol: 'operario', prefijo: 'O'}, {nombre: 'Supervisor 1', rol: 'supervisor', prefijo: 'S'},
  {nombre: 'Administrador 1', rol: 'administrador', prefijo: 'A'}];

// Crea la instancia demo si no existe todavía (empresa + Hoja, igual que «Nueva empresa») y, tanto si es nueva como si ya
// existía, pone los códigos de sus tres personas a partir del PIN y recarga los datos de prueba desde cero. Se puede llamar
// otra vez más adelante (p. ej. con otro PIN) sin duplicar nada: actualiza a las mismas tres personas.
function crearDemo(pin) {
  const cuenta = exigir();
  pin = String(pin || '').trim();
  if (!PIN_OK.test(pin)) throw new Error('El PIN debe tener exactamente 4 cifras (por ejemplo 1234)');
  const plantilla = propiedad('plantilla'), clientes = propiedad('clientes'); propiedad('servicio'); propiedad('web');
  const cerrojo = LockService.getScriptLock(); cerrojo.waitLock(30000);
  try {
    const T = leerEmpresas();
    let E = T.lista.filter(x => x.id === DEMO_TENANT)[0], libro;
    if (!E) {
      // Carpeta en «GEA - Clientes», copia de la plantilla y carpeta de adjuntos — igual que nuevaEmpresa()
      const carpeta = DriveApp.getFolderById(clientes).createFolder(DEMO_NOMBRE + ' (' + DEMO_TENANT + ')');
      const archivo = DriveApp.getFileById(plantilla).makeCopy('GEA - Registro central · ' + DEMO_NOMBRE, carpeta);
      const incid = carpeta.createFolder('Incidencias');
      libro = SpreadsheetApp.openById(archivo.getId());
      HOJAS_DATOS.forEach(n => { if (!libro.getSheetByName(n)) throw new Error('La plantilla no tiene la pestaña «' + n + '»'); });
      [libro.getSheetByName(PESTANA_USUARIOS) || crearPestana(libro, PESTANA_USUARIOS, CAB_USUARIOS),
        libro.getSheetByName(PESTANA_AUDITORIA) || crearPestana(libro, PESTANA_AUDITORIA, CAB_AUDITORIA)]
        .concat(HOJAS_DATOS.map(n => libro.getSheetByName(n)))
        .forEach(h => { if (h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, Math.max(h.getLastColumn(), 1)).clearContent(); });
      const fila = new Array(T.cab.length).fill('');
      const pon = (k, v) => { if (T.col[k] >= 0) fila[T.col[k]] = v; };
      pon('id', DEMO_TENANT); pon('nombre', DEMO_NOMBRE); pon('hoja', archivo.getId()); pon('carpeta', incid.getId());
      pon('estado', 'prueba'); pon('plan', 'Demo'); pon('alta', new Date());
      T.hoja.appendRow(fila);
      if (T.col.alta >= 0) T.hoja.getRange(T.hoja.getLastRow(), T.col.alta + 1).setNumberFormat('dd/mm/yyyy');
      E = {id: DEMO_TENANT, nombre: DEMO_NOMBRE, hoja: archivo.getId(), carpeta: incid.getId(), estado: 'prueba'};
      registrar(cuenta, DEMO_TENANT, 'demo.crear', 'instancia demo creada');
    } else {
      if (!E.hoja) throw new Error('La instancia demo no tiene Hoja');
      libro = SpreadsheetApp.openById(E.hoja);
    }
    // Las tres personas fijas: se crean si faltan, o se les pone el código nuevo si ya existían
    const R = leerUsuarios(libro);
    const codigos = DEMO_PERSONAS.map(p => {
      const token = p.prefijo + pin, nota = 'Código de acceso: ' + token;
      const existente = R.lista.filter(x => x.nombre === p.nombre && x.rol === p.rol)[0];
      if (existente) {
        R.hoja.getRange(existente.fila, R.col.huella + 1).setValue(huella(token));
        R.hoja.getRange(existente.fila, R.col.estado + 1).setValue('activo');
        if (R.col.nota >= 0) R.hoja.getRange(existente.fila, R.col.nota + 1).setValue(nota);
      } else {
        altaUsuario(R, p.nombre, p.rol, nota, token);
      }
      return {rol: p.rol, nombre: p.nombre, codigo: token, enlace: enlace(E, token, p.nombre, p.rol)};
    });
    cargarDatosPrueba(libro);
    const detalle = codigos.map(c => c.rol + '=' + c.codigo).join(', ');
    auditar(libro, 'demo.codigos', 'ok', detalle);
    registrar(cuenta, DEMO_TENANT, 'demo.codigos', detalle);
    return {ok: true, tenant: DEMO_TENANT, nombre: DEMO_NOMBRE, codigos: codigos, hojaUrl: libro.getUrl(),
      carpetaUrl: E.carpeta ? 'https://drive.google.com/drive/folders/' + E.carpeta : ''};
  } finally { cerrojo.releaseLock(); }
}

// Pone la instancia demo a 0: borra las actividades, incidencias, puntos GPS y Auditoría, borra también TODOS los ficheros
// de su carpeta de adjuntos (y sus subcarpetas, aunque se hayan creado durante una demo), y vuelve a cargar los datos de
// prueba desde cero. Las tres personas y sus códigos no se tocan: así no hay que volver a repartirlos tras cada reseteo.
function resetearDemo() {
  const cuenta = exigir();
  const cerrojo = LockService.getScriptLock(); cerrojo.waitLock(30000);
  try {
    const r = empresa(DEMO_TENANT), E = r.E;
    if (!E.hoja) throw new Error('La instancia demo no tiene Hoja');
    const libro = SpreadsheetApp.openById(E.hoja);
    const ficheros = E.carpeta ? vaciarCarpeta(DriveApp.getFolderById(E.carpeta)) : 0;
    const hAud = libro.getSheetByName(PESTANA_AUDITORIA);
    if (hAud && hAud.getLastRow() > 1) hAud.getRange(2, 1, hAud.getLastRow() - 1, Math.max(hAud.getLastColumn(), 1)).clearContent();
    const cargados = cargarDatosPrueba(libro);
    const detalle = ficheros + ' ficheros borrados · ' + cargados.actividades + ' actividades, ' + cargados.puntos + ' puntos GPS, ' + cargados.incidencias + ' incidencias de prueba';
    auditar(libro, 'demo.resetear', 'ok', detalle);
    registrar(cuenta, DEMO_TENANT, 'demo.resetear', detalle);
    return Object.assign({ok: true, ficheros: ficheros}, cargados);
  } finally { cerrojo.releaseLock(); }
}

// Manda a la papelera todos los ficheros de una carpeta y de sus subcarpetas (que también se borran). Devuelve cuántos
// ficheros ha borrado. DriveApp no permite un borrado definitivo desde Apps Script: la papelera de Drive se vacía sola
// a los 30 días, o el proveedor puede vaciarla a mano si hace falta liberar sitio antes.
function vaciarCarpeta(carpeta) {
  let n = 0;
  const ficheros = carpeta.getFiles();
  while (ficheros.hasNext()) { ficheros.next().setTrashed(true); n++; }
  const sub = carpeta.getFolders();
  while (sub.hasNext()) { const f = sub.next(); n += vaciarCarpeta(f); f.setTrashed(true); }
  return n;
}

// Escenario de los datos de prueba: debe coincidir con FINCA/ZONAS_PRUEBA de js/util.js (App y Panel), para que una jornada
// de demo se vea en el mismo sitio del mapa que la que genera la propia App con su botón «Datos de prueba».
const FINCA_DEMO = {lat: 37.852699, lon: -3.730443};
const FINJ_DEMO = 'Fin Jornada';
const ZONAS_PRUEBA_DEMO = {'Inicio Jornada': [0, 0], 'Poda': [0.0013, -0.0014], 'Riego': [-0.0012, 0.0017],
  'Recolección': [-0.0016, -0.0012], 'Otros': [0.0015, -0.0011], [FINJ_DEMO]: [0.0002, 0.0003]};

// Borra el contenido (sin tocar la cabecera) de Actividades, Incidencias y Puntos GPS, y carga una jornada completa de
// Operario 1, una más corta de Supervisor 1 (con sus puntos GPS cada 5 minutos) y unas incidencias de ejemplo, todo marcado
// «Datos de prueba = Sí». Devuelve cuántas filas de cada hoja se han escrito.
function cargarDatosPrueba(libro) {
  HOJAS_DATOS.forEach(n => { const h = libro.getSheetByName(n); if (h && h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, Math.max(h.getLastColumn(), 1)).clearContent(); });
  const ahora = Date.now(), medianoche = new Date().setHours(0, 0, 0, 0);
  const azar = () => Math.random() * 2 - 1, nuevoId = () => Utilities.getUuid();

  function jornada(nombre, pasos) {
    const dur = Math.max(5, Math.min(90, Math.floor((ahora - medianoche) / 60000 / (pasos.length + 1)) - 1));
    const t0 = ahora - (pasos.length + 1) * dur * 60000;
    const filas = pasos.map((actividad, i) => {
      const d = new Date(t0 + i * dur * 60000), z = ZONAS_PRUEBA_DEMO[actividad] || [0, 0];
      return {id: nuevoId(), nombre: nombre, actividad: actividad, d: d,
        lat: FINCA_DEMO.lat + z[0] + azar() * 0.00012, lon: FINCA_DEMO.lon + z[1] + azar() * 0.00015, precision: 5 + Math.round(Math.random() * 7)};
    });
    const dFin = new Date(t0 + pasos.length * dur * 60000), zFin = ZONAS_PRUEBA_DEMO[FINJ_DEMO];
    filas.push({id: nuevoId(), nombre: nombre, actividad: FINJ_DEMO, d: dFin,
      lat: FINCA_DEMO.lat + zFin[0] + azar() * 0.00012, lon: FINCA_DEMO.lon + zFin[1] + azar() * 0.00015, precision: 5 + Math.round(Math.random() * 7)});
    return filas;
  }

  const registros = jornada('Operario 1', ['Inicio Jornada', 'Poda', 'Riego', 'Recolección', 'Otros'])
    .concat(jornada('Supervisor 1', ['Inicio Jornada', 'Riego', 'Recolección']));

  // Puntos GPS cada 5 minutos entre cada actividad y la siguiente de la misma persona (ninguno en Fin Jornada)
  const PASO = 5 * 60000, puntos = [];
  registros.forEach((r, i) => {
    if (r.actividad === FINJ_DEMO) return;
    const sig = registros.slice(i + 1).filter(x => x.nombre === r.nombre)[0], hasta = sig ? sig.d.getTime() : ahora;
    let dLa = 0, dLo = 0;
    for (let tp = r.d.getTime() + PASO; tp < hasta; tp += PASO) {
      dLa = Math.max(-0.0003, Math.min(0.0003, dLa + azar() * 0.00012));
      dLo = Math.max(-0.0004, Math.min(0.0004, dLo + azar() * 0.00015));
      puntos.push({id: nuevoId(), idActividad: r.id, nombre: r.nombre, actividad: r.actividad, d: new Date(tp),
        lat: r.lat + dLa, lon: r.lon + dLo, precision: 5 + Math.round(Math.random() * 7)});
    }
  });

  const DEF_INC = [
    ['Olivo', 'Operario 1', 'Olivo caído por el viento junto al camino principal.', 0.00045, -0.00050],
    ['Riego', 'Operario 1', 'Tubería de goteo rota en la línea 7, sale agua.', -0.00040, 0.00060],
    ['Vehículo/Herramienta', 'Supervisor 1', 'Se ha roto la tijera de poda, hay que sustituirla.', 0.00010, 0.00020],
    ['Acceso/Nave', 'Operario 1', 'Puerta de la nave sin cerrar bien.', -0.00052, 0.00018],
    ['Otros', 'Supervisor 1', 'Revisar el vallado de la parcela norte.', -0.00028, -0.00058]
  ];
  const incidencias = DEF_INC.map((d, i) => ({id: nuevoId(), nombre: d[1], tipo: d[0], comentario: d[2],
    d: new Date(medianoche + (9 + i) * 3600000), lat: FINCA_DEMO.lat + d[3], lon: FINCA_DEMO.lon + d[4], precision: 6}));

  const comun = x => ({ID: x.id, Empleado: x.nombre, Fecha: fechaDemo(x.d), Hora: horaDemo(x.d),
    'Día semana': Utilities.formatDate(x.d, Session.getScriptTimeZone() || 'Europe/Madrid', 'EEEE'),
    Mes: Utilities.formatDate(x.d, Session.getScriptTimeZone() || 'Europe/Madrid', 'yyyy-MM'),
    Latitud: +x.lat.toFixed(6), Longitud: +x.lon.toFixed(6), 'Precisión (m)': x.precision,
    'Ver en mapa': 'https://maps.google.com/?q=' + x.lat.toFixed(6) + ',' + x.lon.toFixed(6),
    'Fecha y hora ISO': x.d.toISOString(), 'Datos de prueba': 'Sí'});

  const filasActividad = registros.map(r => Object.assign(comun(r), {Actividad: r.actividad, Estado: r.actividad === FINJ_DEMO ? 'Cerrada' : 'Activo'}));
  const filasIncidencia = incidencias.map(x => Object.assign(comun(x), {Tipo: x.tipo, Comentario: x.comentario, Fotos: 0, 'Vídeos': 0, Audios: 0}));
  const filasPunto = puntos.map(p => ({ID: p.id, 'ID actividad': p.idActividad, Empleado: p.nombre, Actividad: p.actividad,
    Fecha: fechaDemo(p.d), Hora: horaDemo(p.d), Latitud: +p.lat.toFixed(6), Longitud: +p.lon.toFixed(6), 'Precisión (m)': p.precision,
    'Fecha y hora ISO': p.d.toISOString(), 'Datos de prueba': 'Sí'}));

  escribirFilas(libro.getSheetByName(HOJAS_DATOS[0]), filasActividad);
  escribirFilas(libro.getSheetByName(HOJAS_DATOS[1]), filasIncidencia);
  escribirFilas(libro.getSheetByName(HOJAS_DATOS[2]), filasPunto);
  return {actividades: filasActividad.length, puntos: filasPunto.length, incidencias: filasIncidencia.length};
}

// Días desde 30/12/1899 (columna «Fecha») y fracción de día (columna «Hora»): igual conversión que usa el servicio
// multiempresa al escribir, para que estas filas se vean y se sumen exactamente igual que las que manda un móvil real.
function fechaDemo(d) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000); }
function horaDemo(d) { return (d.getHours() * 60 + d.getMinutes()) / 1440; }

// Añade filas (objetos {cabecera: valor}) al final de una hoja, según sus cabeceras reales en la fila 1 (lo que no tenga
// columna se ignora, por si la plantilla reordena o añade columnas propias). A diferencia de «volcar» del servicio
// multiempresa, aquí todo es nuevo: no busca ni actualiza por ID.
function escribirFilas(hoja, filasObjeto) {
  if (!hoja || !filasObjeto.length) return;
  const ncol = hoja.getLastColumn(), cab = hoja.getRange(1, 1, 1, ncol).getValues()[0].map(String);
  const filas = filasObjeto.map(o => cab.map(c => o[c] === undefined ? '' : o[c]));
  const desde = hoja.getLastRow() + 1;
  if (hoja.getMaxRows() < desde + filas.length - 1) hoja.insertRowsAfter(hoja.getMaxRows(), desde + filas.length - 1 - hoja.getMaxRows() + 100);
  hoja.getRange(desde, 1, filas.length, ncol).setValues(filas);
  const formatos = {'Fecha': 'dd/mm/yyyy', 'Hora': 'hh:mm', 'Duración': '[h]:mm'};
  cab.forEach((c, i) => { if (formatos[c]) hoja.getRange(desde, i + 1, filas.length, 1).setNumberFormat(formatos[c]); });
}

// ---------- Personas (mismo formato que el servicio multiempresa) ----------
function leerUsuarios(libro) {
  const hoja = libro.getSheetByName(PESTANA_USUARIOS) || crearPestana(libro, PESTANA_USUARIOS, CAB_USUARIOS);
  const n = hoja.getLastRow(), ncol = Math.max(hoja.getLastColumn(), 1);
  const v = hoja.getRange(1, 1, Math.max(n, 1), ncol).getValues(), cab = v[0].map(c => String(c).trim());
  const col = {id: cab.indexOf('ID'), nombre: cab.indexOf('Nombre'), rol: cab.indexOf('Rol'), huella: cab.indexOf('Huella del token'),
    estado: cab.indexOf('Estado'), alta: cab.indexOf('Alta'), uso: cab.indexOf('Último uso'), nota: cab.indexOf('Nota')};
  if (col.id < 0 || col.nombre < 0 || col.rol < 0 || col.huella < 0 || col.estado < 0) throw new Error('La pestaña Usuarios no tiene las columnas esperadas');
  const t = (f, k) => col[k] < 0 ? '' : texto(f[col[k]]).trim();
  const lista = v.slice(1).map((f, i) => ({fila: i + 2, id: t(f, 'id'), nombre: t(f, 'nombre'), rol: t(f, 'rol').toLowerCase(),
    estado: t(f, 'estado').toLowerCase(), alta: col.alta < 0 ? '' : f[col.alta], uso: col.uso < 0 ? '' : f[col.uso], nota: t(f, 'nota')})).filter(x => x.id);
  return {hoja: hoja, col: col, lista: lista};
}

// Añade una persona con un token nuevo (en la Hoja solo su huella). Devuelve {id, token}. Si se pasa «token», se usa ese en
// vez de generar uno aleatorio (lo usa la instancia demo, cuyos códigos son cortos y fijos a propósito: ver demo.gs).
function altaUsuario(R, nombre, rol, nota, token) {
  const num = R.lista.reduce((m, x) => Math.max(m, Number((x.id.match(/^u(\d+)$/) || [])[1] || 0)), 0) + 1;
  const id = 'u' + String(num).padStart(3, '0'), fila = [];
  token = token || nuevoToken();
  fila[R.col.id] = id; fila[R.col.nombre] = nombre; fila[R.col.rol] = rol; fila[R.col.huella] = huella(token); fila[R.col.estado] = 'activo';
  if (R.col.alta >= 0) fila[R.col.alta] = new Date();
  if (R.col.nota >= 0) fila[R.col.nota] = nota || '';
  const ancho = R.hoja.getLastColumn();
  R.hoja.appendRow(Array.from({length: ancho}, (_, i) => fila[i] === undefined ? '' : fila[i]));
  if (R.col.alta >= 0) R.hoja.getRange(R.hoja.getLastRow(), R.col.alta + 1).setNumberFormat('dd/mm/yyyy');
  return {id: id, token: token};
}

// Huella SHA-256 (hexadecimal) de un token: es lo único que se guarda en la Hoja (igual que en el servicio multiempresa)
function huella(token) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token), Utilities.Charset.UTF_8)
    .map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

// Token nuevo: 43 caracteres (letras, números, - y _), unos 256 bits aleatorios (igual que en el servicio multiempresa)
function nuevoToken() {
  const semilla = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now();
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, semilla)).replace(/=+$/, '');
}

// Enlace de acceso (el mismo formato que crea el Panel web): …/alta.html#alta=CÓDIGO, con CÓDIGO = base64url del JSON
// {v:1, s: servicio, e: empresa, t: token, n: nombre, m: nombre de la empresa, r: rol}
function enlace(E, token, nombre, rol) {
  const json = JSON.stringify({v: 1, s: propiedad('servicio'), e: E.id, t: token, n: nombre, m: E.nombre, r: rol});
  const codigo = Utilities.base64EncodeWebSafe(json, Utilities.Charset.UTF_8).replace(/=+$/, '');
  return propiedad('web').replace(/\/?(index\.html)?$/, '/') + 'alta.html#alta=' + codigo;
}

function crearPestana(libro, nombre, cab) {
  const h = libro.insertSheet(nombre);
  h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
  h.setFrozenRows(1);
  return h;
}

const texto = x => x instanceof Date ? x.toISOString() : String(x === null || x === undefined ? '' : x);
