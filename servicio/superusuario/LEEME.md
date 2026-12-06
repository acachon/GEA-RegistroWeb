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

La **Hoja plantilla** tiene las pestañas Actividades, Incidencias, Puntos GPS, Usuarios y Auditoría, con sus cabeceras
y sin filas. Si se cambian las cabeceras de la App, cambiarlas también en la plantilla.
