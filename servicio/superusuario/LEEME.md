# GEA · Panel de Superusuario (Apps Script)

La consola del **proveedor**: ver todas las empresas, suspenderlas o reactivarlas, revisar su personal y su Auditoría,
dar un enlace nuevo a quien lo haya perdido (p. ej. el administrador de un cliente) y **dar de alta empresas nuevas**
en un par de clics. Es un proyecto de Apps Script **aparte** del servicio multiempresa.

## Seguridad

- **No hay claves.** La implementación es «Ejecutar como: **Yo**» y «Quién tiene acceso: **Solo yo**»: Google solo deja
  abrirla a la cuenta del proveedor (pide iniciar sesión). Además, cada función comprueba que quien llama es esa cuenta.
- Lo que hace queda en la pestaña **«Registro superusuario»** del Panel de Control (se crea sola) y, si toca a una
  empresa, también en su **Auditoría**, como «Soporte GEA» (sin el email del proveedor).
- Los tokens nuevos se enseñan **una sola vez** (enlace + QR). En las Hojas solo queda su huella SHA-256.
- Este código es público y no lleva IDs: van en **Propiedades del script**.

## Instalación (una vez)

1. En [script.google.com](https://script.google.com) → **Nuevo proyecto**. Nombre: `GEA - Panel de Superusuario`.
2. Pegar `Code.gs` en el archivo `Código.gs` (borrando lo que trae).
3. **+ → HTML**, nombre `Index` (sin `.html`), y pegar `Index.html`.
4. ⚙ **Configuración del proyecto → Propiedades del script → Añadir**:

   | Propiedad | Valor |
   |---|---|
   | `PANEL_CONTROL_ID` | ID de la Hoja «GEA - Panel de Control» |
   | `PLANTILLA_ID` | ID de la Hoja «GEA - Plantilla empresa» |
   | `CARPETA_CLIENTES_ID` | ID de la carpeta «GEA - Clientes» |
   | `SERVICIO_URL` | dirección `…/exec` del servicio multiempresa |
   | `PANEL_WEB_URL` | `https://acachon.github.io/GEA-Panel/` |

5. **Implementar → Nueva implementación → Aplicación web**: Ejecutar como **Yo**; Quién tiene acceso **Solo yo**.
   Autorizar los permisos (Hojas y Drive) y guardar la dirección `…/exec` en Favoritos. No la compartas.

Para actualizar: pegar el código nuevo e **Implementar → Gestionar implementaciones → ✏ → Versión: Nueva versión**.

## Qué hace

| Botón | Qué pasa |
|---|---|
| **Personal** | Lista de personas de la empresa (sin huellas) y su Auditoría (últimas 100). |
| **Suspender / Reactivar** | Cambia `Estado` en Empresas. El servicio lo nota en como mucho **1 minuto**; no se borra nada. |
| **Pasar a activo** | De `prueba` a `activo` (los dos tienen servicio; es solo informativo). |
| **Enlace nuevo** | Token nuevo para esa persona; el anterior deja de valer. |
| **Revocar / Reactivar** | Corta o devuelve el acceso de esa persona. No deja revocar al único administrador activo. |
| **Dar de alta a alguien** | Persona nueva con su enlace (p. ej. un administrador nuevo si el cliente se quedó sin ninguno). |
| **Nueva empresa** | Carpeta `Nombre (id)` en «GEA - Clientes» con su Hoja (copia de la plantilla, vaciada) y su carpeta `Incidencias`; fila en Empresas con estado `prueba`; primer administrador `u001` con su enlace. |
| **Crear / actualizar instancia demo** | Crea (la primera vez) o reutiliza la empresa fija `demo`, con **Operario 1 / Supervisor 1 / Administrador 1** y un código corto de cada uno a partir del PIN que se pida (O+PIN / S+PIN / A+PIN, p. ej. O1234/S1234/A1234), y carga datos de prueba. |
| **Resetear instancia demo** | Borra todo lo creado durante la demo (actividades, incidencias, puntos GPS, Auditoría y **todos los ficheros** de su carpeta de adjuntos) y vuelve a cargar los datos de prueba. Los códigos no cambian. |

La **Hoja plantilla** tiene las pestañas Actividades, Incidencias, Puntos GPS, Usuarios y Auditoría, con sus cabeceras
y sin filas. Si se cambian las cabeceras de la App, cambiarlas también en la plantilla.

## Instancia de demostración

Pensada para que un comercial o el propio Angel haga una demo en vivo sin tener que repartir enlaces largos ni escanear
un QR en cada móvil:

- Es **siempre la misma empresa** (`TenantId: demo`), con tres personas fijas: Operario 1, Supervisor 1 y Administrador 1.
- Al pulsar **«Crear / actualizar instancia demo»** se pide un PIN de 4 cifras (p. ej. `1234`) y cada persona recibe un
  código corto para teclear a mano en el móvil: `O1234` (operario), `S1234` (supervisor), `A1234` (administrador). El
  código queda también anotado en la columna **Nota** de esa persona, por si se pierde: se puede ver en «Personal».
- **A propósito son códigos cortos y fáciles de adivinar** (10.000 combinaciones): es lo que permite escribirlos a mano
  en una demo. Por eso **nunca se deben usar en una empresa real** — esas siguen dándose de alta con «Nueva empresa»,
  con tokens largos y aleatorios como hasta ahora.
- Se carga automáticamente una jornada de prueba de Operario 1 y otra de Supervisor 1 (actividades, puntos GPS cada 5
  minutos e incidencias de ejemplo), todo marcado «Datos de prueba = Sí», igual que hace la propia App con su botón
  «Datos de prueba» — pero esta carga la hace el Panel de Superusuario directamente en la Hoja, sin necesidad de abrir
  la App ni el Panel del cliente.
- **«Resetear instancia demo»** borra lo que se haya ido creando durante el periodo de pruebas (datos de las tres
  pestañas, Auditoría y los ficheros de la carpeta de adjuntos, aunque se hayan subido fotos o vídeos de verdad durante
  la demo) y vuelve a dejarlo todo en los datos de prueba de fábrica. Las personas y sus códigos no se tocan, así que no
  hace falta volver a repartirlos cada vez que se resetea.
- El borrado de ficheros manda cada fichero a la papelera de Drive (Apps Script no permite un borrado definitivo); la
  papelera se vacía sola a los 30 días, o se puede vaciar a mano antes si hace falta sitio.
