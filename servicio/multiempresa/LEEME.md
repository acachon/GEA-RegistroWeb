# GEA · Servicio multiempresa (Apps Script)

Un único código de Apps Script para **todas las empresas**. Cada empresa tiene su propia Hoja de datos y su propia
carpeta de adjuntos; el servicio abre **solo** la de la empresa (`tenant`) que indica cada petición.
Diseño completo: `Rediseno-Seguridad-Multitenant/02-GEA-Multitenant-y-Superusuario-v1.md`.

> Estado: **Bloque 1** del rediseño. Todavía no hay usuarios ni tokens: cada empresa usa dos claves temporales
> (escritura y lectura) guardadas en su fila de la pestaña Empresas. En el Bloque 2 se sustituyen por un token por persona.

## Piezas

| Pieza | Dónde | Quién la ve |
|---|---|---|
| Código (`Code.gs`) | este repositorio (público) | todo el mundo: **no lleva nada secreto** |
| Hoja «GEA - Panel de Control», pestaña **Empresas** | Drive del proveedor | solo el proveedor |
| ID del Panel de Control | Apps Script → Configuración del proyecto → Propiedades del script → `PANEL_CONTROL_ID` | solo el proveedor |
| Hoja de datos de cada empresa (Actividades, Incidencias, Puntos GPS) | Drive | el proveedor (y, si se quiere, la empresa) |
| Carpeta de adjuntos de cada empresa | Drive | ídem |

## Pestaña Empresas (fila 1 = cabeceras, exactamente así)

| TenantId | Nombre | HojaId | CarpetaIncidencias | Estado | Plan | AdminContacto | Alta | Clave escritura (temporal) | Clave lectura (temporal) |
|---|---|---|---|---|---|---|---|---|---|

- `TenantId`: minúsculas, números y guiones (2-40), p. ej. `elcaimbo-pruebas`.
- `Estado`: `prueba` o `activo` tienen servicio; `suspendido` o `baja`, no.
- Las columnas se buscan por su nombre: se pueden reordenar o añadir otras.
- El servicio recuerda cada fila 1 minuto: un cambio en Empresas tarda hasta 1 minuto en notarse
  (o al momento, ejecutando `comprobarConfiguracion` en el editor).

## Cómo indica cada petición su empresa

- En la dirección: `https://script.google.com/macros/s/…/exec?tenant=elcaimbo-pruebas`
  → la web, la App y el Panel actuales funcionan sin cambios: basta con poner esa dirección en su Configuración.
- O en el cuerpo JSON: `{ "tenant": "elcaimbo-pruebas", … }` (lo usarán la App y el Panel nuevos).

`GET …/exec?tenant=X` responde el nombre de la empresa, o el error si no existe o no está en servicio.

## Instalación (proyecto independiente, no dentro de una Hoja)

1. https://script.google.com → **Nuevo proyecto** → nombre «GEA - Servicio multiempresa».
2. Pegar `Code.gs` entero y guardar.
3. Configuración del proyecto (engranaje): zona horaria `(GMT+01:00) Madrid`; Propiedades del script → `PANEL_CONTROL_ID`
   = ID de la Hoja «GEA - Panel de Control».
4. Ejecutar `comprobarConfiguracion` (autorizar la primera vez) y revisar el Registro de ejecución.
5. Implementar → Nueva implementación → Aplicación web → Ejecutar como «Yo», acceso «Cualquier usuario».
6. Para actualizar: pegar el código nuevo → Implementar → Gestionar implementaciones → lápiz → Versión «Nueva versión».

## Herramientas del editor

- `comprobarConfiguracion`: revisa Panel de Control, cada Hoja y carpeta, y si las claves están puestas (sin mostrarlas).
  También hace que los cambios de Empresas valgan al momento.
- `generarClave`: escribe en el Registro de ejecución una clave aleatoria de 32 caracteres.
