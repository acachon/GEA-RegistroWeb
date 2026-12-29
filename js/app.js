(function(){
  const G=window.GEA;
  const {
    $,el,boton,ico,plural,nuevoId,pad,hashTexto,
    VERSION,VERSION_OTRA,DIAS,DIAS_S,MESES,MESES_C,
    fechaHora,diaKey,hoyKey,diaDe,fechaCorta,hhmm,porHora,urlMapa,conPosicion,fechaRegistro,
    coma,durHHMM,cronometro,rango,sinRepetir,limpio,tamano,mmss,
    FINCA,INICIO,FIN,FINACT,PAUSAACT,MARCAS,ACT_FIJAS,MAX_DIAS,PAUSAS_MIN,
    TIPOS_SERIE,TAREAS_SERIE,TAREAS_ANT,TAREAS_ANT2,NOMBRE_ADJ,VER_ADJ,ZONAS_PRUEBA,
    telefonoLimpio,emailsValidos,tipoDeMime,extDe,aBase64,reducirFoto,
    metrosEntre,envolvente,areaM2,wav,foto,videoEj,fetchJson,
    claveAct,iconoAct,iconoInc,
    mediaMem,media,nativo,BG,NOTIF,FS,SHARE,segNativo,compartirArchivos,
    ICONOS,ICONO_OTRO,iconoDe,crearPin,PALETA_INC,crearPinInc,divIcon,globo,enlaceMaps
  }=G;
  // Cualquier error inesperado se muestra en un aviso con su texto, para poder comunicarlo
  window.addEventListener('error',e=>{try{aviso('Error en la App',String(e.message||e.error||'desconocido').slice(0,140),{err:true,ms:8000})}catch(x){}});
  window.addEventListener('unhandledrejection',e=>{try{aviso('Error en la App',String((e.reason&&e.reason.message)||e.reason||'desconocido').slice(0,140),{err:true,ms:8000})}catch(x){}});

  /* ---------- Plantillas: Actividad e Incidencias comparten el mismo listado; las tres listas de Configuración, el mismo editor ---------- */
  document.querySelectorAll('[data-listado]').forEach(d=>{
    const s=d.dataset.listado, chk=(id,txt,small)=>`<label class="chk"><input type="checkbox" id="${id}${s}" checked>${txt} <small${small?'':` class="dest${txt==='WhatsApp'?'Tel':'Mail'}"`}>${small||''}</small></label>`;
    const fija=d.hasAttribute('data-compacta'); // listado fijo (no desplegable) y sin botón (i); su nota del mapa y su estado van a la vista
    d.outerHTML=`<details class="desp${fija?' fija':''}" id="detList${s}" open>
      <summary>${d.dataset.titulo} <span id="contador${s}">0</span>${fija?`<span class="diasel" id="tituloDia${s}">Hoy</span>`:` <button type="button" class="infobtn" data-info="infoList${s}">i</button>`}</summary>
      <div class="cuerpo">
        ${fija?`<p class="hint" id="mapaNota${s}" hidden></p><p class="status" id="statusList${s}" role="status" aria-live="polite"></p>`
        :`<div class="infobox" id="infoList${s}" hidden><p class="hint" id="mapaNota${s}" hidden></p><p class="status" id="statusList${s}" role="status" aria-live="polite"></p><p class="hint infovacio">Sin novedades por ahora.</p></div>`}
        <div class="sub">
          <div class="sechead">${fija?`<div class="usu"><button type="button" class="mini usubtn" id="btnUsu${s}" aria-haspopup="true" aria-expanded="false" aria-controls="usuPanel${s}">Filtros</button><div class="usupanel" id="usuPanel${s}" role="group" aria-label="Filtros" hidden></div></div>`:`<h3 id="tituloDia${s}">Hoy</h3>`}
            <div class="calbtns"><button type="button" class="mini calbtn" id="btnCal${s}" aria-expanded="false" aria-controls="calBox${s}">${ico('cal',16)}Calendario</button></div></div>
          <div class="calbox" id="calBox${s}" hidden>
            <div class="calhead"><button type="button" class="calnav" id="mesAnt${s}" aria-label="Mes anterior">‹</button><h2 id="mesLbl${s}" aria-live="polite"></h2><button type="button" class="calnav" id="mesSig${s}" aria-label="Mes siguiente">›</button></div>
            <div class="calrango"><button type="button" class="mini" id="btnRango${s}" aria-pressed="false">Elegir periodo</button><small class="hint" id="rangoHint${s}" hidden></small></div>
            <div class="cal" id="cal${s}"></div>
            <button type="button" class="mini" id="btnHoy${s}" style="display:block;margin:10px 0 0 auto" hidden>Volver a hoy</button>
          </div>
          ${d.hasAttribute('data-compacta')?
          // Estilo de Registro e Incidencia: herramientas con iconos y, al compartir, botones Cancelar / Email / WhatsApp
          `<div class="lhead lfil"><div class="filtros" role="group" aria-label="Qué mostrar en el listado">
            <button type="button" class="ftag" id="filtroAct${s}" aria-pressed="true">Actividades</button>
            <button type="button" class="ftag" id="filtroInc${s}" aria-pressed="true">Incidencias</button>
            <button type="button" class="ftag" id="filtroAhora${s}" aria-pressed="false" title="Última posición de los operarios con la jornada activa" hidden>Ahora</button></div><div class="lherr">
            <button type="button" class="ib" id="btnTodos${s}" aria-label="Seleccionar todo" title="Seleccionar todo">${ico('selall')}</button>
            <button type="button" class="ib" id="btnCompartir${s}" aria-label="Compartir los marcados" title="Compartir">${ico('share')}</button>
            <button type="button" class="ib peligro" id="btnBorrar${s}" aria-label="Eliminar los marcados" title="Eliminar">${ico('trash')}</button></div></div>
          <div class="envio" id="shareBox${s}" hidden><h3 id="shareTxt${s}">Enviar los marcados</h3>
            <div class="jbotones envbtn">
              <button class="cta fin cancelar" id="btnShNo${s}" type="button">${ico('x',26)}<span>Cancelar</span></button>
              <button class="cta mail" id="btnShMail${s}" type="button">${ico('mail',26)}<span>Email</span></button>
              <button class="cta wa" id="btnShWa${s}" type="button">${ico('wa',26)}<span>WhatsApp</span></button></div></div>`
          :`<div class="barra">
            <div class="barraizq"><button type="button" class="mini" id="btnTodos${s}">Selecciona Todo</button><button type="button" class="btn danger ico" id="btnBorrar${s}">${ico('trash')}Eliminar</button></div>
            <button type="button" class="btn ico cta" id="btnCompartir${s}">${ico('share')}Compartir</button>
          </div>
          <div class="confirmbox share" id="shareBox${s}" hidden><span id="shareTxt${s}"></span>${chk('shWa','WhatsApp')}${chk('shMail','Email')}${d.hasAttribute('data-adjuntos')?chk('shAdj','Con fotos, vídeos y audios','(menú de compartir del móvil)'):''}
            <button type="button" class="btn sec" id="btnShNo${s}">Cancelar</button><button type="button" class="btn" id="btnShOk${s}">Confirmar</button></div>`}
          <div class="vista" role="group" aria-label="Modo de vista"><button type="button" id="vistaLista${s}" aria-pressed="true">Listado</button><button type="button" id="vistaMapa${s}" aria-pressed="false">Mapa</button></div>
          <ol id="lista${s}"${d.hasAttribute('data-compacta')?' class="resumenact"':''}></ol>
          <div class="mapa" id="mapa${s}" hidden></div>
          <ul class="leyenda" id="leyenda${s}" hidden></ul>
          <p class="empty" id="vacioLista${s}"></p>
        </div>
      </div></details>`;
  });
  document.querySelectorAll('[data-lista]').forEach(d=>{
    const k=d.dataset.lista;
    d.outerHTML=`<details class="desp" id="det${k[0].toUpperCase()+k.slice(1)}">
      <summary>${d.dataset.titulo} <button type="button" class="infobtn" data-info="info_${k}">i</button></summary>
      <div class="cuerpo"><div class="infobox" id="info_${k}" hidden>${d.dataset.info.split('|').map(t=>`<p class="hint">${t}</p>`).join('')}</div>
        <ul class="tiposed" id="${k}Lista"></ul>
        <div class="tiposbtn"><button type="button" class="mini" id="${k}Anadir">Añadir</button><button type="button" class="mini" id="${k}Restaurar">Restaurar</button></div></div></details>`;
  });

  // Tema elegido en Configuración (Automático sigue el modo del móvil)
  const KEY_TEMA='gea_tema';
  function ponerTema(t){
    const raiz=document.documentElement;
    if(t==='claro')raiz.dataset.theme='light';else if(t==='oscuro')raiz.dataset.theme='dark';else delete raiz.dataset.theme;
    document.querySelectorAll('.tema button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tema===t));
  }
  ponerTema((()=>{try{return JSON.parse(localStorage.getItem(KEY_TEMA))||'auto'}catch(e){return 'auto'}})());
  document.querySelectorAll('.tema button').forEach(b=>b.addEventListener('click',()=>{try{localStorage.setItem(KEY_TEMA,JSON.stringify(b.dataset.tema))}catch(e){}ponerTema(b.dataset.tema)}));

  const KEY_REG='gea_registros', KEY_NOM='gea_nombre', KEY_TEL='gea_telefono', KEY_MAIL='gea_email',
    KEY_CAPA='gea_capa_mapa2', KEY_PTS='gea_puntos', KEY_INC='gea_incidencias', KEY_PAUSA='gea_pausa_gps', KEY_PAUSA_ACT='gea_pausa_actividad',
    KEY_TIPOS='gea_tipos_incidencia', KEY_TAREAS='gea_tipos_actividad';
  let limpiando=false;
  const store={
    get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},
    set(k,v){
      const s=JSON.stringify(v);
      try{localStorage.setItem(k,s);return true}
      catch(e){
        if(!limpiando&&k!==KEY_PTS&&typeof limpiarMovil==='function'&&limpiarMovil(true)){
          try{localStorage.setItem(k,s);return true}catch(e2){}
        }
        if(typeof aviso==='function')aviso('Memoria del móvil llena','No se pudieron guardar los últimos cambios. Sincroniza con el fichero central para liberar espacio.',{err:true,ms:8000});
        return false;
      }
    }
  };
  let registros=store.get(KEY_REG,[]);
  let cambiado=false;
  registros.forEach(r=>{if(!r.id){r.id=nuevoId();cambiado=true}});
  if(cambiado)store.set(KEY_REG,registros);

  // Datos de ejemplo automáticos desactivados en producción (se cargan bajo demanda con «Datos de prueba»)
  const MOSTRAR_EJEMPLOS=false;
  const EJEMPLOS_ACTIVOS=MOSTRAR_EJEMPLOS&&!(store.get('gea_acceso',null)||{}).token;
  let listo=false; // la página terminó de arrancar
  // Aleatorio con semilla: los mismos datos de ejemplo en cada recarga
  const azarDe=semilla=>()=>{semilla|=0;semilla=semilla+0x6D2B79F5|0;let t=Math.imul(semilla^semilla>>>15,1|semilla);
    t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const base=new Date(), dia=(n,h,m)=>new Date(base.getFullYear(),base.getMonth(),base.getDate()+n,h,m);
  const empleadoEj=store.get(KEY_NOM,'')||'Operario';
  if(EJEMPLOS_ACTIVOS){
    // Una jornada completa: Inicio Jornada, entre 2 y 5 tareas y Fin Jornada, todo a menos de 200 m de un centro junto a la finca
    function jornadaEjemplo(n){
      const d0=dia(n,0,0), azar=azarDe(d0.getFullYear()*1000+d0.getMonth()*40+d0.getDate());
      const entre=(a,b)=>a+azar()*(b-a);
      const cLat=FINCA.lat+entre(-0.0005,0.0005), cLon=FINCA.lon+entre(-0.0005,0.0005);
      const inicio=Math.round(entre(7*60+40,8*60+20)), fin=Math.round(entre(15*60,16*60+30));
      const nTareas=2+Math.floor(azar()*4);
      // Horas de las tareas: huecos al azar entre registros, de al menos 15 min cada uno
      const pesos=Array.from({length:nTareas+1},()=>0.3+azar()), sumaP=pesos.reduce((s,p)=>s+p,0);
      const libre=fin-inicio-15*(nTareas+1);
      let tAc=inicio;
      const horas=pesos.slice(0,-1).map(p=>(tAc+=15+Math.round(p/sumaP*libre)));
      const acts=[INICIO,...horas.map(()=>['Poda','Riego','Recolección','Otros'][Math.floor(azar()*4)]),FIN];
      return [inicio,...horas,fin].map((min,i)=>[empleadoEj,cLat+entre(-0.0006,0.0006),cLon+entre(-0.0008,0.0008),
        Math.round(entre(4,12)),dia(n,Math.floor(min/60),min%60),acts[i]]);
    }
    // Días anteriores: siempre. Hoy: solo si aún no hay registros reales hoy, para no mezclar duraciones.
    const semana=[-6,-5,-3,-2,-1].flatMap(jornadaEjemplo);
    const hayRealHoy=registros.some(r=>diaDe(r)===diaKey(base));
    const deHoy=hayRealHoy?[]:[
      [empleadoEj,FINCA.lat+0.000018,FINCA.lon+0.000021,6,dia(0,8,2),INICIO],
      [empleadoEj,FINCA.lat+0.000378,FINCA.lon-0.000529,8,dia(0,10,31),'Poda'],
      [empleadoEj,FINCA.lat-0.000011,FINCA.lon-0.000034,5,dia(0,13,47),'Riego'],
      [empleadoEj,FINCA.lat-0.000302,FINCA.lon+0.000381,5,dia(0,16,20),FIN]
    ].filter(x=>x[4]<base);
    const ejemplos=[...semana,...deHoy]
      .map(([n,la,lo,p,d,act])=>({id:nuevoId(),nombre:n,actividad:act,fechaHora:fechaHora(d),iso:d.toISOString(),lat:la,lon:lo,precision:p,ejemplo:true}));
    registros=[...registros,...ejemplos].sort(porHora);
  }
  // Puntos GPS tomados durante la jornada (cada 1 min por defecto, se cambia en Configuración); cada uno lleva el id
  // del registro de la actividad en curso (registroId)
  let puntos=store.get(KEY_PTS,[]);
  // Los puntos se quedan en el móvil (para ver en el mapa los recorridos de días anteriores) hasta que la memoria del
  // navegador se acerca a su límite: entonces se borran los más antiguos que ya están en el fichero central (limpiarMovil).
  const guardarPuntos=()=>{
    const escribir=()=>localStorage.setItem(KEY_PTS,JSON.stringify(puntos.filter(p=>!p.ejemplo&&!p.central)));
    try{escribir();if(!limpiando&&typeof limpiarMovil==='function')limpiarMovil()}
    catch(e){
      if(!limpiando&&typeof limpiarMovil==='function'&&limpiarMovil(true))return;
      if(typeof aviso==='function')aviso('Memoria del móvil llena','Sincroniza con el fichero central para liberar espacio',{err:true,ms:8000});
    }
  };
  if(EJEMPLOS_ACTIVOS){
    // Puntos de ejemplo cada 5 minutos de cada actividad de ejemplo, hasta la siguiente del mismo día (o hasta ahora):
    // paseo al azar que no se aleja más de ≈35 m del punto donde se registró
    const PASO=5*60000, ahoraT=Date.now();
    const ejs=registros.filter(r=>r.ejemplo);
    ejs.forEach((r,i)=>{
      if(r.actividad===FIN)return;
      const sig=ejs[i+1], t0=new Date(r.iso).getTime();
      const hasta=Math.min(sig&&diaDe(sig)===diaDe(r)?new Date(sig.iso).getTime():ahoraT,ahoraT);
      const azar=azarDe(Math.floor(t0/60000));
      let dLat=0,dLon=0;
      for(let tp=t0+PASO;tp<hasta;tp+=PASO){
        dLat=Math.max(-0.0003,Math.min(0.0003,dLat+(azar()*2-1)*0.00008));
        dLon=Math.max(-0.0004,Math.min(0.0004,dLon+(azar()*2-1)*0.0001));
        const d=new Date(tp);
        puntos.push({id:nuevoId(),registroId:r.id,nombre:r.nombre,actividad:r.actividad,fechaHora:fechaHora(d),iso:d.toISOString(),
          lat:r.lat+dLat,lon:r.lon+dLon,precision:Math.round(4+azar()*10),ejemplo:true});
      }
    });
  }
  // Puntos de cada registro, con un índice que se rehace solo cuando cambia la lista de puntos
  let idxPts=null, idxRef=null, idxN=-1;
  const puntosDe=r=>{
    if(idxRef!==puntos||idxN!==puntos.length){idxPts=new Map();puntos.forEach(p=>{const a=idxPts.get(p.registroId);a?a.push(p):idxPts.set(p.registroId,[p])});idxRef=puntos;idxN=puntos.length}
    return idxPts.get(r.id)||[];
  };
  // Al guardar registros se quitan los puntos cuyo registro ya no existe
  function guardarRegistros(){
    store.set(KEY_REG,registros.filter(r=>!r.ejemplo&&!r.central));
    const ids=new Set(registros.map(r=>r.id)), antes=puntos.length;
    puntos=puntos.filter(p=>ids.has(p.registroId));
    if(puntos.length!==antes)guardarPuntos();
  }

  /* ---------- Incidencias: datos ---------- */
  // Cada incidencia: {id,nombre,tipo,comentario,fechaHora,iso,lat,lon,precision,error?,adjuntos:[{id,tipo,mime,nombre,size,dur?}]}.
  // Los datos van en localStorage; los archivos (fotos, vídeos, audios) en IndexedDB (js/media.js).
  let incidencias=store.get(KEY_INC,[]);
  const guardarIncidencias=()=>store.set(KEY_INC,incidencias.filter(x=>!x.ejemplo&&!x.central));
  if(EJEMPLOS_ACTIVOS){
    // Incidencias de ejemplo junto a la finca, con una foto y un audio generados aquí mismo (no se guardan)
    const hayRealHoy=registros.some(r=>!r.ejemplo&&diaDe(r)===diaKey(base))||incidencias.some(x=>!x.ejemplo&&diaDe(x)===diaKey(base));
    [
      [-4,11,20,'Producto','Quedan solo 3 sacos de abono en la nave, hay que reponer.',-0.00020,-0.00045,6,[]],
      [-3,9,35,'Riego','Fuga en un gotero de la línea 4, se encharca el pie del olivo.',0.00041,0.00052,7,[]],
      [-2,10,48,'Olivo','Olivo partido por el viento, bloquea el camino de la parcela norte.',-0.00033,-0.00061,5,['foto']],
      [-1,12,15,'Vehículo/Herramienta','La tijera eléctrica de poda no carga. Dejo nota de voz.',0.00012,0.00071,9,['audio']],
      [0,9,30,'Acceso/Nave','Puerta de acceso desde la carretera sin cerrar bien.',-0.00052,0.00018,6,['foto','audio']]
    ].filter(x=>dia(x[0],x[1],x[2])<base&&!(x[0]===0&&hayRealHoy)).forEach(([n,h,m,tipo,comentario,dLat,dLon,prec,adj])=>{
      const d=dia(n,h,m);
      incidencias.push({id:nuevoId(),nombre:empleadoEj,tipo,comentario,fechaHora:fechaHora(d),iso:d.toISOString(),
        lat:FINCA.lat+dLat,lon:FINCA.lon+dLon,precision:prec,ejemplo:true,
        adjuntos:adj.map(t=>({id:'ej_'+t+'_'+n,tipo:t,mime:t==='foto'?'image/jpeg':'audio/wav',nombre:t==='foto'?'foto_ejemplo.jpg':'audio_ejemplo.wav',size:0,dur:t==='audio'?3:undefined}))});
    });
    incidencias.sort(porHora);
    incidencias.filter(x=>x.ejemplo).forEach(x=>x.adjuntos.forEach(a=>{
      if(a.tipo==='audio'){const b=wav(3,a.id.endsWith('_0')?520:440);mediaMem.set(a.id,b);a.size=b.size}
      else foto(`Foto de ejemplo · ${x.tipo}`).then(b=>{if(b){mediaMem.set(a.id,b);a.size=b.size;if(listo)pintarIncidencias()}});
    }));
  }

  // Acceso de este móvil: cada persona tiene su propio token, ligado a su empresa (tenant) y con un rol. Llega con el enlace o
  // código de acceso que da el administrador. El nombre y el rol los dice el fichero central (petición «yo»), no se escriben aquí.
  // {url, tenant, token, id, nombre, rol, empresa, estado:'activo'|'revocado'}. La App no lleva ninguna clave dentro.
  const KEY_ACCESO='gea_acceso', KEY_SYNC='gea_sync';
  let acceso=Object.assign({},store.get(KEY_ACCESO,null)||{});
  // Las claves compartidas de antes ya no sirven: se borran del móvil
  ['gea_sync_clave','gea_sync_clave_lec','gea_sync_url'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
  const conAcceso=()=>!!(acceso.tenant&&acceso.token&&acceso.estado!=='revocado');
  const VEN_TODO=['supervisor','administrador'];
  const puedeVerTodo=()=>conAcceso()&&VEN_TODO.includes(acceso.rol); // pestaña Supervisor y lectura de todos
  const ROL_TXT={operario:'Operario',supervisor:'Supervisor',administrador:'Administrador'};
  // Sin destinatarios fijos por defecto: se configuran en cada móvil. El nombre es el del acceso.
  let cfg={nombre:acceso.nombre||'',tel:store.get(KEY_TEL,''),mail:store.get(KEY_MAIL,'')};
  // Fichero central: servicio multiempresa (la dirección llega también en el enlace de acceso) y lo ya enviado (para no
  // reenviar ni duplicar). Rama rediseno-seguridad: implementación DE PRUEBA; en el Bloque 6 pasa a la de producción.
  const SYNC_URL_SERIE='https://script.google.com/macros/s/AKfycbz3YRbhk6SIJWvT7Qsw-lnP_JlAUFna7l8uS1ijB2n2hDZOB7jg2BIotIWWFXAFyWJN/exec';
  const sync={url:acceso.url||SYNC_URL_SERIE,hecho:Object.assign({act:{},inc:{},pts:{},adj:{}},store.get(KEY_SYNC,{}))};
  // Migración única: compacta las firmas antiguas (JSON completo) a hash corto para ahorrar localStorage sin reenviar nada
  (()=>{
    let mig=false;
    ['act','inc'].forEach(k=>{const m=sync.hecho[k];if(!m)return;Object.keys(m).forEach(id=>{const v=m[id];if(typeof v==='string'&&v.startsWith('{')){m[id]=hashTexto(v);mig=true}})});
    if(mig)store.set(KEY_SYNC,sync.hecho);
  })();
  // Enlace de acceso: …/#alta=CÓDIGO (va tras «#», así no llega a ningún servidor ni queda en sus registros). El código se
  // procesa al terminar de arrancar (activar) y se quita de la dirección. Los enlaces antiguos con ?clave=… ya no
  // valen: se quitan de la dirección sin guardar nada.
  let codigoEnlace='';
  (()=>{try{
    const m=location.hash.match(/[#&]alta=([^&]+)/);if(m)codigoEnlace=decodeURIComponent(m[1]);
    const q=new URLSearchParams(location.search), viejos=['servicio','clave','clavelectura','nombre'].some(k=>q.has(k));
    if(m||viejos)history.replaceState(null,'',location.pathname+(viejos?'':location.search));
  }catch(e){}})();
  // Direcciones retiradas del servicio (ya no existen): si el móvil guardó una, se olvida y vale la de serie
  const SYNC_RETIRADAS=['AKfycbxQAaU7u7FpRTmCC81dQ8Un6UoWvh1o9x_qtkixPX6o35IMhniYSnMiPZEbFGGMccbOPw','AKfycbwyxG9hLAvFaBGn_bjbZK-2vN-N8m_93iphLB91ertYT56SY0TQI_wEXtFVBdE4BP8o4Q'];
  if(SYNC_RETIRADAS.some(id=>sync.url.includes('/'+id+'/')))sync.url=SYNC_URL_SERIE;
  // Toma de puntos GPS: cada cuántos segundos (Configuración). El margen evita perder una toma por unos segundos de retraso.
  const KEY_GPS_INT='gea_gps_intervalo', INTERVALOS=[30,60,120,300];
  let intervaloSeg=INTERVALOS.includes(store.get(KEY_GPS_INT,60))?store.get(KEY_GPS_INT,60):60;
  const intervaloMs=()=>intervaloSeg*1000, umbralMs=()=>intervaloSeg*1000-Math.min(20000,intervaloSeg*300);
  const textoIntervalo=()=>intervaloSeg<60?`${intervaloSeg} s`:`${intervaloSeg/60} min`;
  let pausaAct=null; // pausa de la actividad {regId,hasta,min,actividad}: ver pausarActividad
  let pausa=null; // {regId,hasta,min}: la toma de coordenadas de esa actividad está en pausa hasta ese momento

  /* ---------- Pestañas ---------- */
  const PESTANAS={registro:['tabRegistro','panelRegistro'],incid:['tabIncid','panelIncid'],reg:['tabReg','panelReg'],cfg:['tabCfg','panelCfg']};
  // pestanaAntes: la última pestaña que no era Configuración, para volver a ella al pulsar otra vez el engranaje
  let pestana='registro', pestanaAntes='registro';
  function abrir(tab){
    if(tab==='reg'&&!puedeVerTodo())tab='registro'; // la pestaña Supervisor es solo de supervisor y administrador
    if(pestana!=='cfg')pestanaAntes=pestana;
    pestana=tab;
    // Configuración es el engranaje de la cabecera (aria-pressed); el resto son pestañas (aria-selected)
    Object.entries(PESTANAS).forEach(([k,[t,p]])=>{$(t).setAttribute(k==='cfg'?'aria-pressed':'aria-selected',k===tab);$(p).hidden=k!==tab});
    if(tab==='cfg'){editores.forEach(e=>e.pintar());$('gpsIntervalo').value=intervaloSeg;$('telefono').value=cfg.tel;$('email').value=cfg.mail;$('cfgStatus').textContent='';
      ['telefono','email','accCodigo'].forEach(id=>$(id).classList.remove('bad'));pintarAcceso()}
    // Ayuda de ubicación: en la pestaña activa (Registro, Supervisor o Incidencia)
    if(tab==='registro'){$('panelRegistro').appendChild($('avisosJornada'));pintarJornada()}
    if(tab==='reg'){$('panelReg').prepend($('avisosJornada'));pintarListado()}
    // Pestaña Incidencia: el aviso de ubicación se muestra bajo su tarjeta y la barra del carrusel se mide ya visible
    if(tab==='incid'){$('secInc').after($('avisosJornada'));pintarNuevaInc();barraCarruselInc();pintarListadoInc()}
    window.scrollTo(0,0);
  }
  // Exige que el móvil esté activado (con su acceso, que da el nombre) antes de crear registros o incidencias reales
  function asegurarEmpleado(){
    if(cfg.nombre&&acceso.token)return true;
    abrir('cfg');$('accCodigo').classList.add('bad');$('accCodigo').focus();
    avisar('accEstado','Activa este móvil con tu enlace o código de acceso antes de registrar.','err');
    return false;
  }
  Object.entries(PESTANAS).forEach(([k,[t]])=>$(t).addEventListener('click',()=>abrir(k==='cfg'&&pestana==='cfg'?pestanaAntes:k)));

  /* ---------- Configuración ---------- */
  const leerLista=(k,serie)=>{const t=store.get(k,null);return Array.isArray(t)&&t.length?t:serie.slice()};
  let tiposInc=leerLista(KEY_TIPOS,TIPOS_SERIE), tareasAct=leerLista(KEY_TAREAS,TAREAS_SERIE);
  if(tareasAct.join()===TAREAS_ANT.join()||tareasAct.join()===TAREAS_ANT2.join()){tareasAct=TAREAS_SERIE.slice();store.set(KEY_TAREAS,tareasAct)} // la lista antigua se sustituye por la nueva
  // Editor de una lista: filas con campo de texto y ✕, «Añadir» y «Restaurar». valores() devuelve la lista sin vacíos ni repetidos.
  function editorLista(k,serie,actual,reservados=[],numerico=false){
    const ul=$(k+'Lista');
    const fila=valor=>{
      const li=el('li'), i=el('input');i.type='text';i.value=valor;i.maxLength=40;i.placeholder=numerico?'Minutos':'Nombre';
      i.setAttribute('aria-label',numerico?'Minutos de pausa':'Nombre de la opción');if(numerico)i.inputMode='numeric';
      const q=boton('quitar','✕');q.setAttribute('aria-label','Quitar esta opción');q.addEventListener('click',()=>li.remove());
      li.append(i,q);ul.appendChild(li);return i;
    };
    const pintar=lista=>{ul.textContent='';lista.forEach(fila)};
    $(k+'Anadir').addEventListener('click',()=>fila('').focus());
    $(k+'Restaurar').addEventListener('click',()=>pintar(serie));
    const valores=()=>{
      const vistos=new Set(reservados.map(v=>v.toLowerCase()));
      return [...ul.querySelectorAll('input')].map(i=>i.value.trim()).filter(v=>v&&!vistos.has(v.toLowerCase())&&vistos.add(v.toLowerCase()));
    };
    return {pintar:()=>pintar(actual()),valores};
  }
  const edTipos=editorLista('tipos',TIPOS_SERIE,()=>tiposInc);
  const edTareas=editorLista('tareas',TAREAS_SERIE,()=>tareasAct,ACT_FIJAS);
  const editores=[edTipos,edTareas];

  $('btnGuardarCfg').addEventListener('click',()=>{
    const nombre=cfg.nombre, tel=$('telefono').value.trim(), mail=$('email').value.trim();
    const telOk=!tel||telefonoLimpio(tel).length>=10, mailOk=!mail||emailsValidos(mail);
    $('telefono').classList.toggle('bad',!telOk);$('email').classList.toggle('bad',!mailOk);
    const s=$('cfgStatus'), mal=t=>{s.className='status err';s.textContent=t};
    const tipos=edTipos.valores(), tareas=edTareas.valores();
    if(!telOk)return mal('El teléfono no es válido.');
    if(!mailOk)return mal('Revisa el email: debe tener la forma nombre@dominio.com.');
    if(!tipos.length)return mal('Debe haber al menos un tipo de incidencia.');
    if(!tareas.length)return mal('Debe haber al menos una actividad además de Inicio y Fin Jornada.');
    tiposInc=tipos;store.set(KEY_TIPOS,tipos);construirCarruselInc();
    tareasAct=tareas;store.set(KEY_TAREAS,tareas);construirCarrusel();
    editores.forEach(e=>e.pintar());
    const nuevoInt=+$('gpsIntervalo').value;
    if(nuevoInt!==intervaloSeg){intervaloSeg=nuevoInt;store.set(KEY_GPS_INT,nuevoInt);detenerSeguimiento()} // arranca de nuevo con el intervalo nuevo
    cfg={nombre,tel,mail};store.set(KEY_TEL,tel);store.set(KEY_MAIL,mail);
    pintarEmpleado();pintarTodo();actualizarSeguimiento();pintarIncidencias();
    s.className='status ok';s.textContent='Configuración guardada.';
  });
  // El empleado de este móvil (y su empresa) se muestra como subtítulo de la cabecera
  const pintarEmpleado=()=>{$('empleadoSub').textContent=cfg.nombre?cfg.nombre+(acceso.empresa?' · '+acceso.empresa:''):'Sin activar'};

  /* ---------- Acceso de este móvil (empresa + token personal) ---------- */
  // El código de acceso es base64url de {"v":1,"s":URL del servicio,"e":empresa,"t":token}. Se acepta el enlace entero
  // (…#alta=CÓDIGO), el código solo o, para pruebas, un texto «empresa:token» (con la dirección de serie).
  function leerCodigo(txt){
    txt=String(txt||'').trim();
    const m=txt.match(/[#?&]alta=([^&\s]+)/);if(m)txt=decodeURIComponent(m[1]);
    const simple=txt.match(/^([a-z0-9][a-z0-9-]{1,39}):([A-Za-z0-9_-]{20,200})$/);
    if(simple)return {url:SYNC_URL_SERIE,tenant:simple[1],token:simple[2]};
    try{
      const b=txt.replace(/-/g,'+').replace(/_/g,'/'), j=JSON.parse(decodeURIComponent(escape(atob(b+'==='.slice((b.length+3)%4)))));
      if(j&&j.e&&j.t&&(!j.s||/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(j.s)))return {url:j.s||SYNC_URL_SERIE,tenant:String(j.e),token:String(j.t)};
    }catch(e){}
    return null;
  }
  const pedirServicio=(a,datos,timeoutMs=45000)=>fetchJson(a.url,Object.assign({tenant:a.tenant,token:a.token},datos),timeoutMs);
  // Errores del servicio que significan que este acceso ya no vale
  const sinAccesoErr=m=>/Acceso revocado|Token no válido|Empresa desconocida|Empresa no disponible/.test(String(m||''));
  function guardarAcceso(){store.set(KEY_ACCESO,acceso)}
  function marcarSinAcceso(msg){
    if(!acceso.token)return;
    acceso.estado='revocado';acceso.error=String(msg||'');guardarAcceso();
    mostrarActualizar();pintarAcceso();
  }
  function pintarAcceso(){
    $('accEmpresa').textContent=acceso.empresa||'—';$('accNombre').textContent=acceso.nombre||'—';$('accRol').textContent=ROL_TXT[acceso.rol]||'—';
    const activo=conAcceso();
    $('btnComprobarAcc').hidden=$('btnQuitarAcc').hidden=!acceso.token;
    $('btnActivar').textContent=acceso.token?'Activar otro acceso':'Activar este móvil';
    if(!acceso.token)avisar('accEstado','Este móvil no está activado: pega el enlace o el código de acceso que te ha dado el administrador.','err');
    else if(!activo)avisar('accEstado',`Este acceso ya no vale (${acceso.error||'revocado'}). Pide al administrador un enlace nuevo; lo registrado sigue en el móvil.`,'err');
    else avisar('accEstado','Móvil activado.','ok');
    $('syncResumen').textContent=activo?`Se envía al fichero central de ${acceso.empresa||acceso.tenant}, a nombre de ${acceso.nombre}.`
      :'Sin acceso activo no se puede enviar al fichero central: lo registrado se queda en el móvil.';
  }
  // Activa un acceso: pregunta al fichero central quién es (nombre, rol y empresa) y, si responde bien, lo guarda
  async function activar(texto){
    const a=leerCodigo(texto);
    if(!a){$('accCodigo').classList.add('bad');avisar('accEstado','El enlace o código no es válido: cópialo entero.','err');return false}
    if(!navigator.onLine){avisar('accEstado','Sin conexión: hace falta cobertura para activar el acceso.','err');return false}
    avisar('accEstado','Comprobando el acceso…','');
    let j;
    try{j=await pedirServicio(a,{tipo:'yo'},30000)}
    catch(e){avisar('accEstado','No se pudo activar: '+String(e.message||e).replace(/^Failed to fetch$/,'sin conexión con el servicio'),'err');return false}
    // Otra persona en un móvil con cosas sin enviar: primero hay que sincronizar (si no, irían a nombre de la nueva)
    let pend=0;try{const p=pendientes();pend=p.act.length+p.inc.length+p.pts.length+p.adj.length}catch(e){}
    if(acceso.id&&(acceso.id!==j.id||acceso.tenant!==a.tenant)&&pend){
      avisar('accEstado',`Hay ${pend} ${plural(pend,'elemento')} de ${acceso.nombre} sin enviar. Sincroniza antes de activar el acceso de otra persona.`,'err');return false}
    const antes=cfg.nombre;
    acceso={url:a.url,tenant:a.tenant,token:a.token,id:j.id,nombre:j.nombre,rol:j.rol,empresa:j.empresa,estado:'activo'};
    guardarAcceso();sync.url=a.url;
    // Lo registrado en este móvil y aún NO enviado pasa a llevar el nombre del acceso (el fichero central lo pondría de todos
    // modos). Lo ya enviado se queda como está: es de quien lo envió y, si cambiara, se reenviaría y el fichero lo rechazaría.
    if(antes!==j.nombre)[[registros,'act'],[puntos,'pts'],[incidencias,'inc']].forEach(([l,k])=>l.forEach(x=>{if(!x.central&&!sync.hecho[k][x.id])x.nombre=j.nombre}));
    cfg.nombre=j.nombre;store.set(KEY_NOM,j.nombre);
    guardarRegistros();guardarIncidencias();guardarPuntos();
    if(!puedeVerTodo())quitarCentral();
    $('accCodigo').value='';$('accCodigo').classList.remove('bad');
    mostrarActualizar();pintarEmpleado();pintarAcceso();pintarTodo();actualizarSeguimiento();pintarIncidencias();actualizarPendientes();
    aviso('Móvil activado',`${j.nombre} · ${ROL_TXT[j.rol]||j.rol} · ${j.empresa}`);
    return true;
  }
  // Comprueba en el fichero central que el acceso sigue valiendo y si ha cambiado el rol o el nombre (al abrir la App y con el botón)
  async function comprobarAcceso(manual){
    if(!acceso.token||!navigator.onLine)return;
    try{
      const j=await pedirServicio(acceso,{tipo:'yo'},20000);
      const cambia=j.rol!==acceso.rol||j.nombre!==acceso.nombre||acceso.estado!=='activo';
      Object.assign(acceso,{id:j.id,nombre:j.nombre,rol:j.rol,empresa:j.empresa,estado:'activo',error:''});guardarAcceso();
      if(cambia){cfg.nombre=j.nombre;store.set(KEY_NOM,j.nombre);if(!puedeVerTodo())quitarCentral();mostrarActualizar();pintarEmpleado();pintarTodo();pintarIncidencias()}
      pintarAcceso();if(manual)aviso('Acceso correcto',`${j.nombre} · ${ROL_TXT[j.rol]||j.rol} · ${j.empresa}`);
    }catch(e){
      if(sinAccesoErr(e.message)){marcarSinAcceso(e.message);aviso('Acceso no válido',e.message+'. Pide al administrador un enlace nuevo.',{err:true,ms:8000})}
      else if(manual)aviso('No se pudo comprobar el acceso',String(e.message||e),{err:true});
    }
  }
  $('btnActivar').addEventListener('click',()=>activar($('accCodigo').value));
  $('btnComprobarAcc').addEventListener('click',()=>comprobarAcceso(true));
  $('btnQuitarAcc').addEventListener('click',()=>{
    let pend=0;try{const p=pendientes();pend=p.act.length+p.inc.length+p.pts.length+p.adj.length}catch(e){}
    if(pend&&!confirm(`Hay ${pend} ${plural(pend,'elemento')} sin enviar. Si quitas el acceso no se podrán enviar hasta activar uno. ¿Quitarlo igualmente?`))return;
    acceso={};store.set(KEY_ACCESO,null);cfg.nombre='';store.set(KEY_NOM,'');
    quitarCentral();mostrarActualizar();pintarEmpleado();pintarAcceso();
    aviso('Acceso quitado de este móvil',null);
  });

  /* ---------- Tipo de actividad ---------- */
  const actividades=()=>[...ACT_FIJAS,...tareasAct];

  // Cada segundo: los datos en vivo y el cronómetro de la actividad en curso, y la cuenta atrás de la pausa
  let diaPintado=hoyKey(), minJornada=-1;
  setInterval(()=>{
    const d=new Date();pintarFecha();
    if(d.getMinutes()!==minJornada){minJornada=d.getMinutes();pintarJornada()} // la duración avanza cada minuto
    if(diaKey(d)!==diaPintado){diaPintado=diaKey(d);actualizarSeguimiento();pintarJornada();pintarTodo();pintarIncidencias()}else actualizarVivo();
    if(pausaAct){if(Date.now()>=pausaAct.hasta){if(!registrando)finPausaAct(true)}else pintarActividad()} // la pausa de actividad acaba sola y retoma la actividad
    if(pausa&&Date.now()>=pausa.hasta){actualizarSeguimiento();pintarListado()} // terminó la pausa: se reanuda sola, como con «reanudar»
    else if(pausa){document.querySelectorAll('.pausacuenta').forEach(e=>{e.textContent=cuentaPausa()});pintarGps();pintarJornada()}
  },1000);

  /* ---------- Aviso emergente ---------- */
  // Abajo de la pantalla unos segundos; tocarlo lo cierra. accion: {texto,fn} añade un botón (DESHACER);
  // alCerrar se ejecuta cuando el aviso se va sin pulsar ese botón.
  let avisoEl=null, avisoT=null, avisoFin=null;
  function aviso(texto,sub,{err=false,ms=3500,accion=null,alCerrar=null}={}){
    cerrarAviso();
    const t=el('div','toast'+(err?' err':''));t.setAttribute('role','status');
    const d=el('div',null,texto);if(sub)d.appendChild(el('small',null,sub));
    t.append(el('span','marcaok',err?'✕':'✓'),d);
    if(accion){const b=boton('deshacer',accion.texto);b.addEventListener('click',e=>{e.stopPropagation();avisoFin=null;cerrarAviso();accion.fn()});t.appendChild(b)}
    t.addEventListener('click',cerrarAviso);
    document.body.appendChild(t);avisoEl=t;avisoFin=alCerrar;avisoT=setTimeout(cerrarAviso,ms);
  }
  function cerrarAviso(){
    clearTimeout(avisoT);if(avisoEl){avisoEl.remove();avisoEl=null}
    const f=avisoFin;avisoFin=null;if(f)f();
  }

  function avisar(id,msg,cls){const s=$(id);if(!s)return;s.textContent=msg;s.className='status '+(cls||'')}

  /* ---------- Recorrido de una actividad: distancia, área, velocidad y duración ---------- */
  // Caché de geometría (distancia y área) por actividad para no recalcular Haversine + envolvente convexa cada segundo
  const cacheGeom=new Map();
  function geometriaTrazo(r){
    const pts=puntosDe(r), ult=pts.length?pts[pts.length-1]:null;
    const clave=`${r.lat}|${r.lon}|${pts.length}|${ult?ult.iso:''}`;
    const c=cacheGeom.get(r.id);
    if(c&&c.clave===clave)return c;
    const trazo=[r,...pts].filter(conPosicion).sort(porHora);
    let m=0;for(let i=1;i<trazo.length;i++)m+=metrosEntre(trazo[i-1],trazo[i]);
    const aM2=areaM2(trazo), ultT=trazo.length>1?new Date(trazo[trazo.length-1].iso).getTime():null;
    const g={clave,m,aM2,len:trazo.length,ultT};
    if(cacheGeom.size>500)cacheGeom.clear();
    cacheGeom.set(r.id,g);
    return g;
  }
  // Datos de una actividad (los mismos en el listado, el globo del mapa y los envíos). La velocidad usa el tiempo de la actividad:
  // hasta el registro siguiente del mismo día, hasta ahora si es la última de hoy, o hasta su último punto si es de otro día.
  // vivo: los datos cambian con el paso del tiempo (se refrescan cada segundo)
  function datosRecorrido(r){
    if(r.fijo&&!r.central&&!puntosDe(r).length)return Object.assign({vivo:false,pausaMin:0},r.fijo); // sus puntos ya están solo en el fichero central
    const {m,aM2,len,ultT}=geometriaTrazo(r);
    // sig: el siguiente registro del mismo empleado
    const sig=registros.slice(registros.indexOf(r)+1).find(x=>x.nombre===r.nombre), dia=diaDe(r), esHoy=dia===hoyKey(), mismoDia=sig&&diaDe(sig)===dia;
    const fin=mismoDia?new Date(sig.iso).getTime():esHoy?Date.now():ultT;
    const ms=fin==null?0:fin-new Date(r.iso).getTime();
    const info=durRegistro(r,mismoDia?sig:null,esHoy), pm=Math.floor(msPausa(r)/60000), ha=aM2/10000;
    const res={pausaMin:pm,km:coma(m/1000),vel:ms>0?coma(m/1000/(ms/3600000)):'–',area:coma(ha,2),
      dur:info?(info.desde?durHHMM(Date.now()-new Date(info.desde)):info.texto):'--h:--m',vivo:(esHoy&&!mismoDia)||!!(info&&info.desde),
      // Valores numéricos para el fichero central
      n:{km:+(m/1000).toFixed(3),ha:+ha.toFixed(4),vel:ms>0?+(m/1000/(ms/3600000)).toFixed(2):'',
        min:info?(info.desde?Math.floor((Date.now()-new Date(info.desde))/60000):info.ms!=null?Math.floor(info.ms/60000):''):'',pts:Math.max(0,len-1),pausa:pm}};
    // Actividad del fichero central cuyos puntos aún no están en el móvil: distancia, área y velocidad vienen ya calculadas
    if(r.central&&r.fijo&&len<2){Object.assign(res,{km:r.fijo.km,vel:r.fijo.vel,area:r.fijo.area,pausaMin:r.fijo.pausaMin});Object.assign(res.n,r.fijo.n)}
    return res;
  }
  // Datos de una actividad en la tarjeta: cuadrícula con su nombre encima de cada valor
  function pintarInfo(e,r){
    const d=datosRecorrido(r);e.textContent='';e.dataset.vivo=d.vivo?1:0;
    const celdas=[['Duración',d.dur],['Distancia',d.km+' km'],['Área',d.area+' ha'],['Velocidad',d.vel+' km/h']];
    if(d.pausaMin>0)celdas.push(['Pausada',durHHMM(d.pausaMin*60000)]); // tiempo en estado «Pausada»; el resto de la duración es «Activo»
    celdas.forEach(([k,v])=>{
      const c=el('span');c.append(el('em',null,k),el('strong',null,v));e.appendChild(c);
    });
  }
  const lineasInfo=r=>{const d=datosRecorrido(r);return [`Dist ${d.km} km · Área ${d.area} Ha`,`Dur. ${d.dur} · Vel. ${d.vel} km/h`]};
  // Refresca cada segundo solo las tarjetas cuyos datos cambian con el tiempo
  function actualizarVivo(){
    document.querySelectorAll('.item .info[data-vivo="1"],.kpis[data-vivo="1"]').forEach(e=>{const r=registros.find(x=>x.id===e.dataset.id);if(r)pintarInfo(e,r)});
    document.querySelectorAll('.hace[data-iso]').forEach(e=>{e.textContent=haceMin(e.dataset.iso)});
    document.querySelectorAll('.crono b').forEach(e=>{e.textContent=cronometro(e.dataset.desde)});
  }
  /* ---------- Duraciones ---------- */
  // Emparejan inicio y fin de jornada del mismo empleado (registros en orden cronológico)
  function pareja(r,paso,busca,corta){
    for(let i=registros.indexOf(r)+paso;i>=0&&i<registros.length;i+=paso){
      const x=registros[i];if(x.nombre!==r.nombre)continue;
      if(x.actividad===busca)return x;
      if(x.actividad===corta)return null;
    }
    return null;
  }
  const finDe=ini=>pareja(ini,1,FIN,INICIO), inicioDe=fin=>pareja(fin,-1,INICIO,FIN);
  // Duración de cada registro:
  //  · Inicio Jornada: en vivo mientras la jornada siga abierta; cerrada, la duración total.
  //  · Fin Jornada: desde su inicio de jornada hasta este fin.
  //  · Resto: hasta el registro siguiente (sig), o en vivo si no hay siguiente.
  // Con enVivo=false (días pasados) no se cuenta hasta ahora: un inicio sin fin muestra «sin fin» y el último registro queda sin duración.
  function durRegistro(r,sig,enVivo=true){
    const t=x=>new Date(x.iso);
    let info;
    if(r.actividad===INICIO){
      const fin=finDe(r);
      info=fin?{texto:durHHMM(t(fin)-t(r)),ms:t(fin)-t(r),nota:'jornada'}:{desde:r.iso,nota:'en curso'};
    }else if(r.actividad===FIN){
      const ini=inicioDe(r);
      info=ini?{texto:durHHMM(t(r)-t(ini)),ms:t(r)-t(ini),nota:'jornada'}:{texto:'--h:--m',nota:'sin inicio'};
    }else info=sig?{texto:durHHMM(t(sig)-t(r)),ms:t(sig)-t(r)}:{desde:r.iso,nota:'en curso'};
    if(info.desde&&!enVivo)return r.actividad===INICIO?{texto:'--h:--m',nota:'sin fin'}:null;
    return info;
  }

  /* ---------- Colores de incidencias y mapa (js/mapa.js) ---------- */
  const ordenTiposInc=()=>[...new Set([...tiposInc,...incidencias.map(x=>x.tipo)])];
  const colorInc=tipo=>{const i=ordenTiposInc().indexOf(tipo);return PALETA_INC[(i<0?0:i)%PALETA_INC.length]};
  const crearMapa=(sfx,nombres,conVista)=>G.crearMapa(sfx,nombres,conVista,{store,keyCapa:KEY_CAPA,ayudaUbicacion});

  /* ---------- Calendario (selección de uno o varios días, sueltos o en periodo) ---------- */
  function crearCalendario(sfx,api,nombre){
    let mes=new Date();mes=new Date(mes.getFullYear(),mes.getMonth(),1);
    const box=$('calBox'+sfx), btnRango=$('btnRango'+sfx), hintRango=$('rangoHint'+sfx);
    // Modo «Elegir periodo»: el primer toque marca el día de inicio y el segundo rellena todo el periodo hasta el día tocado.
    // Fuera de ese modo (o ya rellenado el periodo) cada toque sigue marcando o quitando un único día, como siempre.
    let modoRango=false, inicioRango=null;
    const fechaDe=k=>{const [y,m,d]=k.split('-').map(Number);return fechaCorta(new Date(y,m-1,d))};
    // Un día del periodo se marca si tiene registros o, con clave de lectura, se puede pedir al fichero central y no es futuro
    const elegible=(k,n)=>n>0||(puedeVerTodo()&&k<=hoyKey());
    // Todas las claves de día entre a y b, ambas incluidas, en cualquier orden (las claves YYYY-MM-DD se comparan como texto)
    const diasEntre=(a,b)=>{
      const [ini,fin]=a<=b?[a,b]:[b,a], [iy,im,id]=ini.split('-').map(Number), [fy,fm,fd]=fin.split('-').map(Number);
      const dFin=new Date(fy,fm-1,fd), out=[];let d=new Date(iy,im-1,id);
      while(d<=dFin){out.push(diaKey(d));d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}
      return out;
    };
    const pintarRango=()=>{
      btnRango.setAttribute('aria-pressed',modoRango);
      btnRango.textContent=modoRango?'Cancelar periodo':'Elegir periodo';
      hintRango.hidden=!modoRango;
      hintRango.textContent=inicioRango?`Toca el último día del periodo (empieza el ${fechaDe(inicioRango)})`:'Toca el primer día del periodo';
    };
    function pintar(){
      if(box.hidden)return;
      const y=mes.getFullYear(), m=mes.getMonth(), hoy=new Date();
      $('mesLbl'+sfx).textContent=`${MESES[m]} ${y}`;
      $('mesSig'+sfx).disabled=y>hoy.getFullYear()||(y===hoy.getFullYear()&&m>=hoy.getMonth());
      const porDia={};api.datos().forEach(x=>{const k=diaDe(x);porDia[k]=(porDia[k]||0)+1});
      const cal=$('cal'+sfx), ef=api.diasEf(), kHoy=diaKey(hoy);cal.textContent='';
      'LMXJVSD'.split('').forEach(d=>cal.appendChild(el('div','dow',d)));
      const hueco=(new Date(y,m,1).getDay()+6)%7, total=new Date(y,m+1,0).getDate();
      for(let i=0;i<hueco;i++)cal.appendChild(el('div'));
      for(let d=1;d<=total;d++){
        // libre: con la clave de lectura se pueden pedir al fichero central días sin datos en este móvil
        const k=diaKey(new Date(y,m,d)), n=porDia[k]||0, libre=!n&&puedeVerTodo()&&k<=kHoy, b=boton('dia',d);
        if(k===kHoy)b.classList.add('hoy');
        if(k===inicioRango)b.classList.add('inicio');
        if(n||libre){
          b.classList.add('con');if(ef.has(k))b.classList.add('act');
          b.setAttribute('aria-label',n?`${d} de ${MESES[m]}: ${n} ${plural(n,nombre)}`:`${d} de ${MESES[m]}`);b.setAttribute('aria-pressed',ef.has(k));
          if(!modoRango&&!ef.has(k)&&ef.size>=MAX_DIAS)b.disabled=true; // como máximo MAX_DIAS días a la vez
          b.addEventListener('click',()=>{
            const s=new Set(ef);
            if(modoRango){
              if(!inicioRango){if(s.size<MAX_DIAS)s.add(k);inicioRango=k}
              else{
                diasEntre(inicioRango,k).forEach(dk=>{if(s.size<MAX_DIAS&&elegible(dk,porDia[dk]||0))s.add(dk)});
                modoRango=false;inicioRango=null;
              }
            // Fuera del modo periodo: al elegir o quitar un día suelto queda marcado solo ese día
            }else if(s.has(k))s.delete(k);else{if(s.size>=MAX_DIAS)return;s.add(k)}
            api.dias=(s.size===0||(s.size===1&&s.has(kHoy)))?new Set():s;
            api.marcarDias();api.pintar();pintarRango();
            if(api.alCambiarDias)api.alCambiarDias(); // con clave de lectura, trae del fichero central los días elegidos
          });
        }else b.disabled=true;
        cal.appendChild(b);
      }
    }
    const irA=d=>{mes=new Date(d.getFullYear(),d.getMonth(),1);pintar()};
    $('btnCal'+sfx).addEventListener('click',()=>{
      const abrirlo=box.hidden;box.hidden=!abrirlo;$('btnCal'+sfx).setAttribute('aria-expanded',abrirlo);
      if(abrirlo){
        modoRango=false;inicioRango=null;pintarRango();
        const [y,m]=[...api.diasEf()].sort().pop().split('-').map(Number);irA(new Date(y,m-1,1));
      }
    });
    btnRango.addEventListener('click',()=>{modoRango=!modoRango;inicioRango=null;pintarRango();pintar()});
    $('btnHoy'+sfx).addEventListener('click',()=>{
      modoRango=false;inicioRango=null;pintarRango();
      api.dias=new Set();api.marcarDias();api.pintar();if(api.alCambiarDias)api.alCambiarDias();
    });
    $('mesAnt'+sfx).addEventListener('click',()=>irA(new Date(mes.getFullYear(),mes.getMonth()-1,1)));
    $('mesSig'+sfx).addEventListener('click',()=>irA(new Date(mes.getFullYear(),mes.getMonth()+1,1)));
    pintarRango();
    return {pintar,irA};
  }

  /* ---------- Listado con calendario, casillas, mapa y leyenda (común a Actividad e Incidencias) ---------- */
  // Por defecto se ven las de hoy; con «Calendario» se eligen uno o varios días. En el mapa solo se ven las marcadas,
  // y Compartir y Eliminar usan solo las marcadas. o: lo propio de cada listado.
  function crearListado(o){
    const s=o.sfx, E=id=>$(id+s);
    const api={sel:new Set(),dias:new Set()};
    api.diasEf=()=>api.dias.size?api.dias:new Set([hoyKey()]);
    api.datos=o.datos;
    api.visibles=()=>{const ds=api.diasEf();return o.datos().filter(x=>ds.has(diaDe(x)))};
    api.marcadas=()=>api.visibles().filter(x=>api.sel.has(x.id));
    api.marcarDias=()=>{const ds=api.diasEf();api.sel=new Set(o.datos().filter(x=>ds.has(diaDe(x))).map(x=>x.id))};
    // El listado compacto solo escribe errores; los avisos informativos («1 eliminado», «Preparando…») no se muestran
    api.status=(msg,cls)=>avisar('statusList'+s,o.compacta&&cls!=='err'?'':msg,cls);
    const cal=crearCalendario(s,api,o.unidad);api.cal=cal;
    const mapa=crearMapa(s,o.plural,o.conVista);
    api.mapaCompleto=()=>mapa.completo();
    api.salirMapa=()=>mapa.salir();
    const ocultas=new Set(); // claves (actividad o tipo) desmarcadas en la leyenda del mapa
    let enMapa=false, sinReencuadrar=false;
    const hayMarcadas=()=>{if(!api.marcadas().length){api.status(o.textoNinguna,'err');return false}return true};

    api.pintar=function(){
      if(api.dias.size===1&&api.dias.has(hoyKey()))api.dias=new Set(); // solo hoy = opción por defecto
      if(o.antes)o.antes();
      const esp=o.especial&&o.especial(); // vista propia que sustituye al listado y al mapa de registros («Ahora» del Supervisor)
      E('mapa').classList.toggle('sinvista',!!esp); // ahí no hay recorridos ni áreas: sobran sus botones
      if(E('filtroAhora'))E('filtroAhora').hidden=!enMapa&&!esp; // se activa desde el mapa; activa, sigue a la vista en el listado para poder quitarla
      if(esp){pintarEspecial(esp);return}
      const lista=api.visibles(), ol=E('lista');ol.textContent='';
      // Número de orden de cada marcada con posición: el mismo que lleva su marcador en el mapa
      const num=new Map();
      lista.filter(x=>api.sel.has(x.id)&&conPosicion(x)&&!ocultas.has(o.clave(x))).forEach((x,i)=>num.set(x.id,i+1));
      // Con varios días a la vista, un encabezado por día con su número de elementos
      const porDia={};lista.forEach(x=>{const k=diaDe(x);porDia[k]=(porDia[k]||0)+1});
      const variosDias=Object.keys(porDia).length>1;let diaAnt='';
      lista.slice().reverse().forEach(x=>{
        if(variosDias&&diaDe(x)!==diaAnt){
          diaAnt=diaDe(x);const d=new Date(x.iso), n=porDia[diaAnt], h=el('li','diahead',`${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`);
          h.appendChild(el('small',null,`${n} ${plural(n,o.singular,o.plural)}`));ol.appendChild(h);
        }
        if(o.fila){ // fila compacta (estilo Registro e Incidencia), la construye el propio listado
          ol.appendChild(o.fila(x,{sel:api.sel.has(x.id),num:num.get(x.id),alternar:on=>{on?api.sel.add(x.id):api.sel.delete(x.id);api.pintar()},repintar:api.pintar}));
          return;
        }
        const li=el('li'), lab=el('label','item'+(api.sel.has(x.id)?' sel':'')), cb=el('input');
        cb.type='checkbox';cb.checked=api.sel.has(x.id);
        cb.addEventListener('change',()=>{cb.checked?api.sel.add(x.id):api.sel.delete(x.id);api.pintar()});
        const izq=el('div','izq');izq.appendChild(cb);
        if(num.has(x.id)){const pin=o.pin(x,String(num.get(x.id)));pin.title=`Nº ${num.get(x.id)} en el mapa`;izq.appendChild(pin)}
        const fila=el('div','itemfila');fila.appendChild(izq);lab.appendChild(fila);
        o.tarjeta(x,lab,fila);
        li.appendChild(lab);ol.appendChild(li);
      });
      E('contador').textContent=lista.length;
      E('vacioLista').hidden=lista.length>0||!!o.compacta; // el listado compacto no escribe «no hay…»
      E('vacioLista').textContent=api.dias.size?`No hay ${o.plural} en los días elegidos.`:o.vacioHoy;
      ol.hidden=enMapa;E('mapa').hidden=E('leyenda').hidden=E('mapaNota').hidden=!enMapa;
      // Título: «Hoy» por defecto; con otros días se indica cuáles y aparece «Volver a hoy» junto a «Calendario»
      const ds=[...api.diasEf()].sort(), Nombre=o.plural[0].toUpperCase()+o.plural.slice(1);
      E('btnHoy').hidden=!api.dias.size;
      // Listado compacto: «Hoy», la fecha o «N días» (a la derecha del título); el resto de listados lo dicen con más palabras
      E('tituloDia').textContent=!api.dias.size?'Hoy':ds.length===1?(([y,m,d])=>o.compacta?fechaCorta(new Date(y,m-1,d)):`${Nombre} del ${fechaCorta(new Date(y,m-1,d))}`)(ds[0].split('-').map(Number)):o.compacta?`${ds.length} días`:`${ds.length} días seleccionados`;
      const n=api.marcadas().length;
      const todas=n===lista.length&&n>0;
      if(o.compacta){ // botón de iconos: cambia de icono y de texto de ayuda
        E('btnTodos').firstChild.firstChild.setAttribute('href',todas?'#i-selnone':'#i-selall');
        E('btnTodos').title=todas?'Quitar la selección':'Seleccionar todo';E('btnTodos').setAttribute('aria-label',E('btnTodos').title);
      }else E('btnTodos').textContent=todas?'Quitar Todo':'Selecciona Todo';
      ['btnCompartir','btnBorrar'].forEach(id=>E(id).disabled=n===0);
      ['btnCompartir','btnBorrar','btnTodos'].forEach(id=>E(id).hidden=enMapa); // en el mapa no tienen uso
      E('shareBox').hidden=true;
      if(!enMapa||$(o.panel).hidden)mapa.salir(); // sin mapa a la vista no puede quedar a pantalla completa
      cal.pintar();
      // Leyenda seleccionable: cada actividad o tipo presente se muestra u oculta en el mapa (selección múltiple)
      const ley=E('leyenda');ley.textContent='';
      const marcadas=lista.filter(x=>api.sel.has(x.id)), orden=o.orden();
      [...new Set(marcadas.filter(conPosicion).map(o.clave))].sort((a,b)=>orden.indexOf(a)-orden.indexOf(b)).forEach(k=>{
        const bt=boton('ley');bt.setAttribute('aria-pressed',!ocultas.has(k));
        bt.title=`${ocultas.has(k)?'Mostrar':'Ocultar'} ${o.esteTipo} ${ocultas.has(k)?'en el':'del'} mapa`;
        bt.append(o.pinLeyenda(k),k||'Sin actividad');
        bt.addEventListener('click',()=>{ocultas.has(k)?ocultas.delete(k):ocultas.add(k);sinReencuadrar=true;api.pintar()});
        const li=el('li');li.appendChild(bt);ley.appendChild(li);
      });
      const reencuadrar=!sinReencuadrar;sinReencuadrar=false;
      // El mapa solo se pinta con el listado visible y desplegado (Leaflet necesita su tamaño real)
      if(enMapa&&E('detList').open&&!$(o.panel).hidden)mapa.dibujar(c=>o.dibujarMapa(c,marcadas,ocultas),reencuadrar);
    };

    function pintarEspecial(esp){
      const ol=E('lista');ol.textContent='';esp.filas().forEach(li=>ol.appendChild(li));
      E('contador').textContent=esp.n;E('tituloDia').textContent=esp.titulo;
      E('vacioLista').hidden=esp.n>0;E('vacioLista').textContent=esp.vacio;
      ol.hidden=enMapa;E('mapa').hidden=E('leyenda').hidden=E('mapaNota').hidden=!enMapa;
      ['btnCompartir','btnBorrar','btnTodos','shareBox','btnHoy'].forEach(id=>E(id).hidden=true); // aquí no hay registros que marcar
      if(!enMapa||$(o.panel).hidden)mapa.salir();
      cal.pintar();
      const ley=E('leyenda');ley.textContent='';esp.leyenda().forEach(li=>ley.appendChild(li));
      const reencuadrar=!sinReencuadrar;sinReencuadrar=false;
      if(enMapa&&E('detList').open&&!$(o.panel).hidden)mapa.dibujar(esp.dibujarMapa,reencuadrar);
    }
    const vista=m=>{enMapa=m;E('vistaLista').setAttribute('aria-pressed',!m);E('vistaMapa').setAttribute('aria-pressed',m);api.pintar()};
    // Prepara la vista de mapa con ese registro marcado y su tipo visible en la leyenda (quien llama repinta al mostrar la pestaña)
    api.irAlMapa=x=>{ocultas.delete(o.clave(x));api.sel.add(x.id);enMapa=true;E('vistaLista').setAttribute('aria-pressed',false);E('vistaMapa').setAttribute('aria-pressed',true)};
    api.verMapa=()=>vista(true);
    E('vistaLista').addEventListener('click',()=>vista(false));
    E('vistaMapa').addEventListener('click',()=>vista(true));
    E('detList').addEventListener('toggle',()=>api.pintar()); // al desplegarlo se pinta su mapa, que no podía medirse plegado
    E('btnTodos').addEventListener('click',()=>{
      const lista=api.visibles();
      api.sel=api.marcadas().length===lista.length?new Set():new Set(lista.map(x=>x.id));
      api.pintar();
    });
    // Compartir: se pregunta por dónde enviar las marcadas (WhatsApp, Email y, en incidencias, con los adjuntos)
    const canales=['shWa','shMail','shAdj'].map(E).filter(Boolean);
    if(o.compacta){ // Cancelar / Email / WhatsApp envían directamente las marcadas (las incidencias, con sus adjuntos)
      E('btnCompartir').addEventListener('click',()=>{if(hayMarcadas())E('shareBox').hidden=false});
      E('btnShMail').addEventListener('click',()=>{const l=api.marcadas();if(l.length)o.compartir(l,false,true)});
      E('btnShWa').addEventListener('click',()=>{const l=api.marcadas();if(l.length)o.compartir(l,true,false)});
    }
    else E('btnCompartir').addEventListener('click',()=>{
      if(!hayMarcadas())return;
      const lista=api.marcadas(), n=lista.length;
      E('shareTxt').textContent=`¿Cómo quieres compartir ${n===1?`${o.masc?'el':'la'} ${o.singular} marcad${o.masc?'o':'a'}`:`${o.masc?'los':'las'} ${n} ${o.plural} marcad${o.masc?'os':'as'}`}?`;
      E('shWa').checked=E('shMail').checked=true;
      if(E('shAdj')){E('shAdj').checked=false;E('shAdj').closest('label').hidden=!lista.some(x=>(x.adjuntos||[]).length)}
      E('btnShOk').disabled=false;E('shareBox').hidden=false;
    });
    canales.forEach(c=>c.addEventListener('change',()=>{E('btnShOk').disabled=!canales.some(x=>x.checked)}));
    if(E('btnShOk'))E('btnShOk').addEventListener('click',()=>{
      const lista=api.marcadas();E('shareBox').hidden=true;if(!lista.length)return;
      o.compartir(lista,E('shWa').checked,E('shMail').checked,!!E('shAdj')&&E('shAdj').checked);
    });
    E('btnShNo').addEventListener('click',()=>{E('shareBox').hidden=true});
    // Eliminar: se quitan al momento y un aviso ofrece DESHACER durante 8 segundos
    E('btnBorrar').addEventListener('click',()=>{
      if(!hayMarcadas())return;
      E('shareBox').hidden=true;
      const borrar=api.marcadas(), ids=new Set(borrar.map(x=>x.id)), n=ids.size, diasAntes=new Set(api.dias), selAntes=new Set(api.sel);
      const b=o.borrar(borrar,ids);
      api.dias=new Set([...api.dias].filter(k=>o.datos().some(x=>diaDe(x)===k)));
      api.sel=new Set();
      o.trasBorrar();
      const txt=o.textoBorrado(n);api.status(txt+'.','ok');
      aviso(txt,'Se borra del todo en 8 s',{err:true,ms:8000,alCerrar:b.alFinal,accion:{texto:'DESHACER',fn:()=>{
        b.deshacer();api.dias=diasAntes;api.sel=selAntes;o.trasBorrar();
        api.status(`${n} ${plural(n,'recuperado','recuperados')}.`,'ok');
      }}});
    });
    return api;
  }

  /* ---------- Listado de actividades ---------- */
  // Supervisor: un solo listado con actividades (registros) e incidencias, por orden de hora, con casillas, mapa y leyenda comunes.
  // Una incidencia tiene «tipo» y no «actividad». Las claves de la leyenda de incidencias llevan «⚠ » delante para no mezclarse
  // con actividades del mismo nombre (p. ej. Riego).
  const esInc=x=>x.actividad===undefined&&x.tipo!==undefined;
  const claveSup=x=>esInc(x)?'⚠ '+x.tipo:x.actividad;
  // Pin de la fila: el mismo del mapa (número y color); sin número y atenuado si la fila no está marcada
  function pinSup(x,num){
    const p=esInc(x)?crearPinInc(num?String(num):'',colorInc(x.tipo)):crearPin(iconoDe(x),num?String(num):'');
    p.classList.add('pinfila');if(!num)p.classList.add('apagado');
    p.title=num?`Nº ${num} en el mapa`:'Márcala para verla en el mapa';
    return p;
  }
  // Icono de ubicación de una actividad o incidencia: lleva al mapa del Supervisor, centrado en ese punto y con su globo abierto
  // (apagado y sin acción si no tiene posición)
  let focoSup=null;
  function verEnMapa(x){
    if(!puedeVerTodo()){window.open(urlMapa(x),'_blank');return} // sin pestaña Supervisor, se abre Google Maps
    ponerAhora(false);
    if(esInc(x)){supFiltro.inc=true;$('filtroIncH').setAttribute('aria-pressed',true)}else{supFiltro.act=true;$('filtroActH').setAttribute('aria-pressed',true)}
    if(!pasaFiltros(x)){supSel.emp=supSel.lab=supSel.inc=null;etiquetaFiltros()} // que ningún filtro lo oculte
    const d=diaDe(x);LA.dias=d===hoyKey()?new Set():new Set([d]); // el día del registro (hoy es el que se ve por defecto)
    LA.irAlMapa(x);focoSup=x;
    abrir('reg');
    setTimeout(()=>$('mapaH').scrollIntoView({block:'center',behavior:'smooth'}),200);
  }
  function ubicBtn(x){
    if(conPosicion(x)){
      const b=boton('ib2');b.title='Ver en el mapa';b.setAttribute('aria-label','Ver la ubicación en el mapa');
      b.innerHTML=ico('ubic',18);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();verEnMapa(x)});return b;
    }
    const s=el('span','ib2 off');s.title='Sin posición GPS';s.setAttribute('role','img');s.setAttribute('aria-label','Sin posición GPS');s.innerHTML=ico('ubic',18);return s;
  }
  // Detalle desplegado de una incidencia: su texto completo entrecomillado (en la fila solo cabe una línea) y, después, los adjuntos
  function filaAdjuntosTxt(x,urls,conFoto){
    const d=el('div','detinc');
    if(x.comentario)d.appendChild(el('p','textoinc',`«${x.comentario}»`));
    if((x.adjuntos||[]).length)d.appendChild(filaAdjuntos(x,urls,conFoto));
    return d;
  }
  // Fila compacta del Supervisor (como en Registro e Incidencia): casilla, pin del mapa, nombre y hora; a la derecha, (i) con los KPIs
  // de la actividad, o clip con adjuntos y texto y enlace a Google Maps en las incidencias. Lo desplegado va debajo de la fila.
  const nombreYo=n=>n===cfg.nombre?`${n} (yo)`:n; // el empleado configurado en este móvil lleva «(yo)»
  const supAbiertas=new Set(), supFiltro={act:true,inc:true}; // qué tipos se muestran en el listado y el mapa (multiselección)
  const supSel={emp:null,lab:null,inc:null}; // filtros: operario, tipo de labor y de incidencia; null = todos, o un conjunto (multiselección)
  const pasaSup=(k,v)=>!supSel[k]||supSel[k].has(v);
  const pasaFiltros=x=>pasaSup('emp',x.nombre)&&(esInc(x)?pasaSup('inc',x.tipo):pasaSup('lab',x.actividad));
  function filaSup(x,{sel,num,alternar,repintar}){
    const inc=esInc(x), li=el('li'), lab=el('label',sel?'sel':''), cb=el('input'), nombre=inc?x.tipo:(x.actividad||x.nombre);
    cb.type='checkbox';cb.checked=sel;cb.setAttribute('aria-label',`Seleccionar ${nombre}`);
    cb.addEventListener('change',()=>alternar(cb.checked));
    const curso=!inc&&!!actividadEnCurso()&&actividadEnCurso().id===x.id;
    const tx=el('div'), nb=el('b',null,nombre);
    if(x.nombre)nb.appendChild(el('span','emp',` - ${nombreYo(x.nombre)}`)); // empleado de ese registro, tras un guión
    tx.appendChild(nb);
    tx.appendChild(el('small',null,hhmm(new Date(x.iso))+(curso?' · en curso':'')+(inc&&x.comentario?` · ${x.comentario}`:'')));
    const acc=el('div','acc'), abierta=supAbiertas.has(x.id), nAdj=inc?(x.adjuntos||[]).length:0, nTot=nAdj+(inc&&x.comentario?1:0); // nTot: hay algo que desplegar
    const desplegable=(b,titulo)=>{
      b.title=titulo;b.setAttribute('aria-label',titulo);b.setAttribute('aria-expanded',abierta);
      b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();supAbiertas.has(x.id)?supAbiertas.delete(x.id):supAbiertas.add(x.id);repintar()});
      acc.appendChild(b);
    };
    if(!inc){const b=boton('ib2');b.innerHTML=ico('info',18);desplegable(b,'Ver los datos de la actividad (distancia, área…)')}
    else{
      if(nTot){const b=boton('ib2');b.innerHTML=ico('clip',18)+(nAdj>1?`<span class="n">${nAdj}</span>`:'');desplegable(b,'Ver el texto y los archivos adjuntos')}
    }
    acc.appendChild(ubicBtn(x)); // enlace a Google Maps: dónde se inició la actividad o dónde se registró la incidencia
    lab.append(cb,pinSup(x,num),tx,acc);li.appendChild(lab);
    if(abierta){
      if(!inc){const k=el('div','kpis');k.dataset.id=x.id;pintarInfo(k,x);li.appendChild(k)}
      else if(nTot)li.appendChild(filaAdjuntosTxt(x,urlsLista,true));
    }
    return li;
  }
  /* ---------- «Ahora»: última posición conocida de los operarios con la jornada activa ---------- */
  // Jornada activa: el último registro de hoy de esa persona no es Fin Jornada (igual que en su propio móvil). La posición es la más
  // reciente que ha llegado (actividad, punto GPS o incidencia): no se pide nada a los móviles de los operarios.
  let ahora=false, ahoraEstado='', focoAhora=null; // ahoraEstado: 'cargando', 'ok' o 'error'
  const moviles=new Map(); // ajustes de cada operario que manda el fichero central: nombre → {gps: segundos, envio: minutos (0 = manual)}
  const minDesde=iso=>Math.max(0,Math.floor((Date.now()-new Date(iso))/60000));
  const haceMin=iso=>{const m=minDesde(iso);return m<1?'hace menos de 1 min':`hace ${m} min`};
  const NIVELES=[[10,'#2a9d3f','Hasta 10 min'],[30,'#e08a00','De 10 a 30 min'],[Infinity,'#6b7280','Más de 30 min']];
  const colorHace=iso=>NIVELES.find(([m])=>minDesde(iso)<=m)[1];
  function operariosAhora(){
    const hoy=hoyKey(), deHoy=l=>l.filter(x=>!x.ejemplo&&diaDe(x)===hoy), ultimo=new Map(), pos=new Map();
    deHoy(registros).forEach(r=>{const u=ultimo.get(r.nombre);if(!u||r.iso>=u.iso)ultimo.set(r.nombre,r)});
    [registros,puntos,incidencias].forEach(l=>deHoy(l).filter(conPosicion).forEach(x=>{const p=pos.get(x.nombre);if(!p||x.iso>p.iso)pos.set(x.nombre,x)}));
    return [...ultimo.values()].filter(r=>r.actividad!==FIN&&pasaSup('emp',r.nombre)).map(r=>({nombre:r.nombre,reg:r,pos:pos.get(r.nombre)||null,
      ajustes:r.nombre===cfg.nombre?ajustesMovil():moviles.get(r.nombre)||null})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
  }
  // Envío al fichero central y toma de puntos GPS que tiene configurados el móvil del operario
  const cadaSeg=s=>s<60?`cada ${s} s`:`cada ${s/60} min`;
  const textoEnvio=a=>'Envío: '+(!a||a.envio==null?'sin datos':a.envio>0?`cada ${a.envio} min`:'manual');
  const textoGps=a=>'GPS: '+(a&&a.gps?cadaSeg(a.gps):'sin datos');
  const laborAhora=r=>r.actividad===PAUSAACT?`${r.pausaDe||'Actividad'} (en pausa)`:MARCAS.includes(r.actividad)?'Sin actividad':r.actividad;
  const iniciales=n=>n.split(/\s+/).filter(Boolean).slice(0,2).map(t=>[...t][0]).join('').toUpperCase();
  function filaAhora(t){
    const li=el('li'), f=el('div','filahora'), tx=el('div'), p=crearPin({color:t.pos?colorHace(t.pos.iso):NIVELES[2][1]},iniciales(t.nombre));
    p.classList.add('pinfila');if(!t.pos)p.classList.add('apagado');
    const nb=el('b',null,nombreYo(t.nombre));nb.appendChild(el('span','emp',` - ${laborAhora(t.reg)}`));tx.appendChild(nb);
    const s=el('small',null,'Posición: ');
    if(t.pos){const h=el('span','hace',haceMin(t.pos.iso));h.dataset.iso=t.pos.iso;s.append(h,` (${hhmm(new Date(t.pos.iso))})`)}else s.append('sin posición hoy');
    tx.append(s,el('small',null,textoEnvio(t.ajustes)),el('small',null,textoGps(t.ajustes)));
    const acc=el('div','acc'), b=boton('ib2'+(t.pos?'':' off'));b.innerHTML=ico('ubic',18);b.disabled=!t.pos;
    b.title=t.pos?'Ver en el mapa':'Sin posición GPS';b.setAttribute('aria-label',`${b.title}: ${t.nombre}`);
    b.addEventListener('click',()=>{focoAhora=t.nombre;LA.verMapa()});
    acc.appendChild(b);f.append(p,tx,acc);li.appendChild(f);return li;
  }
  function mapaAhora(c){
    const l=operariosAhora(), con=l.filter(t=>t.pos), sin=l.length-con.length, foco=focoAhora;focoAhora=null;let marcador=null, centro=null;
    con.forEach(t=>{
      const x=t.pos, m=L.marker([x.lat,x.lon],{icon:divIcon(crearPin({color:colorHace(x.iso)},iniciales(t.nombre)),30,30,15,15),title:t.nombre})
        .bindPopup(()=>{const g=globo(nombreYo(t.nombre),[`Posición de ${haceMin(x.iso)} (${hhmm(new Date(x.iso))})`,textoEnvio(t.ajustes),textoGps(t.ajustes),laborAhora(t.reg)]);
          g.appendChild(enlaceMaps(x));return g},{autoPanPaddingTopLeft:[8,104],autoPanPaddingBottomRight:[8,8]}).addTo(c.marc); // el globo, por debajo de los botones del mapa
      if(foco===t.nombre){marcador=m;centro=[x.lat,x.lon]}
    });
    return {nota:sin?`${sin} ${plural(sin,'operario activo','operarios activos')} sin posición hoy (en el listado).`:'',encuadre:con.map(t=>[t.pos.lat,t.pos.lon]),centro,marcador};
  }
  const vistaAhora=()=>{
    if(!ahora)return null;
    const l=operariosAhora();
    return {n:l.length,titulo:'Ahora',filas:()=>l.map(filaAhora),dibujarMapa:mapaAhora,
      vacio:ahoraEstado==='cargando'?'Buscando operarios con la jornada activa…':ahoraEstado==='error'?'No se ha podido consultar el fichero central.':'Ningún operario tiene la jornada activa.',
      leyenda:()=>NIVELES.map(([,color,txt])=>{const li=el('li');li.append(crearPin({color},''),txt);return li})};
  };
  // Con «Ahora» activo, Actividades e Incidencias se ven sin marcar; al quitarlo vuelven a como estaban
  function ponerAhora(v){
    ahora=v;$('filtroAhoraH').setAttribute('aria-pressed',v);
    $('filtroActH').setAttribute('aria-pressed',!v&&supFiltro.act);$('filtroIncH').setAttribute('aria-pressed',!v&&supFiltro.inc);
  }

  const LA=crearListado({sfx:'H',especial:()=>vistaAhora(),panel:'panelReg',singular:'registro',unidad:'registro',plural:'registros',masc:true,conVista:true,compacta:true,fila:filaSup,
    datos:()=>[...(supFiltro.act?registros:[]),...(supFiltro.inc?incidencias:[])].filter(pasaFiltros).sort(porHora), clave:claveSup,
    orden:()=>[...Object.keys(ICONOS),...actividades(),...ordenTiposInc().map(t=>'⚠ '+t)], esteTipo:'este tipo',
    vacioHoy:'Hoy aún no hay actividades ni incidencias.', textoNinguna:'Marca al menos un registro.',
    pin:(x,t)=>esInc(x)?crearPinInc(t,colorInc(x.tipo)):crearPin(iconoDe(x),t),
    pinLeyenda:k=>k.startsWith('⚠ ')?crearPinInc('',colorInc(k.slice(2))):crearPin(ICONOS[k]||ICONO_OTRO,''),
    antes(){urlsLista.forEach(u=>URL.revokeObjectURL(u));urlsLista=[]},
    // Recorrido (líneas y puntos GPS), área (polígono) y marcador numerado de cada actividad marcada
    dibujarMapa(c,marcadas,ocultas){
      const lista=marcadas.filter(x=>!ocultas.has(claveSup(x))), conPos=lista.filter(conPosicion), sin=lista.length-conPos.length;
      let nota=!lista.length?'No hay registros marcados. Márcalos en el listado para verlos en el mapa.'
        :sin?`${sin} ${plural(sin,'registro')} sin coordenadas no ${plural(sin,'aparece','aparecen')} en el mapa.`:'';
      const encuadre=conPos.map(r=>[r.lat,r.lon]);
      conPos.filter(r=>!esInc(r)).forEach(r=>{
        const pts=puntosDe(r).filter(conPosicion), col=iconoDe(r).color;
        // Las actividades no se unen entre sí: el último punto de una no se conecta con el primero de la siguiente
        const trazo=[r,...pts].sort(porHora).map(x=>[x.lat,x.lon]);
        if(trazo.length>1)L.polyline(trazo,{color:col,weight:3,opacity:.75,dashArray:'6 6'}).addTo(c.lin);
        const hull=envolvente([[r.lat,r.lon],...pts.map(p=>[p.lat,p.lon])]);
        if(hull.length>=3)L.polygon(hull,{color:col,weight:3,opacity:1,fillColor:col,fillOpacity:.5,interactive:false}).addTo(c.pol);
      });
      // Puntos GPS de las actividades (aunque su registro no tenga posición), en el orden en que se tomaron
      const ids=new Set(lista.filter(r=>!esInc(r)).map(r=>r.id)), pts=puntos.filter(p=>ids.has(p.registroId)&&conPosicion(p));
      // Con muchos puntos se dibuja uno de cada «paso» (como mucho unos 2.500 círculos); el recorrido y el área usan todos
      const paso=Math.max(1,Math.ceil(pts.length/2500));
      pts.forEach((p,i)=>{
        encuadre.push([p.lat,p.lon]);
        if(i%paso)return;
        L.circleMarker([p.lat,p.lon],{radius:5,color:'#fff',weight:1.5,fillColor:iconoDe(p).color,fillOpacity:.9})
          .bindTooltip(`${p.actividad} · ${hhmm(new Date(p.iso))} · ±${Math.round(p.precision)} m`).addTo(c.lin);
      });
      if(pts.length)nota=[nota,`${pts.length} ${plural(pts.length,'punto')} GPS (círculos pequeños).`].filter(Boolean).join(' ');
      // Si se llegó desde el icono de ubicación de una fila, el mapa se centra en ese punto y abre su globo
      const foco=focoSup;focoSup=null;let marcador=null;
      conPos.forEach((r,i)=>{
        let m;
        if(esInc(r))m=marcadorIncidencia(r,i+1,c.marc); // incidencia: marcador con su globo (tipo, comentario y adjuntos)
        // El globo se genera al abrirlo para que una duración «en curso» salga actualizada; mismos datos que la tarjeta
        else m=L.marker([r.lat,r.lon],{icon:divIcon(crearPin(iconoDe(r),String(i+1)),26,26,13,13)})
          .bindPopup(()=>{const g=globo(`${i+1}. ${r.actividad||'Registro'}`,[r.nombre,fechaRegistro(r),...lineasInfo(r)]);g.appendChild(enlaceMaps(r));return g}).addTo(c.marc);
        if(foco&&foco.id===r.id)marcador=m;
      });
      return {nota:'',encuadre,centro:marcador?[foco.lat,foco.lon]:null,marcador}; // sin texto informativo bajo el mapa
    },
    // Un solo texto con las actividades y las incidencias marcadas; con «adjuntos» se abre el menú de compartir con sus archivos
    compartir(lista,wa,mail){enviarUnaInc(lista,wa?'wa':'mail')},
    textoBorrado:n=>`${n} ${plural(n,'registro')} ${plural(n,'eliminado')}`,
    // Quita las actividades (y sus puntos GPS) y las incidencias marcadas, y devuelve cómo recuperarlas
    borrar(lista,ids){
      const quitados=registros.filter(r=>ids.has(r.id)), pts=puntos.filter(p=>ids.has(p.registroId));
      registros=registros.filter(r=>!ids.has(r.id));guardarRegistros();
      const bi=borrarIncidencias(lista.filter(esInc),ids);
      return {deshacer(){
        registros=registros.concat(quitados).sort(porHora);puntos=puntos.concat(pts.filter(p=>!puntos.includes(p))).sort(porHora);
        guardarRegistros();guardarPuntos();bi.deshacer();
      },alFinal:bi.alFinal};
    },
    trasBorrar(){etiquetaFiltros();pintarTodo();actualizarSeguimiento();pintarIncidencias()}
  });
  // Menú desplegable «Filtros»: operario, tipo de labor y tipo de incidencia, cada uno con selección múltiple. Los valores salen
  // de los registros e incidencias que hay. «Todos» = sin filtrar; al marcar valores se muestran solo esos. El tipo de labor solo
  // filtra las actividades y el tipo de incidencia solo las incidencias. Al cambiar quedan marcados los registros que se muestran.
  const unicos=l=>[...new Set(l.filter(Boolean))];
  const posEn=(l,v)=>{const i=l.indexOf(v);return i<0?l.length:i};
  const GRUPOS_SUP=[
    {k:'emp',titulo:'Operario',txt:n=>nombreYo(n),
      valores:()=>unicos([...registros,...incidencias].map(x=>x.nombre)).sort((a,b)=>a.localeCompare(b,'es'))},
    {k:'lab',titulo:'Tipo de labor',txt:n=>n,chip:'act',
      valores:()=>{const o=[...Object.keys(ICONOS),...actividades()];return unicos(registros.map(x=>x.actividad)).sort((a,b)=>posEn(o,a)-posEn(o,b)||a.localeCompare(b,'es'))}},
    {k:'inc',titulo:'Tipo de incidencia',txt:n=>n,chip:'inc',
      valores:()=>{const o=ordenTiposInc();return unicos(incidencias.map(x=>x.tipo)).sort((a,b)=>posEn(o,a)-posEn(o,b))}}
  ];
  const abiertosSup=new Set(); // grupos desplegados dentro del menú
  // Descarta lo elegido que ya no existe (registros borrados o datos cambiados) y actualiza el texto del botón
  function etiquetaFiltros(){
    let n=0;
    GRUPOS_SUP.forEach(g=>{
      if(!supSel[g.k])return;
      const hay=g.valores(), s=new Set([...supSel[g.k]].filter(v=>hay.includes(v)));
      supSel[g.k]=s.size?s:null;n+=s.size;
    });
    $('btnUsuH').textContent=n?`Filtros (${n})`:'Filtros';
  }
  function pintarFiltros(){
    const p=$('usuPanelH'), alto=p.scrollTop;p.textContent='';
    const cambio=()=>{etiquetaFiltros();LA.marcarDias();LA.pintar();pintarFiltros()};
    GRUPOS_SUP.forEach(g=>{
      const valores=g.valores(), sel=supSel[g.k], d=el('details'), s=el('summary',null,g.titulo);
      d.open=abiertosSup.has(g.k);
      d.addEventListener('toggle',()=>{d.open?abiertosSup.add(g.k):abiertosSup.delete(g.k)});
      s.appendChild(el('small',null,!sel?'Todos':sel.size===1?g.txt([...sel][0]):`${sel.size} elegidos`));
      d.appendChild(s);
      const fila=(txt,marcado,fn)=>{
        const l=el('label'), cb=el('input');cb.type='checkbox';cb.checked=marcado;cb.addEventListener('change',fn);
        l.append(cb,el('span',null,txt));d.appendChild(l);
      };
      fila('Todos',!sel,()=>{supSel[g.k]=null;cambio()});
      valores.forEach(v=>fila(g.txt(v),!!sel&&sel.has(v),()=>{
        const n=new Set(supSel[g.k]||[]);n.has(v)?n.delete(v):n.add(v);
        supSel[g.k]=n.size?n:null;
        // Elegir un tipo de un grupo oculto con su botón (Actividades o Incidencias) lo vuelve a mostrar
        if(g.chip&&n.has(v)&&!supFiltro[g.chip]){supFiltro[g.chip]=true;ponerAhora(ahora)}
        cambio();
      }));
      p.appendChild(d);
    });
    if(GRUPOS_SUP.some(g=>supSel[g.k])){
      const b=boton('mini quitar','Quitar filtros');
      b.addEventListener('click',e=>{e.stopPropagation();GRUPOS_SUP.forEach(g=>supSel[g.k]=null);cambio()});
      p.appendChild(b);
    }
    p.scrollTop=alto;
  }
  $('btnUsuH').addEventListener('click',e=>{
    e.stopPropagation();const abre=$('usuPanelH').hidden;
    $('usuPanelH').hidden=!abre;$('btnUsuH').setAttribute('aria-expanded',abre);
    if(abre)pintarFiltros();
  });
  // El menú se repinta al marcar: composedPath conserva el origen del toque aunque la casilla ya no esté en la página
  document.addEventListener('click',e=>{if(!$('usuPanelH').hidden&&!e.composedPath().some(n=>n.classList&&n.classList.contains('usu'))){$('usuPanelH').hidden=true;$('btnUsuH').setAttribute('aria-expanded',false)}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('usuPanelH').hidden){$('usuPanelH').hidden=true;$('btnUsuH').setAttribute('aria-expanded',false)}});
  // El listado del Supervisor no se pliega: el título no responde al toque ni al teclado
  $('detListH').querySelector('summary').addEventListener('click',e=>e.preventDefault());
  // Filtro de tipos: Actividades, Incidencias o ambos (siempre queda al menos uno activo)
  $('filtroAhoraH').addEventListener('click',()=>{
    ponerAhora(!ahora);
    if(!ahora){LA.pintar();return}
    LA.dias=new Set();LA.marcarDias();ahoraEstado='cargando';LA.pintar();cargarCentral(true); // siempre con lo último que haya en el fichero central
  });
  [['filtroActH','act'],['filtroIncH','inc']].forEach(([id,k])=>$(id).addEventListener('click',()=>{
    if(ahora){ponerAhora(false);LA.pintar();return} // salir de «Ahora» no cambia lo que estaba filtrado
    if(supFiltro[k]&&!supFiltro[k==='act'?'inc':'act'])return;
    // Al cambiar el filtro quedan marcados todos los registros que se muestran (si no, el mapa saldría vacío al ver solo un tipo)
    // Al ocultar y volver a mostrar un tipo, sus filas reaparecen plegadas (sin KPIs ni adjuntos desplegados)
    (k==='act'?registros:incidencias).forEach(x=>supAbiertas.delete(x.id));
    supFiltro[k]=!supFiltro[k];$(id).setAttribute('aria-pressed',supFiltro[k]);LA.marcarDias();LA.pintar();
  }));
  function pintarListado(){LA.pintar();if(typeof actualizarPendientes==='function')actualizarPendientes()}
  function pintarTodo(){pintarListado()}
  // Leaflet se carga con «defer», después de este código: pintar los mapas en cuanto esté
  window.addEventListener('load',pintarListado);

  /* ---------- Ayuda de ubicación ---------- */
  // Una web no puede abrir los ajustes del navegador ni del móvil, así que se explican los pasos
  // según el dispositivo. codigo: 0 sin GPS, 1 permiso denegado, 2 ubicación apagada, 3 tiempo agotado.
  function ayudaUbicacion(codigo){
    const ua=navigator.userAgent;
    const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1), android=/Android/.test(ua);
    let titulo, pasos;
    if(!window.isSecureContext){
      titulo='La ubicación solo funciona con una dirección segura';
      pasos=['Abre la web desde su dirección https://… y no como archivo guardado en el móvil u ordenador.'];
    }else if(codigo===1){
      titulo='Permite la ubicación para esta web';
      pasos=ios?['Abre Ajustes → Privacidad y seguridad → Localización y comprueba que está activada.',
                 'Safari: en Ajustes → Apps → Safari → Ubicación, elige «Preguntar» o «Permitir». Chrome: en Ajustes → Apps → Chrome → Ubicación, elige «Al usar la app».',
                 'Vuelve aquí, recarga la página y pulsa REGISTRAR.']
        :[`${android?'Toca':'Haz clic en'} el icono que hay a la izquierda de la dirección web (candado o ajustes).`,
          android?'Entra en Permisos → Ubicación y elige «Permitir».':'En Ubicación elige «Permitir».',
          'Recarga la página y pulsa REGISTRAR.'];
    }else if(codigo===2){
      titulo='La ubicación del dispositivo está apagada';
      pasos=[ios?'Abre Ajustes → Privacidad y seguridad → Localización y actívala.':android?'Desliza desde arriba de la pantalla y activa «Ubicación».':'Activa la ubicación en la configuración del sistema.','Vuelve aquí y pulsa REGISTRAR.'];
    }else if(codigo===3){
      titulo='La posición ha tardado demasiado';
      pasos=['Sal al exterior o acércate a una ventana.','Pulsa REGISTRAR otra vez.'];
    }else{
      titulo='Este navegador no puede dar la posición';
      pasos=['Abre la web con Chrome o Safari.'];
    }
    $('ayudaTitulo').textContent=titulo;
    const ol=$('ayudaPasos');ol.textContent='';
    pasos.forEach(p=>ol.appendChild(el('li',null,p)));
    $('ayudaGps').hidden=false;
  }
  $('ayudaCerrar').addEventListener('click',()=>{$('ayudaGps').hidden=true});

  // Pide la posición GPS (una vez, con alta precisión) y devuelve {lat,lon,precision} o {error,codigo}.
  // Si el seguimiento nativo ya recibió una lectura precisa en los últimos 15 s, la reutiliza al instante sin esperar al WebView.
  let ultimoFixNativo=null;
  function pedirPosicion(){
    if(segNativo&&ultimoFixNativo&&Date.now()-ultimoFixNativo.t<=15000){
      return Promise.resolve({lat:ultimoFixNativo.lat,lon:ultimoFixNativo.lon,precision:ultimoFixNativo.precision});
    }
    return new Promise(ok=>{
      if(!('geolocation' in navigator))return ok({error:'GPS no disponible',codigo:0});
      navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lon:p.coords.longitude,precision:p.coords.accuracy}),
        e=>ok({error:e.code===1?'permiso denegado':e.code===3?'tiempo agotado':'posición no disponible',codigo:e.code}),
        {enableHighAccuracy:true,timeout:20000,maximumAge:5000});
    });
  }

  /* ---------- Registrar actividad ---------- */
  let registrando=false;
  // Registra una actividad (desde los botones de la pestaña Registro)
  // extra: {pausaDe,min} al pausar una actividad; {cuando} para fijar la hora (fin natural de la pausa); {conservar} mantiene la pausa de jornada
  async function registrar(actividad,extra={}){
    if(registrando)return;
    if(!asegurarEmpleado())return;
    const ahora=extra.cuando||new Date();
    const r={id:nuevoId(),nombre:cfg.nombre,actividad,fechaHora:fechaHora(ahora),iso:ahora.toISOString(),lat:null,lon:null,precision:null};
    $('ayudaGps').hidden=true;$('sugFin').hidden=true;
    const sinGps=!('geolocation' in navigator);
    registrando=true;if(!sinGps)pintarJornada();
    const pos=await pedirPosicion();
    if(pos.error)r.error=pos.error;else Object.assign(r,pos);
    if(actividad===PAUSAACT)r.pausaDe=extra.pausaDe;
    const pausaPrev=extra.conservar&&enPausa()?{...pausa}:null; // la pausa de jornada sigue aunque cambie el registro
    // Los ejemplos de hoy se quitan al registrar de verdad, para no mezclar sus duraciones con las reales
    registros=registros.filter(x=>!(x.ejemplo&&diaDe(x)===diaDe(r)));registros.push(r);guardarRegistros();actSel=null;
    // Pausa de actividad: un registro propio (como un Fin Actividad); cualquier otro registro la sustituye
    if(actividad===PAUSAACT)guardarPausaAct({regId:r.id,hasta:ahora.getTime()+extra.min*60000,min:extra.min,actividad:extra.pausaDe});
    else if(pausaAct)guardarPausaAct(null);
    if(pausaPrev){ponerPausa({regId:r.id,hasta:pausaPrev.hasta,min:pausaPrev.min});(r.pausas=r.pausas||[]).push({ini:Date.now(),fin:null});guardarRegistros()}
    LA.dias=new Set();LA.marcarDias();LA.cal.irA(ahora); // en el Supervisor quedan marcados todos los registros de hoy que se muestran
    registrando=false;pintarTodo();
    actualizarSeguimiento();
    if(r.actividad===FIN)sugerirEnvioDia(r);
    if(pos.error){
      // El aviso del GPS (sin permiso, sin ubicación…) solo sale al iniciar la jornada o una actividad; no al terminar ni al enviar
      if(actividad===INICIO||(!MARCAS.includes(actividad)&&!extra.conservar))ayudaUbicacion(pos.codigo);
      if(actividad===INICIO||(!MARCAS.includes(actividad)&&!extra.conservar))aviso(`Actividad registrada sin posición: ${r.actividad}`,sinGps?'Este navegador no da GPS':`GPS: ${r.error}. Mira la ayuda para activarlo.`,{err:true,ms:5000});
    }else{
      if(navigator.vibrate)navigator.vibrate(120);
      // El aviso de registro solo sale con la jornada (inicio o fin); las actividades y sus pausas no lo muestran
      if(actividad===INICIO||actividad===FIN)aviso(`Actividad registrada: ${r.actividad}`,`${hhmm(ahora)} · GPS ±${Math.round(r.precision)} m`+(r.actividad===FIN?' · seguimiento parado':' · seguimiento activo'));
    }
  }

  /* ---------- Pestaña Registro: Inicio / Pausar / Fin de jornada ---------- */
  // Sin jornada en curso solo se puede pulsar «Inicio Jornada»; con la jornada en curso ese botón pasa a «Pausar»
  // (o «Reanudar» con la cuenta atrás) y se puede pulsar «Fin Jornada».
  // Título de la pestaña: día de la semana, fecha y hora (Sábado, 14 Nov - 11:21)
  const pintarFecha=()=>{const d=new Date();$('jornadaFecha').textContent=`${DIAS[d.getDay()]}, ${d.getDate()} ${MESES_C[d.getMonth()]} - ${hhmm(d)}`};
  function pintarJornada(){pintarJornadaTxt();pintarActividad()}
  function pintarJornadaTxt(){
    pintarFecha();
    const curso=actividadEnCurso(), a=$('btnJornadaA'), f=$('btnJornadaFin'), t=$('jornadaTxt');
    const hoy=registros.filter(x=>!x.ejemplo&&x.nombre===cfg.nombre&&diaDe(x)===hoyKey()), ult=hoy[hoy.length-1];
    a.classList.remove('pausar'); // siempre verde, como Inicio
    if(!curso){a.innerHTML='<span>INICIO</span><span>JORNADA</span>';a.dataset.accion='inicio'}
    else if(enPausa()){a.innerHTML=`<span>FIN</span><span>PAUSA</span><small>${cuentaPausa()}</small>`;a.dataset.accion='reanudar'}
    else{a.innerHTML='<span>PAUSAR</span><span>JORNADA</span>';a.dataset.accion='pausar'}
    a.disabled=registrando;f.disabled=registrando||!curso;
    // Datos de la jornada de hoy (la última iniciada): hora de inicio, de fin (-- si sigue abierta) y duración transcurrida
    const ini=hoy.slice().reverse().find(x=>x.actividad===INICIO), fin=ini&&hoy.find(x=>x.actividad===FIN&&new Date(x.iso)>new Date(ini.iso));
    // Sin jornada iniciada, como en la actividad: hora actual, «--» y «-h --m» (sin texto de instrucciones)
    t.className='jdatos';t.textContent='';
    const min=ini?Math.max(0,Math.floor(((fin?new Date(fin.iso).getTime():Date.now())-new Date(ini.iso).getTime())/60000)):0;
    [[hhmm(ini?new Date(ini.iso):new Date()),'Hora inicio'],[fin?hhmm(new Date(fin.iso)):'--','Hora fin'],[ini?`${Math.floor(min/60)}h ${pad(min%60)}m`:'-h --m','Duración']].forEach(([v,l])=>{
      const d=el('div');d.appendChild(el('strong',null,v));d.appendChild(el('small',null,l));t.appendChild(d)});
  }
  /* ---------- Pestaña Registro: actividad dentro de la jornada ---------- */
  let actSel=null; // actividad marcada en el carrusel, antes de pulsar «Inicio Actividad»
  function construirCarrusel(){
    const c=$('actCarrusel');c.textContent='';
    tareasAct.forEach(n=>{
      const b=el('button','chipact');b.type='button';b.setAttribute('role','radio');b.dataset.act=n;
      const im=el('img');im.src=iconoAct(n);im.alt='';b.appendChild(im);b.appendChild(el('span',null,n));
      b.addEventListener('click',()=>{actSel=actSel===n?null:n;pintarActividad();b.scrollIntoView({inline:'nearest',block:'nearest'})});
      c.appendChild(b);
    });
    pintarActividad();barraCarrusel();
  }
  // Barra bajo el carrusel: el tramo oscuro marca qué parte de la lista se ve; se puede tocar o arrastrar para desplazar
  function barraCarrusel(){
    const c=$('actCarrusel'), b=$('actBarra'), i=b.firstChild, mas=c.scrollWidth>c.clientWidth+1;
    b.hidden=!mas;if(!mas)return;
    const w=Math.max(.12,c.clientWidth/c.scrollWidth), max=c.scrollWidth-c.clientWidth;
    i.style.width=(w*100)+'%';i.style.left=((max?c.scrollLeft/max:0)*(1-w)*100)+'%';
  }
  (()=>{
    const c=$('actCarrusel'), b=$('actBarra');
    c.addEventListener('scroll',barraCarrusel,{passive:true});
    addEventListener('resize',barraCarrusel);
    const ir=e=>{const r=b.getBoundingClientRect(), f=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));c.scrollLeft=f*(c.scrollWidth-c.clientWidth)};
    b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);ir(e)});
    b.addEventListener('pointermove',e=>{if(b.hasPointerCapture(e.pointerId))ir(e)});
  })();
  // Listado de actividades terminadas en la jornada: filas seleccionables para eliminar o compartir
  let tandasFin=[], actSelFilas=new Set(), sigListado='';
  function pintarListadoAct(fin){
    tandasFin=fin;
    actSelFilas=new Set([...actSelFilas].filter(k=>fin.some(x=>x.key===k)));
    $('actListado').hidden=!fin.length;
    $('actHerr').hidden=!actSelFilas.size;
    if(!actSelFilas.size)$('actEnvio').hidden=true;
    const todas=fin.length>0&&actSelFilas.size===fin.length;
    $('actTodos').firstChild.firstChild.setAttribute('href',todas?'#i-selnone':'#i-selall');
    $('actTodos').title=todas?'Quitar la selección':'Seleccionar todo';$('actTodos').setAttribute('aria-label',$('actTodos').title);
    const sig=fin.map(x=>`${x.key}|${x.fin}|${x.pausaMs||0}|${actSelFilas.has(x.key)}`).join(';');
    if(sig===sigListado)return;sigListado=sig;
    const lis=$('actResumen');lis.textContent='';
    fin.forEach(x=>{
      const m=Math.max(0,Math.floor(((new Date(x.fin)-new Date(x.ini))-(x.pausaMs||0))/60000));
      const li=el('li'), lab=el('label',actSelFilas.has(x.key)?'sel':''), cb=el('input'), im=el('img');
      cb.type='checkbox';cb.checked=actSelFilas.has(x.key);cb.setAttribute('aria-label',`Seleccionar ${x.nombre}`);
      cb.addEventListener('change',()=>{cb.checked?actSelFilas.add(x.key):actSelFilas.delete(x.key);pintarActividad()});
      im.src=iconoAct(x.nombre);im.alt='';
      const tx=el('div');tx.appendChild(el('b',null,x.nombre));tx.appendChild(el('small',null,`${hhmm(new Date(x.ini))} – ${hhmm(new Date(x.fin))}`));
      lab.append(cb,im,tx,el('span','dur',`${Math.floor(m/60)}h ${pad(m%60)}m`));li.appendChild(lab);lis.appendChild(li);
    });
  }
  const registrosSel=()=>{const ids=new Set(tandasFin.filter(x=>actSelFilas.has(x.key)).flatMap(x=>x.ids));return registros.filter(r=>ids.has(r.id))};
  $('actTodos').addEventListener('click',()=>{actSelFilas=actSelFilas.size===tandasFin.length?new Set():new Set(tandasFin.map(x=>x.key));pintarActividad()});
  $('actCompartir').addEventListener('click',()=>{if(actSelFilas.size)$('actEnvio').hidden=false});
  $('actCancelar').addEventListener('click',()=>{$('actEnvio').hidden=true});
  const cabeceraAct=()=>`Actividades de la jornada · ${cfg.nombre} · ${fechaCorta(new Date())}\n\n`;
  $('actWa').addEventListener('click',()=>{const l=registrosSel();if(l.length)enviarWhatsapp(l,cabeceraAct())});
  $('actMail').addEventListener('click',()=>{const l=registrosSel();if(l.length)enviarEmail(l,cabeceraAct(),true)});
  // Eliminar: se quitan las actividades marcadas con sus pausas y puntos GPS; el aviso ofrece DESHACER durante 8 s
  $('actBorrar').addEventListener('click',()=>{
    const sel=tandasFin.filter(x=>actSelFilas.has(x.key));if(!sel.length)return;
    const ids=new Set(sel.flatMap(x=>x.ids)), quitados=registros.filter(r=>ids.has(r.id)), pts=puntos.filter(p=>ids.has(p.registroId)), n=sel.length;
    registros=registros.filter(r=>!ids.has(r.id));puntos=puntos.filter(p=>!ids.has(p.registroId));guardarRegistros();guardarPuntos();
    actSelFilas=new Set();$('actEnvio').hidden=true;pintarTodo();actualizarSeguimiento();
    aviso(`${n} ${plural(n,'actividad')} ${plural(n,'eliminada')}`,'Se borra del todo en 8 s',{err:true,ms:8000,accion:{texto:'DESHACER',fn:()=>{
      registros=registros.concat(quitados).sort(porHora);puntos=puntos.concat(pts).sort(porHora);guardarRegistros();guardarPuntos();pintarTodo();actualizarSeguimiento();
    }}});
  });
  function pintarActividad(){
    const curso=actividadEnCurso(), act=curso&&!MARCAS.includes(curso.actividad)?curso:null;
    const enP=!!curso&&curso.actividad===PAUSAACT&&!!pausaAct&&pausaAct.regId===curso.id; // actividad en pausa
    const nombre=act?act.actividad:enP?curso.pausaDe:null;
    const a=$('btnActA'), f=$('btnActFin'), t=$('actTxt'), ti=$('actIcoTit');
    const hoy=registros.filter(x=>!x.ejemplo&&x.nombre===cfg.nombre&&diaDe(x)===hoyKey());
    const desdeIni=hoy; // todo el día: los registros no enviados siguen en el listado aunque se cierre o se reinicie la jornada
    // Tandas de actividad: una actividad pausada y retomada cuenta como una sola tanda (hasta que otro registro la corta)
    // Descuenta el tiempo en pausa (Pausa Actividad y pausas de jornada) para mostrar el tiempo activo real
    const tandas=[];let cur=null,pausadaDe=null;
    desdeIni.forEach((x,idx)=>{
      if(x.actividad===PAUSAACT){
        pausadaDe=cur&&cur.nombre===x.pausaDe?x.pausaDe:null;
        if(pausadaDe){
          cur.ids.push(x.id);
          const sig=desdeIni[idx+1], finP=sig?new Date(sig.iso).getTime():Date.now();
          cur.pausaMs+=Math.max(0,finP-new Date(x.iso).getTime());
        }
        return;
      }
      if(!MARCAS.includes(x.actividad)){
        if(cur&&pausadaDe===x.actividad){cur.ids.push(x.id);cur.pausaMs+=msPausa(x);pausadaDe=null;return} // retoma la misma tanda
        if(cur)cur.fin=x.iso;
        cur={key:x.id,ids:[x.id],nombre:x.actividad,ini:x.iso,fin:null,pausaMs:msPausa(x)};tandas.push(cur);pausadaDe=null;return;
      }
      if(cur&&!cur.fin)cur.fin=x.iso;cur=null;pausadaDe=null;
    });
    const ver=nombre?tandas.slice().reverse().find(x=>!x.fin)||null:null; // solo la actividad en curso; sin ella, los indicadores van a cero
    $('actTitulo').textContent=act?`${nombre} en curso`:enP?`${nombre} en pausa`:'Selecciona una nueva actividad';
    ti.hidden=!nombre;if(nombre)ti.src=iconoAct(nombre);
    // Botones: con la jornada iniciada se puede iniciar la elegida; en curso pasa a «Pausar actividad»; en pausa, «Fin pausa» con la cuenta atrás
    a.classList.remove('pausar');
    if(enP){a.innerHTML=`<span>FIN</span><span>PAUSA</span><small>${cuentaPausaAct()}</small>`;a.dataset.accion='reanudar'}
    else if(act){a.innerHTML='<span>PAUSAR</span><span>ACTIVIDAD</span>';a.dataset.accion='pausar'}
    else{a.innerHTML='<span>INICIO</span><span>ACTIVIDAD</span>';a.dataset.accion='inicio'}
    a.disabled=registrando||!curso||(!nombre&&!actSel);f.disabled=registrando||!nombre;
    document.querySelectorAll('#actCarrusel .chipact').forEach(b=>{
      const marcada=nombre?b.dataset.act===nombre:b.dataset.act===actSel;
      b.setAttribute('aria-checked',marcada);b.disabled=registrando||!curso||!!nombre;
    });
    pintarListadoAct(tandas.filter(x=>x.fin));
    // Datos de la actividad: hora de inicio, de fin (-- si sigue en curso) y duración transcurrida
    t.className='jdatos';t.textContent='';
    // Sin actividad en curso: la hora de inicio es la hora actual, y fin y duración van sin dato
    const min=ver?Math.max(0,Math.floor((Date.now()-new Date(ver.ini).getTime())/60000)):0;
    [[ver?hhmm(new Date(ver.ini)):hhmm(new Date()),'Hora inicio'],['--','Hora fin'],[ver?`${Math.floor(min/60)}h ${pad(min%60)}m`:'-h --m','Duración']].forEach(([v,l])=>{
      const d=el('div');d.appendChild(el('strong',null,v));d.appendChild(el('small',null,l));t.appendChild(d)});
  }
  $('btnActA').addEventListener('click',()=>{
    const acc=$('btnActA').dataset.accion;
    if(acc==='inicio'){if(actSel)registrar(actSel,{conservar:true})}else if(acc==='reanudar')finPausaAct(false);else abrirMenuPausa('actividad');
  });
  $('btnActFin').addEventListener('click',()=>registrar(FINACT,{conservar:true}));
  $('btnJornadaA').addEventListener('click',()=>{
    const acc=$('btnJornadaA').dataset.accion;
    if(acc==='inicio')registrar(INICIO);else if(acc==='reanudar'){reanudar();avisarGps()}else abrirMenuPausa('jornada');
  });
  // Fin Jornada pide confirmación; con una actividad en curso se avisa de que también termina
  const cerrarConfirmaFin=()=>{$('modalFin').hidden=true};
  $('btnJornadaFin').addEventListener('click',()=>{
    const c=actividadEnCurso(), act=c&&!MARCAS.includes(c.actividad)?c.actividad:c&&c.actividad===PAUSAACT?c.pausaDe:null;
    $('modalFinP').textContent=act?`Terminará también la actividad «${act}» y el seguimiento GPS.`:'Se terminará la jornada y el seguimiento GPS.';
    $('modalFin').hidden=false;$('finNo').focus();
  });
  $('finNo').addEventListener('click',cerrarConfirmaFin);
  $('finSi').addEventListener('click',()=>{cerrarConfirmaFin();registrar(FIN)});
  $('modalFin').addEventListener('click',e=>{if(e.target.id==='modalFin')cerrarConfirmaFin()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modalFin').hidden)cerrarConfirmaFin()});
  // Menú superpuesto con un botón por cada tiempo de pausa
  function abrirMenuPausa(destino){
    const c=$('pausaOpc'), deAct=destino==='actividad';c.textContent='';
    $('modalPausaT').textContent=deAct?'Pausar actividad':'Pausar jornada';
    PAUSAS_MIN.forEach(min=>{const b=boton(null,min);b.appendChild(el('small',null,'minutos'));b.addEventListener('click',()=>{cerrarMenuPausa();deAct?pausarActividad(min):pausar(min)});c.appendChild(b)});
    $('modalPausa').hidden=false;c.firstChild&&c.firstChild.focus();
  }
  const cerrarMenuPausa=()=>{$('modalPausa').hidden=true};
  $('pausaCancelar').addEventListener('click',cerrarMenuPausa);
  $('modalPausa').addEventListener('click',e=>{if(e.target.id==='modalPausa')cerrarMenuPausa()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modalPausa').hidden)cerrarMenuPausa()});

  /* ---------- Seguimiento GPS ---------- */
  const PASO_PRUEBA=5*60000; // puntos de los datos de prueba
  // vigia: id del vigilante nativo, del temporizador web, o 'arrancando'; null si está parado
  let vigia=null, segError='', bloqueo=null, pidiendo=false;

  // Registro de la actividad en curso: el último registro real de hoy del empleado, si no es Fin Jornada
  function actividadEnCurso(){
    const r=registros.slice().reverse().find(x=>!x.ejemplo&&!x.central&&x.nombre===cfg.nombre); // lo del fichero central nunca arranca el GPS
    return r&&r.actividad!==FIN&&diaDe(r)===hoyKey()?r:null;
  }
  // Momento desde el que se cuenta el intervalo: el último punto o la última lectura válida de esa misma actividad, o el propio registro
  let ultimaLectura=0, ultimaLecturaId=null;
  function desdeDe(reg){
    const p=puntosDe(reg), tReg=new Date((p[p.length-1]||reg).iso).getTime();
    return ultimaLecturaId===reg.id?Math.max(tReg,ultimaLectura):tReg;
  }
  function nuevaPosicion(lat,lon,precision,t){
    const reg=actividadEnCurso();
    if(!reg){detenerSeguimiento();return}
    if(segError){segError='';pintarSeguimiento()}
    // Lecturas con mucho error (>100 m) se descartan sin consumir el intervalo: la siguiente lectura buena se acepta al momento
    if(precision>100)return;
    if(t-desdeDe(reg)<umbralMs())return;
    ultimaLectura=t;ultimaLecturaId=reg.id;
    // Se descartan las que no se han movido más que el margen de error del GPS respecto al punto anterior
    const p=puntosDe(reg), ant=p[p.length-1]||(conPosicion(reg)?reg:null);
    if(ant&&metrosEntre(ant,{lat,lon})<Math.max(precision||0,ant.precision||0,5))return;
    const d=new Date(t);
    puntos.push({id:nuevoId(),registroId:reg.id,nombre:reg.nombre,actividad:reg.actividad,iso:d.toISOString(),lat:+lat.toFixed(6),lon:+lon.toFixed(6),precision:Math.round(precision)});
    guardarPuntos();
    pintarListado();pintarSeguimiento();
  }
  function errorSeguimiento(msg){segError=msg;pintarSeguimiento()}
  // Navegador: cada pocos segundos se comprueba si ya toca otro punto y entonces se pide la posición
  function tomarWeb(){
    const reg=actividadEnCurso();
    if(!reg){detenerSeguimiento();return}
    if(pidiendo||Date.now()-desdeDe(reg)<umbralMs())return;
    pidiendo=true;
    navigator.geolocation.getCurrentPosition(p=>{pidiendo=false;nuevaPosicion(p.coords.latitude,p.coords.longitude,p.coords.accuracy,Date.now())},
      e=>{pidiendo=false;errorSeguimiento(e.code===1?'permiso de ubicación denegado':'posición no disponible')},
      {enableHighAccuracy:true,timeout:30000,maximumAge:0});
  }
  async function mantenerPantalla(){
    try{
      if(bloqueo||!('wakeLock' in navigator)||document.visibilityState!=='visible')return;
      bloqueo=await navigator.wakeLock.request('screen');
      bloqueo.addEventListener('release',()=>{bloqueo=null});
    }catch(e){}
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible'||vigia===null)return;
    if(!segNativo){mantenerPantalla();tomarWeb()}
    pintarTodo();pintarSeguimiento();
  });
  const cerrarPermisoGps=()=>{$('modalPermisoGps').hidden=true};
  $('permGpsNo').addEventListener('click',cerrarPermisoGps);
  $('permGpsSi').addEventListener('click',()=>{cerrarPermisoGps();if(BG)BG.openSettings()});
  $('modalPermisoGps').addEventListener('click',e=>{if(e.target.id==='modalPermisoGps')cerrarPermisoGps()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modalPermisoGps').hidden)cerrarPermisoGps()});
  async function iniciarSeguimiento(){
    if(vigia!==null)return;
    segError='';
    if(segNativo){
      vigia='arrancando';pintarSeguimiento();
      // Android 13+: sin permiso de notificaciones no se ve el aviso fijo de ubicación
      try{if(NOTIF){const p=await NOTIF.checkPermissions();if(p.display!=='granted')await NOTIF.requestPermissions()}}catch(e){}
      let id;
      try{
        id=await BG.addWatcher({
          backgroundTitle:'GEA - Registro',
          backgroundMessage:`Guardando tu posición cada ${textoIntervalo()} hasta Fin Jornada.`,
          requestPermissions:true,stale:false,distanceFilter:5
        },(loc,err)=>{
          if(err){
            const sinPermiso=err.code==='NOT_AUTHORIZED';
            errorSeguimiento(sinPermiso?'la app no tiene permiso de ubicación':'GPS no disponible');
            if(sinPermiso){
              detenerSeguimiento();
              $('modalPermisoGps').hidden=false;$('permGpsSi').focus();
            }
            return;
          }
          if(loc){
            const t=loc.time||Date.now();
            if(Number.isFinite(loc.latitude)&&Number.isFinite(loc.longitude)&&(loc.accuracy||0)<=50){
              ultimoFixNativo={lat:loc.latitude,lon:loc.longitude,precision:loc.accuracy,t};
            }
            nuevaPosicion(loc.latitude,loc.longitude,loc.accuracy,t);
          }
        });
      }catch(e){vigia=null;errorSeguimiento('no se pudo arrancar el GPS');return}
      // Si mientras arrancaba se registró Fin Jornada, se quita enseguida
      if(vigia!=='arrancando'){BG.removeWatcher({id}).catch(()=>{});return}
      vigia=id;
    }else if('geolocation' in navigator){
      vigia=setInterval(tomarWeb,Math.min(30000,intervaloMs()/3));
      mantenerPantalla();tomarWeb();
    }else{errorSeguimiento('este navegador no da GPS');return}
    pintarSeguimiento();
  }
  function detenerSeguimiento(){
    if(vigia===null)return;
    if(segNativo){if(vigia!=='arrancando')BG.removeWatcher({id:vigia}).catch(()=>{})}
    else clearInterval(vigia);
    vigia=null;
    if(bloqueo){bloqueo.release().catch(()=>{});bloqueo=null}
    pintarSeguimiento();
  }
  // Pausa de la toma de coordenadas: dura lo elegido y termina sola (o antes con «reanudar»); al registrar otra actividad deja de valer
  // Periodos en estado «Pausada» de cada actividad: r.pausas=[{ini,fin}] (ms); fin=null mientras la pausa sigue en marcha
  const finPeriodo=(r,q)=>q.fin!=null?q.fin:(pausa&&pausa.regId===r.id?Math.min(Date.now(),pausa.hasta):q.ini);
  const msPausa=r=>(r.pausas||[]).reduce((t,q)=>t+Math.max(0,finPeriodo(r,q)-q.ini),0);
  const textoPausas=r=>(r.pausas||[]).map(q=>`${hhmm(new Date(q.ini))}-${hhmm(new Date(finPeriodo(r,q)))}`).join('; ');
  const cuentaPausa=()=>{const seg=Math.max(0,Math.ceil((pausa.hasta-Date.now())/1000));return `${pad(Math.floor(seg/60))}:${pad(seg%60)}`};
  const enPausa=()=>{const r=actividadEnCurso();return !!(r&&pausa&&pausa.regId===r.id&&Date.now()<pausa.hasta)};
  function ponerPausa(p){
    if(pausa){ // cierra el periodo «Pausada» abierto de su actividad (al terminar el tiempo, justo en ese momento)
      const r=registros.find(x=>x.id===pausa.regId), q=r&&(r.pausas||[]).find(x=>x.fin==null);
      if(q){q.fin=Math.min(Date.now(),pausa.hasta);guardarRegistros()}
    }
    pausa=p;store.set(KEY_PAUSA,p)}
  // Pausa de la actividad (distinta de la de jornada): el GPS sigue guardándose, pero asociado a la jornada. Es como terminar la
  // actividad al empezar la pausa (registro «Pausa Actividad») y retomar la misma al acabar (registro nuevo de esa actividad).
  const guardarPausaAct=p=>{pausaAct=p;store.set(KEY_PAUSA_ACT,p)};
  const cuentaPausaAct=()=>{const seg=Math.max(0,Math.ceil((pausaAct.hasta-Date.now())/1000));return `${pad(Math.floor(seg/60))}:${pad(seg%60)}`};
  function pausarActividad(min){
    const c=actividadEnCurso();if(!c||MARCAS.includes(c.actividad))return;
    registrar(PAUSAACT,{pausaDe:c.actividad,min,conservar:true});
  }
  // natural: terminó el tiempo (la actividad se retoma a esa hora); si no, se canceló con «Fin pausa»
  function finPausaAct(natural){
    if(!pausaAct||registrando)return;
    const p=pausaAct, c=actividadEnCurso();
    if(!c||c.id!==p.regId||diaKey(new Date(p.hasta))!==hoyKey()){guardarPausaAct(null);pintarActividad();return}
    guardarPausaAct(null);
    registrar(p.actividad,{cuando:natural?new Date(p.hasta):new Date(),conservar:true});
  }
  // Avisa si el GPS no está funcionando (sin permiso, sin soporte o con error); se usa al pausar y reanudar la jornada
  async function avisarGps(){
    let motivo='';
    if(!('geolocation' in navigator))motivo='Este navegador no da GPS';
    else if(segError)motivo=segError;
    else try{const q=await navigator.permissions.query({name:'geolocation'});if(q.state==='denied')motivo='permiso de ubicación denegado'}catch(e){}
    if(motivo)aviso('GPS sin funcionar',motivo,{err:true,ms:5000});
  }
  function pausar(min){
    const r=actividadEnCurso();if(!r)return;
    ponerPausa({regId:r.id,hasta:Date.now()+min*60000,min});
    (r.pausas=r.pausas||[]).push({ini:Date.now(),fin:null});guardarRegistros();actualizarSeguimiento();pintarListado();
    aviso('Jornada en pausa',`Sin tomar posiciones durante ${min} min`);avisarGps();
  }
  function reanudar(){ponerPausa(null);actualizarSeguimiento();pintarListado()}
  function actualizarSeguimiento(){
    const reg=actividadEnCurso();
    if(pausa&&(!reg||pausa.regId!==reg.id||Date.now()>=pausa.hasta))ponerPausa(null);
    if(reg&&!pausa)iniciarSeguimiento();else detenerSeguimiento();
    pintarSeguimiento();
  }
  // Icono de estado GPS en la cabecera: ubicación activa, o tachada si está parado, en pausa o con error
  function pintarGps(){
    const reg=actividadEnCurso();
    const [cls,txt]=!reg?['','parado']
      :segError?['err','error']
      :enPausa()?['pausa','pausa '+cuentaPausa()]
      :['on','activo'];
    const ic=$('gpsIco');ic.className='gpsico '+cls;ic.title=`GPS ${txt}`;ic.setAttribute('aria-label',`GPS ${txt}`);
  }
  function pintarSeguimiento(){pintarGps();pintarJornada()}

  /* ---------- Fin de jornada: proponer enviar el día completo ---------- */
  // Deja marcados todos los registros del día de ese empleado y ofrece enviarlos en un solo mensaje con la duración de la jornada
  let resumenDia=null;
  function sugerirEnvioDia(fin){
    const k=diaDe(fin), lista=registros.filter(x=>diaDe(x)===k&&x.nombre===fin.nombre), ini=inicioDe(fin);
    resumenDia={lista,cabecera:`Resumen de la jornada · ${fin.nombre} · ${fechaCorta(new Date(fin.iso))}\n`+
      (ini?`Duración jornada: ${durHHMM(new Date(fin.iso)-new Date(ini.iso))}\n`:'')+'\n'};
    LA.dias=new Set([k]);LA.sel=new Set(lista.map(x=>x.id));pintarListado();
    $('sugFin').hidden=false;
  }
  $('sugWa').addEventListener('click',()=>{if(resumenDia)enviarWhatsapp(resumenDia.lista,resumenDia.cabecera)});
  $('sugMail').addEventListener('click',()=>{if(resumenDia)enviarEmail(resumenDia.lista,resumenDia.cabecera,true)});
  $('sugCerrar').addEventListener('click',()=>{$('sugFin').hidden=true});

  /* ---------- Envíos por WhatsApp y Email ---------- */
  // Sin destinatario configurado se abre Configuración con el aviso
  function faltaDestino(campo,aviso){abrir('cfg');$(campo).focus();$('cfgStatus').className='status err';$('cfgStatus').textContent=aviso}
  function abrirWhatsapp(texto){
    if(!cfg.tel)return faltaDestino('telefono','Añade el teléfono de WhatsApp y guarda.');
    window.open(`https://wa.me/${telefonoLimpio(cfg.tel)}?text=${encodeURIComponent(texto)}`,'_blank');
  }
  function abrirEmail(asunto,texto){
    if(!cfg.mail)return faltaDestino('email','Añade el email del destinatario y guarda.');
    const dest=cfg.mail.split(',').map(x=>x.trim()).filter(Boolean).join(',');
    location.href=`mailto:${dest}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}`;
  }
  // Actividades: mismos datos que en pantalla (distancia, área, velocidad y duración), con la ubicación al final
  function textoActividades(lista){
    return lista.map(r=>{
      const d=new Date(r.iso), t=datosRecorrido(r);
      return `Empleado: ${r.nombre}\n${r.actividad?`Actividad: ${r.actividad}\n`:''}Fecha: ${fechaCorta(d)}\nHora: ${hhmm(d)}\n`+
        `Dist.: ${t.km} km\nÁrea: ${t.area} Ha\nVel.: ${t.vel} km/h\nDur.: ${t.dur}\nUbicación: ${r.lat!=null?urlMapa(r):'sin posición'}`;
    }).join('\n\n');
  }
  const enviarWhatsapp=(lista,cabecera='')=>abrirWhatsapp(cabecera+textoActividades(lista));
  // Asunto: Registro [Actividades] [Empleados] [Fechas]; el resumen de fin de jornada usa «Jornada completa»
  const enviarEmail=(lista,cabecera='',resumen=false)=>abrirEmail(
    ['Registro',resumen?'Jornada completa':sinRepetir(lista.map(r=>r.actividad)),sinRepetir(lista.map(r=>r.nombre)),rango(lista,resumen)].filter(Boolean).join(' '),
    cabecera+textoActividades(lista));

  /* ---------- Datos de prueba ---------- */
  // Borra todo lo de hoy (actividades, puntos GPS, incidencias y sus archivos; también los datos de prueba de otros días) y carga solo
  // los datos de prueba: una jornada con 5 actividades y sus puntos GPS, y 10 incidencias (con vídeo, foto, audio, texto, o vacías;
  // tres de ellas con 2 fotos, 2 vídeos y 2 audios cada una).
  async function cargarPrueba(){
    const yo=cfg.nombre||empleadoEj;
    const pasos=[INICIO,'Poda','Riego','Recolección','Otros'];
    // 90 min por actividad; si es de madrugada se acortan para que todo caiga en el día de hoy
    const medianoche=new Date().setHours(0,0,0,0), ahora=Date.now(), hoyK=hoyKey();
    const dur=Math.max(5,Math.min(90,Math.floor((ahora-medianoche)/60000/pasos.length)-1));
    const azar=()=>Math.random()*2-1;
    const nuevos=pasos.map((actividad,i)=>{
      const d=new Date(ahora-(pasos.length-i)*dur*60000), [zLa,zLo]=ZONAS_PRUEBA[actividad];
      return {id:nuevoId(),nombre:yo,actividad,fechaHora:fechaHora(d),iso:d.toISOString(),
        lat:FINCA.lat+zLa+azar()*0.00012,lon:FINCA.lon+zLo+azar()*0.00015,precision:5+Math.round(Math.random()*7),prueba:true};
    });
    // La jornada de prueba termina con Fin Jornada: ninguna actividad queda en curso (si no, seguiría tomando puntos con el GPS real,
    // lejos de la finca, y desvirtuaría el mapa)
    const dFin=new Date(ahora-60000);
    nuevos.push({id:nuevoId(),nombre:yo,actividad:FIN,fechaHora:fechaHora(dFin),iso:dFin.toISOString(),
      lat:FINCA.lat+ZONAS_PRUEBA[FIN][0]+azar()*0.00012,lon:FINCA.lon+ZONAS_PRUEBA[FIN][1]+azar()*0.00015,precision:5+Math.round(Math.random()*7),prueba:true});
    // Otro empleado (Jesús; Angel si el de este móvil es Jesús) con su propia jornada, para ver varios empleados en el Supervisor. La suya
    // sigue abierta, para que «Ahora» tenga a alguien que enseñar
    const otro=yo==='Jesús'?'Angel':'Jesús', zonasOtro=new Map();
    [[INICIO,4,0.0004,-0.0004],['Riego',3,-0.0006,0.0011],['Recolección',1,-0.0010,-0.0006]].forEach(([actividad,k,zLa,zLo])=>{
      const d=new Date(ahora-k*dur*60000), r={id:nuevoId(),nombre:otro,actividad,fechaHora:fechaHora(d),iso:d.toISOString(),
        lat:FINCA.lat+zLa+azar()*0.00012,lon:FINCA.lon+zLo+azar()*0.00015,precision:5+Math.round(Math.random()*7),prueba:true};
      zonasOtro.set(r.id,[zLa,zLo]);nuevos.push(r);
    });
    moviles.set(otro,{gps:60,envio:0});
    nuevos.sort(porHora);
    // 1) Fuera todo lo de hoy y los datos de prueba anteriores
    const sobra=x=>diaDe(x)===hoyK||x.prueba;
    incidencias.filter(sobra).forEach(x=>(x.adjuntos||[]).forEach(a=>media.borrar(a.id)));
    incidencias=incidencias.filter(x=>!sobra(x));
    registros=registros.filter(r=>!sobra(r)).concat(nuevos).sort(porHora);
    const idsQuedan=new Set(registros.map(r=>r.id));
    puntos=puntos.filter(p=>idsQuedan.has(p.registroId));
    pausa=null;store.set(KEY_PAUSA,null);guardarPausaAct(null);actSel=null;
    // 2) Puntos GPS cada 5 min de cada actividad, en su zona de la finca
    nuevos.forEach((r,i)=>{
      if(r.actividad===FIN)return; // Fin Jornada no genera puntos
      const sig=nuevos.slice(i+1).find(x=>x.nombre===r.nombre), hasta=sig?new Date(sig.iso).getTime():ahora; // hasta el siguiente registro del mismo empleado
      const [zLa,zLo]=zonasOtro.get(r.id)||ZONAS_PRUEBA[r.actividad];
      // Paseo al azar alrededor del centro de la zona (≈ ±33 m en latitud, ±35 m en longitud)
      let dLa=r.lat-FINCA.lat-zLa, dLo=r.lon-FINCA.lon-zLo;
      for(let tp=new Date(r.iso).getTime()+PASO_PRUEBA;tp<hasta;tp+=PASO_PRUEBA){
        dLa=Math.max(-0.0003,Math.min(0.0003,dLa+azar()*0.00012));
        dLo=Math.max(-0.0004,Math.min(0.0004,dLo+azar()*0.00015));
        const d=new Date(tp);
        puntos.push({id:nuevoId(),registroId:r.id,nombre:r.nombre,actividad:r.actividad,fechaHora:fechaHora(d),iso:d.toISOString(),
          lat:FINCA.lat+zLa+dLa,lon:FINCA.lon+zLo+dLo,precision:5+Math.round(Math.random()*7),prueba:true});
      }
    });
    guardarPuntos();
    // 3) Incidencias de prueba repartidas a lo largo de la jornada, todas junto a la finca [tipo, texto, dLat, dLon, momento (0-1), adjuntos]
    // (el último valor indica si es del otro empleado)
    const DEF=[
      ['Olivo','Olivo caído por el viento junto al camino principal.',0.00045,-0.00050,.18,['foto'],false],
      ['Riego','Tubería de goteo rota en la línea 7, sale agua.',-0.00040,0.00060,.32,['video'],true],
      ['Vehículo/Herramienta','Se ha roto la tijera de poda, hay que sustituirla.',0.00010,0.00020,.46,['audio'],false],
      ['Acceso/Nave','Puerta de la nave sin cerrar bien: foto, vídeo y audio.',-0.00052,0.00018,.60,['foto','video','audio'],true],
      ['Producto','',0.00030,-0.00035,.74,[],true],
      ['Otros','Revisar el vallado de la parcela norte.',-0.00028,-0.00058,.84,[],false],
      ['Riego','',0.00055,0.00030,.93,[],false],
      // Tres con varios adjuntos de cada clase (2 fotos, 2 vídeos y 2 audios), para probar cómo se ven en el Panel de gestión.
      // Las dos primeras traen además un historial de seguimiento con comentarios de varios días (hace 2 días, ayer y hoy)
      ['Riego','Varias fugas en el cabezal de riego: dejo fotos, vídeos y notas de voz.',-0.00035,0.00042,.25,['foto','foto','video','video','audio','audio'],false,'Pendiente',
        [[2,'Ángel','Avisado el fontanero; viene en un par de días.'],[1,'Isabel','El fontanero pide la referencia de los goteros del cabezal.'],[0,'Ángel','Cambiados los goteros. Falta revisar la presión de la línea 4.']]],
      ['Olivo','Rama grande partida en la parcela sur, cerca del camino de servicio.',0.00038,-0.00022,.55,['foto','video','audio','foto','video','audio'],true,'Resuelta',
        [[1,'Isabel','Señalizada la rama para que nadie pase por debajo.'],[0,'Ángel','Marcada como resuelta. Retirada con la motosierra y el camino limpio.']]],
      ['Vehículo/Herramienta','El tractor pierde aceite por el lado izquierdo; grabo cómo suena el motor.',0.00012,0.00048,.88,['audio','audio','video','video','foto','foto'],false]];
    const span=pasos.length*dur*60000, t0=ahora-span, video=await videoEj();
    let n=0;
    // Fecha de hace n días en el formato del seguimiento del Panel (DD/MM/AAAA)
    const diaSeg=n=>{const d=new Date();d.setDate(d.getDate()-n);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`};
    for(const [tipo,comentario,dLa,dLo,f,adjs,delOtro,estadoSeg,seg] of DEF){
      const d=new Date(t0+span*f);
      const x={id:nuevoId(),nombre:delOtro?otro:yo,tipo,comentario,fechaHora:fechaHora(d),iso:d.toISOString(),
        lat:FINCA.lat+dLa,lon:FINCA.lon+dLo,precision:5+Math.round(Math.random()*7),adjuntos:[],prueba:true};
      if(seg){x.estadoSeg=estadoSeg;x.seguimiento=seg.map(([n,u,t])=>`[${diaSeg(n)}] [${u}] ${t}`).join('\n')}
      const pref=`incidencia_${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
      for(const t of adjs){
        const k=x.adjuntos.filter(a=>a.tipo===t).length; // 2.ª foto, 2.º audio… (tono y título distintos)
        const blob=t==='foto'?await foto(`Foto de prueba${k?' '+(k+1):''} · ${tipo}`):t==='audio'?wav(3,440+60*n+120*k):video;
        if(!blob)continue; // el navegador no pudo generarlo (p. ej. vídeo sin MediaRecorder)
        const id=nuevoId();await media.guardar(id,blob);
        const mime=blob.type||(t==='foto'?'image/jpeg':t==='audio'?'audio/wav':'video/webm');
        x.adjuntos.push({id,tipo:t,mime,nombre:`${pref}_${x.adjuntos.length+1}.${extDe(mime,'')}`,size:blob.size,dur:t==='audio'?3:t==='video'?2:undefined});
      }
      incidencias.push(x);n++;
    }
    incidencias.sort(porHora);
    guardarIncidencias();guardarRegistros();
    // 4) Todas las pestañas con los datos nuevos: Registro, Incidencia y Supervisor
    supSel.emp=supSel.lab=supSel.inc=null;etiquetaFiltros(); // el Supervisor vuelve a mostrarlo todo
    LA.dias=new Set();LA.marcarDias();LA.cal.irA(new Date());
    sigInc='';incSelFilas=new Set();incAbiertas=new Set();
    pintarTodo();pintarIncidencias();actualizarSeguimiento();pintarJornada();pintarNuevaInc();
    abrir('registro');
    aviso('Datos de prueba cargados',`${nuevos.filter(r=>!MARCAS.includes(r.actividad)).length} actividades (jornadas terminadas), ${puntos.filter(p=>p.prueba).length} puntos GPS y ${DEF.length} incidencias de ${cfg.nombre||empleadoEj} y ${otro}`);
  }
  // Sin confirm() del navegador: algunos navegadores (y los integrados en otras apps) lo bloquean
  const cerrarPrueba=()=>{$('boxPrueba').hidden=true};
  function cajaPrueba(texto,conSi){$('boxPruebaTxt').textContent=texto;$('btnPruebaSi').hidden=!conSi;$('btnPruebaNo').textContent=conSi?'Cancelar':'Cerrar';$('boxPrueba').hidden=false}
  async function lanzarPrueba(){
    cerrarPrueba();$('btnActualizar').disabled=true;
    try{await cargarPrueba()}catch(e){console.error(e);cajaPrueba(`No se pudieron cargar los datos de prueba: ${e&&e.message||e}`,false)}
    $('btnActualizar').disabled=false;
  }
  // Datos de prueba (elegidos en el icono Actualizar): si hoy hay datos reales se avisa de que se borrarán
  function pedirPrueba(){
    const hoyK=hoyKey(), n=registros.filter(r=>!r.ejemplo&&!r.prueba&&!r.central&&diaDe(r)===hoyK).length+incidencias.filter(x=>!x.ejemplo&&!x.prueba&&!x.central&&diaDe(x)===hoyK).length;
    if(!n)return lanzarPrueba();
    cajaPrueba(`Se ${n===1?'borrará el registro de hoy':`borrarán los ${n} registros de hoy`} (actividades e incidencias) y se cargarán los datos de prueba. ¿Continuar?`,true);
  }
  $('btnPruebaSi').addEventListener('click',lanzarPrueba);
  $('btnPruebaNo').addEventListener('click',cerrarPrueba);

  /* ---------- Incidencias: adjuntos y visor ---------- */
  // Miniatura de un adjunto: la foto de fondo (blob en memoria, o leída de IndexedDB con su id); vídeo y audio con su icono.
  // urls: se liberan al repintar. Al pulsarla se abre en el visor.
  function miniatura(tipo,{blob,id,dur,texto,conFoto=true,url},urls){
    const b=boton('adj');b.setAttribute('aria-label',VER_ADJ[tipo]);b.title=NOMBRE_ADJ[tipo];
    const fondo=bl=>{const u=URL.createObjectURL(bl);urls.push(u);b.style.backgroundImage=`url("${u}")`;b.innerHTML=''};
    b.innerHTML=(tipo==='foto'&&conFoto?ico('imagen',22):ico(tipo,24))+(dur?`<span class="dura">${mmss(dur)}</span>`:'');
    if(tipo==='foto'&&conFoto){if(blob)fondo(blob);else media.leer(id).then(bl=>{if(bl)fondo(bl)})}
    b.addEventListener('click',async e=>{
      e.preventDefault();e.stopPropagation();
      if(url&&!blob&&!(await media.leer(id))){window.open(url,'_blank');return} // adjunto del fichero central: se abre su enlace de Drive
      abrirVisor(tipo,blob||await media.leer(id),texto());
    });
    return b;
  }
  const textoAdj=(x,ad)=>()=>`${x.tipo} · ${x.fechaHora.slice(0,16)}${ad.size?' · '+tamano(ad.size):''}`;
  function filaAdjuntos(x,urls,conFoto){
    const f=el('div','adjs');
    // En el globo del mapa (conFoto=false) no se carga la foto, solo su icono; al pulsarlo se abre igual
    (x.adjuntos||[]).forEach(ad=>f.appendChild(miniatura(ad.tipo,{id:ad.id,dur:ad.dur,texto:textoAdj(x,ad),conFoto,url:ad.url},urls)));
    return f;
  }

  // Visor a pantalla completa para fotos, vídeos y audios
  let urlVisor=null;
  function abrirVisor(tipo,blob,texto){
    if(tipo==='txt'){ // texto completo de una incidencia (blob es el propio texto)
      cerrarVisor();$('visorMedio').appendChild(el('div','visortxt',blob));$('visorTxt').textContent=texto||'';
      $('visor').hidden=false;$('visorCerrar').focus();return;
    }
    if(!blob){LA.status('Este adjunto ya no está en el móvil.','err');aviso('Este adjunto ya no está en el móvil',null,{err:true,ms:3500});return}
    cerrarVisor();
    urlVisor=URL.createObjectURL(blob);
    const m=el(tipo==='foto'?'img':tipo==='video'?'video':'audio');
    m.src=urlVisor;if(tipo!=='foto'){m.controls=true;m.autoplay=true;m.playsInline=true}else m.alt='Foto de la incidencia';
    $('visorMedio').appendChild(m);$('visorTxt').textContent=texto||'';
    $('visor').hidden=false;$('visorCerrar').focus();
  }
  function cerrarVisor(){
    $('visorMedio').textContent='';$('visor').hidden=true;
    if(urlVisor){URL.revokeObjectURL(urlVisor);urlVisor=null}
  }
  $('visorCerrar').addEventListener('click',cerrarVisor);
  $('visor').addEventListener('click',e=>{if(e.target.id==='visor')cerrarVisor()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('visor').hidden)cerrarVisor()});

  /* ---------- Utilidades de incidencias (Supervisor e Incidencia) ---------- */
  let urlsLista=[]; // URLs temporales de miniaturas en el Supervisor (se revocan solo al repintar Supervisor)
  function resumenAdjuntos(adj){
    const c={foto:0,video:0,audio:0};(adj||[]).forEach(a=>c[a.tipo]++);
    return [[c.foto,'foto'],[c.video,'vídeo'],[c.audio,'audio']].filter(([n])=>n).map(([n,s])=>`${n} ${plural(n,s)}`).join(', ');
  }
  function textoIncidencias(lista){
    return lista.map(x=>{
      const d=new Date(x.iso), adj=resumenAdjuntos(x.adjuntos);
      return `INCIDENCIA: ${x.tipo}\nEmpleado: ${x.nombre}\nFecha: ${fechaCorta(d)}\nHora: ${hhmm(d)}\nUbicación: ${x.lat!=null?urlMapa(x):'sin posición'}`+
        (x.comentario?`\nComentario: ${x.comentario}`:'')+(adj?`\nAdjuntos: ${adj}`+(x.adjuntos||[]).map(a=>`\n· ${a.nombre}`).join(''):'');
    }).join('\n\n');
  }
  // Quita incidencias; sus archivos en IndexedDB se borran solo cuando expira el aviso de DESHACER
  function borrarIncidencias(lista,ids){
    incidencias=incidencias.filter(x=>!ids.has(x.id));guardarIncidencias();
    return {
      deshacer(){incidencias=incidencias.concat(lista).sort(porHora);guardarIncidencias()},
      alFinal(){lista.forEach(x=>(x.adjuntos||[]).forEach(a=>media.borrar(a.id)))}
    };
  }
  function pintarIncidencias(){pintarListadoInc();if(typeof actualizarPendientes==='function')actualizarPendientes()}
  /* ---------- Pestaña Incidencia: tipo en carrusel, foto/vídeo/audio/texto y listado de las incidencias de hoy ---------- */
  let incSel=null, nuevosI=[], urlsNuevosI=[], incOcupadaI=false;
  let incSelFilas=new Set(), incAbiertas=new Set(), sigInc='', urlsListaI=[];
  // Solo se escriben los errores; los mensajes informativos («Grabando audio…», «Obteniendo posición GPS…») no se muestran
  const statusI=(msg,cls)=>{const t=cls==='err'?msg:'', p=$('incTxt');p.textContent=t||'';p.className='jtxt'+(t?' err':'');p.hidden=!t};
  statusI('');

  function construirCarruselInc(){
    const c=$('incCarrusel');c.textContent='';
    if(incSel&&!tiposInc.includes(incSel))incSel=null;
    tiposInc.forEach(n=>{
      const b=el('button','chipact');b.type='button';b.setAttribute('role','radio');b.dataset.inc=n;
      const im=el('img');im.src=iconoInc(n);im.alt='';b.append(im,el('span',null,n));
      b.addEventListener('click',()=>{incSel=incSel===n?null:n;pintarNuevaInc();b.scrollIntoView({inline:'nearest',block:'nearest'})});
      c.appendChild(b);
    });
    pintarNuevaInc();barraCarruselInc();
  }
  // Barra bajo el carrusel (igual que la de actividades)
  function barraCarruselInc(){
    const c=$('incCarrusel'), b=$('incBarra'), i=b.firstChild, mas=c.scrollWidth>c.clientWidth+1;
    b.hidden=!mas;if(!mas)return;
    const w=Math.max(.12,c.clientWidth/c.scrollWidth), max=c.scrollWidth-c.clientWidth;
    i.style.width=(w*100)+'%';i.style.left=((max?c.scrollLeft/max:0)*(1-w)*100)+'%';
  }
  (()=>{
    const c=$('incCarrusel'), b=$('incBarra');
    c.addEventListener('scroll',barraCarruselInc,{passive:true});
    addEventListener('resize',barraCarruselInc);
    const ir=e=>{const r=b.getBoundingClientRect(), f=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));c.scrollLeft=f*(c.scrollWidth-c.clientWidth)};
    b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);ir(e)});
    b.addEventListener('pointermove',e=>{if(b.hasPointerCapture(e.pointerId))ir(e)});
  })();

  // Título con el tipo elegido y botones: REGISTRAR necesita tipo y algo que registrar (texto, foto, vídeo o audio)
  function pintarNuevaInc(){
    document.querySelectorAll('#incCarrusel .chipact').forEach(b=>{b.setAttribute('aria-checked',b.dataset.inc===incSel);b.disabled=incOcupadaI});
    const ti=$('incIcoTit');ti.hidden=!incSel;if(incSel)ti.src=iconoInc(incSel);
    $('incTitulo').textContent=incSel||'Seleccione una incidencia';
    const hay=!!($('iComentario').value.trim()||nuevosI.length);
    // REGISTRAR solo necesita un tipo elegido; el texto y los adjuntos son opcionales
    $('btnIncRegistrar').disabled=incOcupadaI||!incSel;
    // Foto, vídeo, audio y texto solo se activan con un tipo elegido (el audio en grabación sigue activo para poder pararlo)
    ['iFoto','iVideo','iAudio','iTexto'].forEach(id=>{$(id).disabled=!incSel||incOcupadaI});
    if(grabI)$('iAudio').disabled=false;
    if(!incSel){opcFotoI(false);opcVideoI(false)}
    $('btnIncCancelar').disabled=incOcupadaI||(!incSel&&!hay&&!grabI);
    $('btnIncRegistrar').classList.toggle('ocupado',incOcupadaI);
  }

  async function anadirArchivoI(file,durSeg){
    const tipo=tipoDeMime(file.type||'');
    if(!tipo){statusI('Ese archivo no es una foto, un vídeo ni un audio.','err');return}
    const blob=tipo==='foto'?await reducirFoto(file):file;
    nuevosI.push({tipo,blob,mime:blob.type||file.type,nombre:file.name,dur:durSeg});
    if(tipo==='video'&&blob.size>15*1048576)statusI(`El vídeo ocupa ${tamano(blob.size)}: por encima de 15 MB puede fallar al sincronizar con Drive. Mejor vídeos cortos.`,'err');
    else statusI('');
    pintarNuevosI();
  }
  function pintarNuevosI(){
    urlsNuevosI.forEach(u=>URL.revokeObjectURL(u));urlsNuevosI=[];
    const c=$('iAdjNuevos');c.textContent='';
    nuevosI.forEach((a,i)=>{
      const m=miniatura(a.tipo,{blob:a.blob,dur:a.dur,texto:()=>`${NOMBRE_ADJ[a.tipo]} · ${tamano(a.blob.size)}`},urlsNuevosI);
      const q=boton('quitar','✕');q.setAttribute('aria-label','Quitar adjunto');
      q.addEventListener('click',e=>{e.stopPropagation();nuevosI.splice(i,1);pintarNuevosI()});
      m.appendChild(q);c.appendChild(m);
    });
    pintarNuevaInc();
  }
  // Foto y vídeo: hacerlo con la cámara o elegirlo de la galería (solo uno de los dos menús abierto a la vez)
  const opcFotoI=v=>{$('iFotoOpc').hidden=!v;$('iFoto').setAttribute('aria-expanded',v);if(v)opcVideoI(false)};
  const opcVideoI=v=>{$('iVideoOpc').hidden=!v;$('iVideo').setAttribute('aria-expanded',v);if(v)opcFotoI(false)};
  opcFotoI(false);opcVideoI(false);
  $('iFoto').addEventListener('click',()=>opcFotoI($('iFotoOpc').hidden));
  $('iVideo').addEventListener('click',()=>opcVideoI($('iVideoOpc').hidden));
  [['iFotoCamara','iFileFoto'],['iFotoGaleria','iFileGaleria'],['iVideoCamara','iFileVideo'],['iVideoGaleria','iFileVideoGaleria']]
    .forEach(([b,f])=>$(b).addEventListener('click',()=>{opcFotoI(false);opcVideoI(false);$(f).click()}));
  ['iFileFoto','iFileVideo','iFileVideoGaleria','iFileAudio','iFileGaleria'].forEach(id=>$(id).addEventListener('change',async e=>{
    for(const f of [...e.target.files])await anadirArchivoI(f);
    e.target.value='';
  }));
  // Texto: se muestra u oculta el cuadro de escritura
  $('iTexto').addEventListener('click',()=>{const t=$('iComentario');t.hidden=!t.hidden;$('iTexto').setAttribute('aria-expanded',!t.hidden);if(!t.hidden)t.focus()});
  $('iComentario').addEventListener('input',pintarNuevaInc);
  // Audio: se graba en la página (máximo 3 minutos); si el navegador no puede, se abre la grabadora del móvil
  let grabI=null, grabIIni=0, grabITim=null, grabIDescarta=false;
  $('iAudio').addEventListener('click',async()=>{
    if(grabI){grabI.stop();return}
    if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder)){$('iFileAudio').click();return}
    let stream;
    try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}
    catch(e){
      statusI(e.name==='NotAllowedError'?'Permite el micrófono para grabar audio (icono a la izquierda de la dirección, o Ajustes → Apps → GEA - Registro → Permisos).':'No se puede usar el micrófono. Se abre la grabadora del móvil.','err');
      if(e.name!=='NotAllowedError')$('iFileAudio').click();
      return;
    }
    const tipo=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
    const trozos=[];grabIDescarta=false;
    grabI=new MediaRecorder(stream,tipo?{mimeType:tipo}:undefined);
    grabI.ondataavailable=e=>{if(e.data&&e.data.size)trozos.push(e.data)};
    grabI.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop());clearInterval(grabITim);
      const dur=(Date.now()-grabIIni)/1000, mime=(grabI.mimeType||tipo||'audio/webm').split(';')[0];
      grabI=null;$('iAudio').classList.remove('grabando');$('iAudioTxt').textContent='Audio';
      const blob=new Blob(trozos,{type:mime});
      if(!grabIDescarta&&blob.size)anadirArchivoI(new File([blob],`audio.${extDe(mime)}`,{type:mime}),dur);else pintarNuevaInc();
    };
    grabI.start();grabIIni=Date.now();
    $('iAudio').classList.add('grabando');$('iAudioTxt').textContent='Parar 0:00';
    grabITim=setInterval(()=>{
      const s=(Date.now()-grabIIni)/1000;$('iAudioTxt').textContent='Parar '+mmss(s);
      if(s>=180)grabI&&grabI.stop();
    },500);
    statusI('Grabando audio…');pintarNuevaInc();
  });

  // Cancelar: se descarta todo lo preparado
  $('btnIncCancelar').addEventListener('click',()=>{
    if(grabI){grabIDescarta=true;grabI.stop()}
    incSel=null;nuevosI=[];$('iComentario').value='';$('iComentario').hidden=true;$('iTexto').setAttribute('aria-expanded',false);
    opcFotoI(false);opcVideoI(false);pintarNuevosI();statusI('');
  });
  // Registrar: fecha, hora y posición GPS, más tipo, texto y adjuntos
  $('btnIncRegistrar').addEventListener('click',async()=>{
    if(grabI){statusI('Para primero la grabación de audio.','err');return}
    if($('btnIncRegistrar').disabled)return;
    if(!asegurarEmpleado())return;
    statusI('');
    const ahora=new Date();
    const x={id:nuevoId(),nombre:cfg.nombre,tipo:incSel,comentario:$('iComentario').value.trim(),
      fechaHora:fechaHora(ahora),iso:ahora.toISOString(),lat:null,lon:null,precision:null,adjuntos:[]};
    incOcupadaI=true;pintarNuevaInc();statusI('Obteniendo posición GPS…');
    const pos=await pedirPosicion();
    if(pos.error)x.error=pos.error;else Object.assign(x,pos);
    const pref=`incidencia_${ahora.getFullYear()}${pad(ahora.getMonth()+1)}${pad(ahora.getDate())}_${pad(ahora.getHours())}${pad(ahora.getMinutes())}`;
    for(const [i,a] of nuevosI.entries()){
      const id=nuevoId();await media.guardar(id,a.blob);
      x.adjuntos.push({id,tipo:a.tipo,mime:a.mime,nombre:`${pref}_${i+1}.${extDe(a.mime,a.nombre)}`,size:a.blob.size,dur:a.dur?Math.round(a.dur):undefined});
    }
    incidencias.push(x);guardarIncidencias();
    LA.dias=new Set();LA.marcarDias(); // en el Supervisor quedan marcados todos los registros de hoy que se muestran (la nueva incluida)
    nuevosI=[];$('iComentario').value='';$('iComentario').hidden=true;$('iTexto').setAttribute('aria-expanded',false);incSel=null;opcFotoI(false);opcVideoI(false);
    incOcupadaI=false;pintarNuevosI();
    pintarIncidencias();pintarListado();
    if(!pos.error){
      $('ayudaGps').hidden=true;statusI('');if(navigator.vibrate)navigator.vibrate(120);
      aviso(`Incidencia registrada: ${x.tipo}`,`${hhmm(ahora)} · GPS ±${Math.round(x.precision)} m`);
    }else{
      aviso(`Incidencia registrada sin posición: ${x.tipo}`,pos.codigo===0?'Este navegador no da GPS':`GPS: ${x.error}`,{err:true,ms:5000});
      statusI('');
      if(pos.codigo!==0)ayudaUbicacion(pos.codigo);
    }
  });

  // Listado de las incidencias de hoy (las más recientes arriba): tipo, hora, adjuntos y enlace a Google Maps
  const incidenciasHoy=()=>incidencias.filter(x=>!x.ejemplo&&x.nombre===cfg.nombre&&diaDe(x)===hoyKey()).sort((a,b)=>new Date(b.iso)-new Date(a.iso));
  function pintarListadoInc(){
    const lista=incidenciasHoy();
    incSelFilas=new Set([...incSelFilas].filter(id=>lista.some(x=>x.id===id)));
    $('incListado').hidden=!lista.length;
    $('incHerr').hidden=!incSelFilas.size;
    if(!incSelFilas.size)$('incEnvio').hidden=true;
    const todas=lista.length>0&&incSelFilas.size===lista.length;
    $('incTodos').firstChild.firstChild.setAttribute('href',todas?'#i-selnone':'#i-selall');
    $('incTodos').title=todas?'Quitar la selección':'Seleccionar todo';$('incTodos').setAttribute('aria-label',$('incTodos').title);
    const sig=lista.map(x=>`${x.id}|${incSelFilas.has(x.id)}|${incAbiertas.has(x.id)}|${(x.adjuntos||[]).length}|${x.lat!=null}|${x.tipo}|${x.comentario||''}`).join(';');
    if(sig===sigInc)return;sigInc=sig;
    urlsListaI.forEach(u=>URL.revokeObjectURL(u));urlsListaI=[];
    const ol=$('incResumen');ol.textContent='';
    lista.forEach(x=>{
      const li=el('li'), lab=el('label',incSelFilas.has(x.id)?'sel':''), cb=el('input'), im=el('img');
      cb.type='checkbox';cb.checked=incSelFilas.has(x.id);cb.setAttribute('aria-label',`Seleccionar ${x.tipo}`);
      cb.addEventListener('change',()=>{cb.checked?incSelFilas.add(x.id):incSelFilas.delete(x.id);pintarListadoInc()});
      im.src=iconoInc(x.tipo);im.alt='';
      const tx=el('div');tx.appendChild(el('b',null,x.tipo));
      tx.appendChild(el('small',null,hhmm(new Date(x.iso))+(x.comentario?` · ${x.comentario}`:'')));
      const acc=el('div','acc'), nAdj=(x.adjuntos||[]).length, nTot=nAdj+(x.comentario?1:0); // nTot: hay texto o adjuntos que desplegar
      if(nTot){
        const b=boton('ib2');b.title='Ver el texto y los archivos adjuntos';b.setAttribute('aria-label','Ver el texto y los archivos adjuntos');
        b.setAttribute('aria-expanded',incAbiertas.has(x.id));b.innerHTML=ico('clip',18)+(nAdj>1?`<span class="n">${nAdj}</span>`:'');
        b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();incAbiertas.has(x.id)?incAbiertas.delete(x.id):incAbiertas.add(x.id);pintarListadoInc()});
        acc.appendChild(b);
      }
      acc.appendChild(ubicBtn(x));
      lab.append(cb,im,tx,acc);li.appendChild(lab);
      if(nTot&&incAbiertas.has(x.id))li.appendChild(filaAdjuntosTxt(x,urlsListaI,true));
      ol.appendChild(li);
    });
  }
  const incMarcadas=()=>incidencias.filter(x=>incSelFilas.has(x.id)).sort(porHora);
  $('incTodos').addEventListener('click',()=>{const t=incidenciasHoy();incSelFilas=incSelFilas.size===t.length?new Set():new Set(t.map(x=>x.id));pintarListadoInc()});
  $('incCompartir').addEventListener('click',()=>{if(incSelFilas.size)$('incEnvio').hidden=false});
  $('incCancelarEnvio').addEventListener('click',()=>{$('incEnvio').hidden=true});
  // WhatsApp y Email llevan el texto y los adjuntos de cada incidencia marcada. WhatsApp (wa.me) y el correo (mailto) no admiten
  // archivos, así que con adjuntos se abre el menú de compartir del móvil con todo ya cargado; sin adjuntos se abre directamente
  // el WhatsApp o el correo configurados. Si el navegador no puede compartir archivos, se envía solo el texto y se avisa.
  // Devuelve 'ok', 'cancelado' (se cerró el menú de compartir) o 'texto' (solo se pudo enviar el texto)
  // l puede mezclar actividades e incidencias (Supervisor): un solo texto con todas y los adjuntos de las incidencias
  async function enviarUnaInc(l,via){
    const acts=l.filter(x=>!esInc(x)), incs=l.filter(esInc);
    const texto=[acts.length?textoActividades(acts):'',incs.length?textoIncidencias(incs):''].filter(Boolean).join('\n\n');
    const asunto=[incs.length&&!acts.length?'Incidencia':'Registro',sinRepetir(l.map(x=>esInc(x)?x.tipo:x.actividad)),sinRepetir(l.map(x=>x.nombre)),rango(l)].join(' ');
    const soloTexto=()=>{via==='wa'?abrirWhatsapp(texto):abrirEmail(asunto,texto);return 'texto'};
    if(!incs.some(x=>(x.adjuntos||[]).length))return soloTexto();
    const files=[];
    for(const x of incs)for(const a of x.adjuntos||[]){const bl=await media.leer(a.id);if(bl)files.push(new File([bl],a.nombre,{type:a.mime||bl.type}))}
    if(!files.length)return soloTexto();
    // WhatsApp con varios registros en un solo envío puede mostrar solo uno de los textos: se añade el texto completo como archivo
    if(via==='wa'&&l.length>1)files.unshift(new File([texto],acts.length?'Registros.txt':'Incidencias.txt',{type:'text/plain'}));
    const res=await compartirArchivos(files,asunto,texto);
    if(res==='ok'||res==='cancelado')return res;
    aviso('No se pueden adjuntar los archivos desde este navegador','Se envía solo el texto',{err:true,ms:5000});
    return soloTexto();
  }
  async function enviarIncMarcadas(via){
    const l=incMarcadas();if(!l.length)return;
    await enviarUnaInc(l,via); // un solo envío con el texto de todas las incidencias marcadas y todos sus adjuntos
  }
  $('incWa').addEventListener('click',()=>enviarIncMarcadas('wa'));
  $('incMail').addEventListener('click',()=>enviarIncMarcadas('mail'));
  // Eliminar: se quitan al momento (con sus adjuntos) y el aviso ofrece DESHACER durante 8 s
  $('incBorrar').addEventListener('click',()=>{
    const sel=incMarcadas();if(!sel.length)return;
    const ids=new Set(sel.map(x=>x.id)), n=sel.length;
    incidencias=incidencias.filter(x=>!ids.has(x.id));guardarIncidencias();incSelFilas=new Set();$('incEnvio').hidden=true;
    pintarIncidencias();pintarListado();
    aviso(`${n} ${plural(n,'incidencia')} ${plural(n,'eliminada')}`,'Se borra del todo en 8 s',{err:true,ms:8000,
      alCerrar:()=>sel.forEach(x=>(x.adjuntos||[]).forEach(a=>media.borrar(a.id))),
      accion:{texto:'DESHACER',fn:()=>{incidencias=incidencias.concat(sel).sort(porHora);guardarIncidencias();pintarIncidencias();pintarListado()}}});
  });

  // Marcador de una incidencia y su globo (tipo, empleado, fecha, comentario e iconos de los adjuntos)
  function marcadorIncidencia(x,num,capa){
    return L.marker([x.lat,x.lon],{icon:divIcon(crearPinInc(String(num),colorInc(x.tipo)),30,28,15,24),zIndexOffset:500}).bindPopup(()=>{
      const pop=globo(`${num}. ⚠ ${x.tipo}`,[x.nombre,x.fechaHora.slice(0,16),x.comentario]);
      if((x.adjuntos||[]).length)pop.appendChild(filaAdjuntos(x,[],false));
      pop.appendChild(enlaceMaps(x));
      return pop;
    }).addTo(capa);
  }

  /* ---------- Fichero central (Hoja de Google común a todos los empleados) ---------- */
  // Una fila por actividad, incidencia o punto GPS. Se envía solo lo nuevo o lo que ha cambiado (p. ej. la duración de la
  // actividad que estaba en curso); el servicio actualiza por ID, así que nunca hay duplicados. Los ejemplos no se envían.
  const comun=x=>{const d=new Date(x.iso);return {ID:x.id,Empleado:x.nombre,Fecha:diaKey(d),Hora:hhmm(d),'Día semana':DIAS_S[d.getDay()],
    Mes:diaKey(d).slice(0,7),Latitud:x.lat!=null?+x.lat.toFixed(6):'',Longitud:x.lon!=null?+x.lon.toFixed(6):'',
    'Precisión (m)':x.precision!=null?Math.round(x.precision):'','Sin posición (motivo)':x.lat==null?(x.error||'no disponible'):'',
    'Ver en mapa':x.lat!=null?urlMapa(x):'','Fecha y hora ISO':x.iso,'Datos de prueba':x.prueba?'Sí':'No'}};
  const filaActividad=r=>{const t=datosRecorrido(r), esP=r.actividad===PAUSAACT, trab=!MARCAS.includes(r.actividad);
    // Estado «Pausada»: registros de pausa de actividad (con el nombre de la actividad pausada); «Activo»: el resto de tiempo de cada actividad
    return Object.assign(comun(r),{Actividad:(esP?r.pausaDe:r.actividad)||'',Estado:esP?'Pausada':trab?'Activo':t.vivo?'En curso':'Cerrada',
    'Duración':t.n.min,'Min pausada':esP?t.n.min:t.n.pausa,'Min activa':esP?0:t.n.min===''?'':Math.max(0,t.n.min-t.n.pausa),'Pausas':textoPausas(r),'Distancia (km)':t.n.km,'Área (ha)':t.n.ha,'Velocidad (km/h)':t.n.vel,'Puntos GPS':t.n.pts})};
  const filaIncidencia=x=>{const c={foto:0,video:0,audio:0};(x.adjuntos||[]).forEach(a=>c[a.tipo]++);
    return Object.assign(comun(x),{Tipo:x.tipo,Comentario:x.comentario||'',Fotos:c.foto,'Vídeos':c.video,Audios:c.audio,
      'Archivos adjuntos':(x.adjuntos||[]).map(a=>nombreAdjunto(x,a)).join('\n'),'Enlaces adjuntos':(x.adjuntos||[]).map(a=>sync.hecho.adj[a.id]||'').filter(Boolean).join('\n')},
      // Solo los datos de prueba traen seguimiento (Estado y Nota supervisor son del Panel de gestión; el servicio no los pisa en filas ya enviadas)
      x.seguimiento?{Estado:x.estadoSeg||'Pendiente','Nota supervisor':x.seguimiento}:{})};
  const filaPunto=p=>{const d=new Date(p.iso);return {ID:p.id,'ID actividad':p.registroId,Empleado:p.nombre,Actividad:p.actividad,Fecha:diaKey(d),Hora:hhmm(d),
    Latitud:+p.lat.toFixed(6),Longitud:+p.lon.toFixed(6),'Precisión (m)':p.precision!=null?Math.round(p.precision):'','Fecha y hora ISO':p.iso,'Datos de prueba':p.prueba?'Sí':'No'}};
  // Nombre del adjunto en la carpeta Incidencias: fecha_hora_empleado_tipoIncidencia_tipoAdjunto (con número si hay varios del mismo tipo)
  function nombreAdjunto(x,a){
    const d=new Date(x.iso), mismos=(x.adjuntos||[]).filter(b=>b.tipo===a.tipo), n=mismos.length>1?mismos.indexOf(a)+1:'';
    return `${diaKey(d)}_${pad(d.getHours())}${pad(d.getMinutes())}_${limpio(x.nombre)}_${limpio(x.tipo)}_${a.tipo}${n}.${extDe(a.mime||'',a.nombre)}`;
  }
  const firma=f=>hashTexto(JSON.stringify(f));
  function pendientes(){
    // Lo que viene del fichero central (central) ya está allí: nunca se vuelve a enviar
    const act=registros.filter(r=>!r.ejemplo&&!r.central).map(filaActividad).filter(f=>sync.hecho.act[f.ID]!==firma(f));
    const adj=incidencias.filter(x=>!x.ejemplo&&!x.central).flatMap(x=>(x.adjuntos||[]).filter(a=>!sync.hecho.adj[a.id]).map(a=>({x,a})));
    const inc=incidencias.filter(x=>!x.ejemplo&&!x.central).map(filaIncidencia).filter(f=>sync.hecho.inc[f.ID]!==firma(f));
    const pts=puntos.filter(p=>!p.ejemplo&&!p.central&&conPosicion(p)&&!sync.hecho.pts[p.id]).map(filaPunto);
    return {act,inc,pts,adj};
  }
  // Insignia del botón de la nube: actividades e incidencias por enviar
  function actualizarPendientes(){
    let n=0;try{const p=pendientes();n=p.act.length+p.inc.length}catch(e){}
    const b=$('syncPend');b.hidden=!n;b.textContent=n>99?'99+':n;
  }
  // Cada envío lleva la empresa y el token personal de este móvil; el fichero central pone el nombre de quien envía
  const enviar=(datos,timeoutMs=45000)=>pedirServicio(acceso,datos,timeoutMs);
  // Ajustes de este móvil que el Supervisor ve en «Ahora». envio: minutos entre envíos automáticos; 0 = manual, con el botón de la nube
  // (hoy el único modo que hay)
  const ajustesMovil=()=>({gps:intervaloSeg,envio:0});
  let sincronizando=false;
  async function sincronizar(){
    if(sincronizando)return;
    if(!conAcceso()){
      abrir('cfg');$('accCodigo').focus();pintarAcceso();
      aviso(acceso.token?'Acceso no válido':'Móvil sin activar',acceso.token?'Pide al administrador un enlace nuevo':'Pega el enlace de acceso en Configuración',{err:true,ms:6000});return;
    }
    if(!navigator.onLine){aviso('Sin conexión','Sincroniza cuando tengas cobertura',{err:true});return}
    cerrarAviso(); // consolida cualquier borrado pendiente de DESHACER antes de calcular pendientes
    sincronizando=true;$('btnSync').classList.add('girando');
    const guardarHecho=()=>store.set(KEY_SYNC,sync.hecho);
    try{
      let p=pendientes(), subidosAdj=0, fallanAdj=0, errAdj='';
      // 1. Adjuntos, uno a uno (pueden ser grandes); su enlace en Drive va después en la fila de la incidencia.
      // Un adjunto que no sube (cobertura floja, vídeo grande) NO frena el resto: las filas se envían igual y el adjunto
      // se reintenta en la próxima sincronización. Si falla por la red, no se insiste con los demás en esta vuelta.
      for(const [i,{x,a}] of p.adj.entries()){
        const bl=await media.leer(a.id);if(!bl)continue;
        const mb=bl.size/1048576, ms=Math.min(300000,60000+Math.round(bl.size/20)); // ~20 KB/s de margen, máx. 5 min
        aviso('Sincronizando…',`Adjunto ${i+1} de ${p.adj.length} (${mb<0.1?'<0,1':coma(mb,1)} MB)`,{ms:ms+5000});
        try{
          const j=await enviar({tipo:'adjunto',nombre:nombreAdjunto(x,a),mime:a.mime||bl.type,datos:await aBase64(bl)},ms);
          sync.hecho.adj[a.id]=j.url;subidosAdj++;guardarHecho();
        }catch(e){
          if(sinAccesoErr(e.message))throw e;
          fallanAdj=p.adj.length-subidosAdj;errAdj=String(e.message||e).replace(/^Failed to fetch$/,'sin conexión con el servicio');
          if(/tiempo de espera|Failed to fetch|sin conexión|NetworkError/i.test(String(e.message||e)))break;
        }
      }
      // 2. Filas de las tres pestañas, en tandas para no mandar envíos enormes
      p=pendientes();
      const total=p.act.length+p.inc.length+p.pts.length;
      let enviadas=0, rechazadas=0;
      for(let i=0;i<Math.max(p.act.length,p.inc.length,p.pts.length,1);i+=400){
        const t={actividades:p.act.slice(i,i+400),incidencias:p.inc.slice(i,i+400),puntos:p.pts.slice(i,i+400)};
        const nTanda=t.actividades.length+t.incidencias.length+t.puntos.length;
        if(!nTanda)break;
        aviso('Sincronizando…',`${Math.min(total,enviadas+nTanda)} de ${total} filas`,{ms:50000});
        const r=await enviar(Object.assign({ajustes:ajustesMovil()},t),45000);
        // Filas que el fichero central no acepta (mismo ID que una fila de otra persona): se dan por tratadas para no reenviarlas siempre
        ['actividades','incidencias','puntos'].forEach(k=>{rechazadas+=((r[k]||{}).rechazadas||[]).length});
        t.actividades.forEach(f=>{sync.hecho.act[f.ID]=firma(f)});t.incidencias.forEach(f=>{sync.hecho.inc[f.ID]=firma(f)});t.puntos.forEach(f=>{sync.hecho.pts[f.ID]=1});
        enviadas+=nTanda;
        guardarHecho();
      }
      const txt=total||subidosAdj?`${p.act.length} ${plural(p.act.length,'actividad','actividades')}, ${p.inc.length} ${plural(p.inc.length,'incidencia')}, ${p.pts.length} ${plural(p.pts.length,'punto')} GPS`+(subidosAdj?` y ${subidosAdj} ${plural(subidosAdj,'adjunto')}`:''):'No había nada nuevo';
      const avisos=[];
      if(rechazadas)avisos.push(`${rechazadas} ${plural(rechazadas,'fila')} no se ${rechazadas===1?'aceptó':'aceptaron'}: ya existían a nombre de otra persona`);
      if(fallanAdj)avisos.push(`${fallanAdj} ${plural(fallanAdj,'adjunto')} sin subir (${errAdj}); se reintentará al sincronizar de nuevo, mejor con wifi`);
      if(avisos.length)aviso('Sincronizado con avisos',`${txt}. ${avisos.join('. ')}.`,{err:true,ms:10000});
      else aviso('Fichero central al día',txt);
      setTimeout(()=>limpiarMovil(),3600); // solo actúa si la memoria del navegador está cerca de su límite
      avisar('syncEstado',`Última sincronización: ${fechaCorta(new Date())} ${hhmm(new Date())}. ${txt}.`+(avisos.length?' '+avisos.join('. ')+'.':''),avisos.length?'err':'ok');
    }catch(e){
      if(sinAccesoErr(e.message))marcarSinAcceso(e.message);
      aviso('No se pudo sincronizar',String(e.message||e).replace(/^Failed to fetch$/,'sin conexión con el servicio'),{err:true,ms:6000});
      avisar('syncEstado','Error al sincronizar: '+(e.message||e),'err');
    }finally{sincronizando=false;$('btnSync').classList.remove('girando');actualizarPendientes()}
  }
  $('btnSync').addEventListener('click',sincronizar);

  /* ---------- Actualizar desde el fichero central: los días elegidos en el calendario (máximo 3) ---------- */
  // Con un acceso de supervisor o administrador se piden al Registro central las actividades, incidencias y puntos GPS de los días elegidos. Lo que llega
  // se marca como «central»: queda solo en memoria (no ocupa el almacenamiento del móvil), no se vuelve a enviar y nunca arranca el
  // GPS. Los registros propios de este móvil (mismo ID) mandan sobre los del fichero central.
  const pedirCentral=(datos,timeoutMs=45000)=>pedirServicio(acceso,datos,timeoutMs);
  function registroDeCentral(a){
    const d=new Date(a.iso), pausada=a.estado==='Pausada';
    const r={id:a.id,nombre:a.nombre,actividad:pausada?PAUSAACT:a.actividad,fechaHora:fechaHora(d),iso:a.iso,lat:a.lat,lon:a.lon,precision:a.precision,central:true,
      fijo:{pausaMin:a.pausa||0,km:coma(a.km||0),vel:a.vel!=null?coma(a.vel):'–',area:coma(a.ha||0,2),
        n:{km:a.km||0,ha:a.ha||0,vel:a.vel==null?'':a.vel,pts:a.pts||0,pausa:a.pausa||0}}};
    if(pausada)r.pausaDe=a.actividad;
    if(a.prueba)r.prueba=true;
    return r;
  }
  function incidenciaDeCentral(i){
    const d=new Date(i.iso);
    const x={id:i.id,nombre:i.nombre,tipo:i.tipo,comentario:i.comentario||'',fechaHora:fechaHora(d),iso:i.iso,lat:i.lat,lon:i.lon,precision:i.precision,central:true,
      adjuntos:(i.adjuntos||[]).map((a,k)=>({id:`${i.id}_c${k}`,tipo:a.tipo,mime:'',nombre:a.nombre,url:a.url||'',size:0}))};
    if(i.prueba)x.prueba=true;
    return x;
  }
  const centralDias=new Set(); // días ya traídos del fichero central en esta sesión
  let cargandoCentral=false, ahoraPend=false; // ahoraPend: se pulsó «Ahora» con otra consulta en marcha; se repite al acabar
  const rangoDia=k=>{const [y,m,d]=k.split('-').map(Number);return [new Date(y,m-1,d).toISOString(),new Date(y,m-1,d+1).toISOString()]};
  // forzar: el icono Actualizar vuelve a pedir los días elegidos; al elegir días en el calendario solo se piden los que faltan
  async function cargarCentral(forzar){
    if(!puedeVerTodo()){
      if(forzar){abrir('cfg');pintarAcceso()}
      return;
    }
    const dias=[...LA.diasEf()].sort().slice(0,MAX_DIAS).filter(k=>forzar||!centralDias.has(k));
    if(cargandoCentral){if(ahora&&forzar)ahoraPend=true;return}
    if(!dias.length)return;
    if(!navigator.onLine){if(forzar)aviso('Sin conexión',null,{err:true});if(ahora){ahoraEstado='error';LA.pintar()}return}
    cargandoCentral=true;$('btnActualizar').classList.add('girando');
    try{
      const rangos=dias.map(rangoDia), j=await pedirCentral({tipo:'leer',rangos});
      const rMs=rangos.map(([a,b])=>[Date.parse(a),Date.parse(b)]);
      const enRango=x=>{const t=Date.parse(x.iso);return rMs.some(([a,b])=>t>=a&&t<b)};
      // Se quita lo central anterior de esos días y se añade lo nuevo; lo propio de este móvil no se toca
      registros=registros.filter(r=>!(r.central&&enRango(r)));incidencias=incidencias.filter(x=>!(x.central&&enRango(x)));
      puntos=puntos.filter(p=>!(p.central&&enRango(p)));
      const idsR=new Set(registros.map(r=>r.id)), idsI=new Set(incidencias.map(x=>x.id));
      const nuevasR=j.actividades.filter(a=>!idsR.has(a.id)).map(registroDeCentral), nuevasI=j.incidencias.filter(i=>!idsI.has(i.id)).map(incidenciaDeCentral);
      // También se recuperan puntos del servidor para registros propios antiguos cuyos puntos locales se purgaron con limpiarMovil
      const porId=new Map(nuevasR.map(r=>[r.id,r]));
      registros.forEach(r=>{if(r.fijo&&!puntosDe(r).length)porId.set(r.id,r)});
      const nuevosP=[];
      j.puntos.forEach(([reg,seg,lat,lon,pr])=>{
        const r=porId.get(reg);if(!r||lat==null||lon==null)return;
        const d=new Date(seg*1000);
        nuevosP.push({id:`${reg}_${seg}`,registroId:reg,nombre:r.nombre,actividad:r.actividad===PAUSAACT?r.pausaDe:r.actividad,
          fechaHora:fechaHora(d),iso:d.toISOString(),lat,lon,precision:pr,central:true});
      });
      registros=registros.concat(nuevasR).sort(porHora);incidencias=incidencias.concat(nuevasI).sort(porHora);puntos=puntos.concat(nuevosP);
      dias.forEach(k=>centralDias.add(k));
      if(Array.isArray(j.moviles)){moviles.clear();j.moviles.forEach(m=>moviles.set(m.nombre,m))} // un servicio sin actualizar no los manda
      if(!ahoraPend)ahoraEstado='ok';
      LA.marcarDias();supAbiertas.clear();
      pintarListado();pintarIncidencias();
    }catch(e){
      if(sinAccesoErr(e.message))marcarSinAcceso(e.message);
      if(ahora){ahoraEstado='error';LA.pintar()}
      aviso('No se pudo cargar el fichero central',String(e.message||e).replace(/^Failed to fetch$/,'sin conexión con el servicio'),{err:true,ms:6000});
    }finally{
      cargandoCentral=false;$('btnActualizar').classList.remove('girando');
      if(ahoraPend){ahoraPend=false;if(ahora)cargarCentral(true)}
    }
  }
  // Datos reales: se quitan los de prueba (locales) y se vuelven a pedir al fichero central los días elegidos
  function quitarPrueba(){
    if(!registros.some(r=>r.prueba)&&!incidencias.some(x=>x.prueba)&&!puntos.some(p=>p.prueba))return;
    incidencias.filter(x=>x.prueba).forEach(x=>(x.adjuntos||[]).forEach(a=>media.borrar(a.id)));
    registros=registros.filter(r=>!r.prueba);incidencias=incidencias.filter(x=>!x.prueba);
    const ids=new Set(registros.map(r=>r.id));puntos=puntos.filter(p=>!p.prueba&&ids.has(p.registroId));
    guardarRegistros();guardarIncidencias();guardarPuntos();
    sigInc='';incSelFilas=new Set();incAbiertas=new Set();supAbiertas.clear();
    LA.dias=new Set();LA.marcarDias();
    pintarTodo();pintarIncidencias();actualizarSeguimiento();pintarJornada();pintarNuevaInc();
  }
  // Icono Actualizar: pregunta con qué datos
  const cerrarElegirDatos=()=>{$('boxActualizar').hidden=true};
  $('btnActualizar').addEventListener('click',()=>{$('boxActualizar').hidden=false});
  $('btnActNo').addEventListener('click',cerrarElegirDatos);
  $('btnActReales').addEventListener('click',()=>{cerrarElegirDatos();quitarPrueba();centralDias.clear();cargarCentral(true)});
  $('btnActPrueba').addEventListener('click',()=>{cerrarElegirDatos();pedirPrueba()});
  $('cfgBtnPrueba').addEventListener('click',()=>{abrir('registro');pedirPrueba()});
  $('cfgBtnQuitarPrueba').addEventListener('click',()=>{quitarPrueba();aviso('Datos de prueba eliminados',null)});
  LA.alCambiarDias=()=>{if(ahora){ponerAhora(false);LA.pintar()}cargarCentral(false)}; // elegir días en el calendario sale de «Ahora»
  // El icono Actualizar de la cabecera y la pestaña Supervisor dependen del ROL que devuelve el fichero central (supervisor o
  // administrador); los operarios solo manejan sus propios datos (Registro e Incidencia) y tienen «Datos de prueba» en Configuración.
  function mostrarActualizar(){
    const ve=puedeVerTodo();
    $('btnActualizar').hidden=!ve;
    $('btnActReales').hidden=!ve;
    $('boxActualizar').querySelector('h3').textContent=ve?'¿Actualizar con datos reales o de prueba?':'¿Cargar datos de prueba?';
    $('tabReg').hidden=!ve;
    document.querySelector('.tabs').style.gridTemplateColumns=ve?'':'repeat(2,minmax(0,1fr))';
    if(!ve&&pestana==='reg')abrir('registro');
  }
  function quitarCentral(){
    if(!registros.some(r=>r.central)&&!incidencias.some(x=>x.central)&&!puntos.some(p=>p.central)){centralDias.clear();return}
    registros=registros.filter(r=>!r.central);incidencias=incidencias.filter(x=>!x.central);puntos=puntos.filter(p=>!p.central);centralDias.clear();
    LA.dias=new Set();LA.marcarDias();supAbiertas.clear();
    pintarListado();pintarIncidencias();
  }
  mostrarActualizar();
  // Memoria del navegador: unos 5 millones de caracteres por web. Al pasar del 70 % se borran del móvil los puntos GPS
  // ya enviados al fichero central, por días y empezando por el más antiguo, hasta bajar al 50 %. Los de hoy nunca se borran.
  // Antes, cada actividad afectada guarda sus datos calculados (distancia, área, velocidad, duración) para seguir mostrándolos.
  const MEMORIA_LIMITE=3500000, MEMORIA_OBJETIVO=2500000;
  const usoMemoria=()=>{let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}return n};
  function limpiarMovil(forzar=false){
    if(!forzar&&usoMemoria()<MEMORIA_LIMITE)return 0;
    const hoy=hoyKey(), dias=[...new Set(puntos.filter(p=>!p.ejemplo&&sync.hecho.pts[p.id]&&diaDe(p)<hoy).map(diaDe))].sort();
    let total=0;
    limpiando=true;
    try{
      for(const dia of dias){
        const quitar=new Set(puntos.filter(p=>!p.ejemplo&&sync.hecho.pts[p.id]&&diaDe(p)===dia).map(p=>p.id));
        const regs=new Set(puntos.filter(p=>quitar.has(p.id)).map(p=>p.registroId));
        registros.forEach(r=>{if(regs.has(r.id)&&!r.fijo){const d=datosRecorrido(r);r.fijo={pausaMin:d.pausaMin,km:d.km,vel:d.vel,area:d.area,dur:d.dur,n:d.n}}});
        puntos=puntos.filter(p=>!quitar.has(p.id));
        quitar.forEach(id=>{delete sync.hecho.pts[id]});
        total+=quitar.size;
        guardarRegistros();try{localStorage.setItem(KEY_PTS,JSON.stringify(puntos.filter(p=>!p.ejemplo&&!p.central)))}catch(e){}store.set(KEY_SYNC,sync.hecho);
        if(usoMemoria()<MEMORIA_OBJETIVO)break;
      }
      // Poda también entradas huérfanas de sync.hecho (de registros, incidencias o adjuntos ya borrados del móvil)
      const idsR=new Set(registros.map(r=>r.id)), idsI=new Set(incidencias.map(x=>x.id)),
        idsA=new Set(incidencias.flatMap(x=>(x.adjuntos||[]).map(a=>a.id))), idsP=new Set(puntos.map(p=>p.id));
      let podado=false;
      [[sync.hecho.act,idsR],[sync.hecho.inc,idsI],[sync.hecho.adj,idsA],[sync.hecho.pts,idsP]].forEach(([m,s])=>{
        if(!m)return;Object.keys(m).forEach(id=>{if(!s.has(id)){delete m[id];podado=true}});
      });
      if(podado)store.set(KEY_SYNC,sync.hecho);
    }finally{limpiando=false}
    if(total){pintarListado();aviso('Memoria del móvil liberada',`${total} ${plural(total,'punto GPS antiguo borrado','puntos GPS antiguos borrados')}; siguen en el fichero central`)}
    return total;
  }

  /* ---------- Botones (i) ---------- */
  // Cada sección guarda su información complementaria (estado, avisos del mapa…) en un recuadro plegable.
  // Un punto en el botón avisa de que hay información nueva sin leer; los errores abren el recuadro solos.
  document.querySelectorAll('.infobtn').forEach(btn=>{
    const box=$(btn.dataset.info);
    btn.setAttribute('aria-controls',btn.dataset.info);btn.setAttribute('aria-label','Información');btn.title='Información';
    const textos=sel=>[...box.querySelectorAll(sel)].filter(e=>!e.hidden).map(e=>e.textContent.trim()).filter(Boolean);
    const firma=()=>textos('.status,.hint:not(.infovacio)').join('|');
    let vista=firma();
    const poner=abierto=>{box.hidden=!abierto;btn.setAttribute('aria-expanded',abierto);if(abierto)vista=firma();actualizar()};
    function actualizar(){
      box.classList.toggle('vacia',!textos('.status,.hint:not(.infovacio),.seg').length);
      const err=box.querySelector('.status.err');
      if(box.hidden&&err&&err.textContent.trim()&&!err.hidden){poner(true);return}
      btn.dataset.nuevo=box.hidden&&firma()!==''&&firma()!==vista;
    }
    btn.setAttribute('aria-expanded',false);
    btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();poner(box.hidden)});
    new MutationObserver(actualizar).observe(box,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden']});
    actualizar();
  });

  // Los puntos que el GPS real añadió a una actividad de prueba antigua (cuando se quedaba «en curso») caen lejos de la finca y
  // desvirtúan el mapa: se descartan los puntos de registros de prueba a más de 3 km de la finca
  {
    const idsPrueba=new Set(registros.filter(r=>r.prueba).map(r=>r.id)), antes=puntos.length;
    puntos=puntos.filter(p=>!(idsPrueba.has(p.registroId)&&conPosicion(p)&&metrosEntre(p,FINCA)>3000));
    if(puntos.length!==antes)guardarPuntos();
  }
  pausaAct=store.get(KEY_PAUSA_ACT,null);
  pausa=store.get(KEY_PAUSA,null); // la pausa del GPS sobrevive a recargar la página
  pintarEmpleado();
  $('versionTxt').textContent=`Versión ${VERSION}${nativo?' · App Android':' · web'}`;
  if(!nativo&&VERSION_OTRA){const a=$('versionOtra');a.href=VERSION_OTRA.href;a.textContent=VERSION_OTRA.texto;a.hidden=false}
  LA.marcarDias(); // al abrir, todos los registros de hoy marcados: el mapa los enseña todos
  pintarTodo();
  actualizarSeguimiento();
  pintarIncidencias();
  $('panelRegistro').appendChild($('avisosJornada'));construirCarrusel();construirCarruselInc();pintarJornada(); // se abre en la pestaña Registro
  // Enlace de alta (…#alta=CÓDIGO, ya quitado de la dirección al arrancar): se activa el acceso de este móvil
  if(codigoEnlace){
    abrir('cfg');$('accCodigo').value=codigoEnlace;activar(codigoEnlace);
  }else{
    pintarAcceso();
    comprobarAcceso(false); // en segundo plano: si el acceso se revocó o cambió el rol, la App se entera al abrir
  }
  // Manejador del botón/gesto Atrás en Android (invocado desde MainActivity.java)
  window.__geaBack=()=>{
    if(!$('visor').hidden){cerrarVisor();return true}
    if(!$('modalFin').hidden){cerrarConfirmaFin();return true}
    if(!$('modalPausa').hidden){cerrarMenuPausa();return true}
    if(!$('modalPermisoGps').hidden){cerrarPermisoGps();return true}
    if(!$('boxActualizar').hidden){cerrarElegirDatos();return true}
    if(!$('boxPrueba').hidden){cerrarPrueba();return true}
    if(LA.mapaCompleto()){LA.salirMapa();return true}
    if(!$('usuPanelH').hidden){$('usuPanelH').hidden=true;$('btnUsuH').setAttribute('aria-expanded',false);return true}
    if(pestana==='cfg'){abrir(pestanaAntes);return true}
    if(pestana!=='registro'){abrir('registro');return true}
    return false;
  };
  listo=true;
})();
