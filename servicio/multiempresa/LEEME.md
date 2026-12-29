# GEA · Servicio multiempresa (Apps Script)

Un único código de Apps Script para **todas las empresas**. Cada empresa tiene su propia Hoja de datos y su propia
carpeta de adjuntos; el servicio abre **solo** la de la empresa (`tenant`) que indica cada petición.
Cada persona entra con **su propio token**, que solo vale en su empresa y lleva un **rol**.
Diseño completo: `Rediseno-Seguridad-Multitenant/01-…` (roles) y `02-…` (multiempresa).

> Estado: **Bloque 2** del rediseño (identidades, roles, auditoría y límite de intentos).
> Que esté publicado en GitHub **no** lo hace inseguro: sin un token válido el servicio no entrega ni una fila.

## Piezas

| Pieza | Dónde | Quién la ve |
|---|---|---|
| Código (`Code.gs`) | este repositorio (público) | todo el mundo: **no lleva nada secreto** |
| Hoja «GEA - Panel de Control», pestaña **Empresas** | Drive del proveedor | solo el proveedor |
| ID del Panel de Control | Apps Script → Configuración del proyecto → Propiedades del script → `PANEL_CONTROL_ID` | solo el proveedor |
| Hoja de datos de cada empresa: Actividades, Incidencias, Puntos GPS, **Usuarios**, **Auditoría** | Drive | el proveedor (y, si se quiere, la empresa) |
| Carpeta de adjuntos de cada empresa | Drive | ídem |
| Tokens | solo en el móvil o el navegador de cada persona | cada persona el suyo |

## Pestaña Empresas (Panel de Control)

| TenantId | Nombre | HojaId | CarpetaIncidencias | Estado | Plan | AdminContacto | Alta |
|---|---|---|---|---|---|---|---|

- `TenantId`: minúsculas, números y guiones (2-40), p. ej. `elcaimbo-pruebas`.
- `Estado`: `prueba` o `activo` tienen servicio; `suspendido` o `baja`, no.
- El servicio recuerda cada fila 1 minuto (o al momento, ejecutando `comprobarConfiguracion` en el editor).

## Pestaña Usuarios (Hoja de cada empresa)

| ID | Nombre | Rol | Huella del token | Estado | Alta | Último uso | Nota |
|---|---|---|---|---|---|---|---|

- `Rol`: `operario`, `supervisor` o `administrador`. `Estado`: `activo` o `revocado`.
- **El token no se guarda**: solo su huella SHA-256. El token se ve una vez, al dar de alta o al cambiarlo (`rotar`).
  Si alguien lo pierde, se le da uno nuevo; el anterior deja de valer.
- `Nombre` no se repite en la empresa: es el que se graba como «Empleado» en sus registros.
- Si la pestaña no existe, el servicio la crea con estas cabeceras.

## Pestaña Auditoría (Hoja de cada empresa)

Fecha · Usuario ID · Nombre · Rol · Acción · Resultado · Detalle. Nunca guarda tokens.
Anota escrituras, lecturas, adjuntos, seguimiento, cambios de personas, permisos denegados, tokens rechazados y bloqueos.

## Pestaña Móviles (Hoja de cada empresa)

Usuario ID · Nombre · GPS cada (s) · Envío cada (min, 0 = manual) · Último envío. Una fila por persona, con los ajustes que
tenía su móvil en el último envío. Se crea sola con el primer envío de una App que los mande. `leer` los devuelve en `moviles`
(un operario, solo los suyos) y el Supervisor los ve en la vista «Ahora».

## Qué puede hacer cada rol

| Petición (`tipo`) | Operario | Supervisor | Administrador |
|---|---|---|---|
| `yo` (quién soy) | ✅ | ✅ | ✅ |
| escribir (sin `tipo`) — el servidor pone el «Empleado»; no se puede tocar una fila ajena | ✅ | ✅ | ✅ |
| `adjunto` | ✅ | ✅ | ✅ |
| `leer` | solo lo suyo | todos | todos |
| `estado` (seguimiento de incidencias, firmado con su nombre) | ❌ | ✅ | ✅ |
| `usuarios`: `listar`, `alta`, `revocar`, `reactivar`, `rotar`, `rol` | ❌ | ❌ | ✅ |
| `auditoria` | ❌ | ❌ | ✅ |

No se puede revocar ni quitar el rol al **único administrador activo** de una empresa.

## Límite de intentos

Apps Script no da la IP de quien llama, así que los fallos se cuentan **por empresa**: tras 10 tokens no válidos en
10 minutos, durante 15 minutos los tokens no válidos se rechazan sin más («Demasiados intentos fallidos») y no se
siguen anotando. **Los tokens buenos siguen funcionando**, para que nadie pueda dejar sin servicio a una empresa
mandando tokens falsos. Las empresas inexistentes cuentan todas juntas. Adivinar un token es inviable
(43 caracteres aleatorios, unos 256 bits).

## Cómo indica cada petición su empresa y su persona

`POST` con JSON: `{ "tenant": "elcaimbo-pruebas", "token": "…", "tipo": "…", … }`.
El `tenant` también puede ir en la dirección: `…/exec?tenant=elcaimbo-pruebas`.
`GET …/exec?tenant=X` responde el nombre de la empresa (sin token): sirve para la cabecera de la App y el Panel.

## Instalación (proyecto independiente, no dentro de una Hoja)

1. https://script.google.com → **Nuevo proyecto** → nombre «GEA - Servicio multiempresa».
2. Pegar `Code.gs` entero y guardar.
3. Configuración del proyecto (engranaje): zona horaria `(GMT+01:00) Madrid`; Propiedades del script → `PANEL_CONTROL_ID`
   = ID de la Hoja «GEA - Panel de Control».
4. Ejecutar `comprobarConfiguracion` (autorizar la primera vez) y revisar el Registro de ejecución.
5. Implementar → Nueva implementación → Aplicación web → Ejecutar como «Yo», acceso «Cualquier usuario».
6. Para actualizar: pegar el código nuevo → Implementar → Gestionar implementaciones → lápiz → Versión «Nueva versión».

## Pruebas

`pruebas/probar-roles.sh` lanza peticiones reales con cada rol contra una implementación **de prueba**.
Los tokens van en un archivo aparte que **nunca** se sube al repositorio (ver la cabecera del script).

## Herramientas del editor

- `comprobarConfiguracion`: revisa Panel de Control, cada Hoja (crea Usuarios y Auditoría si faltan), su carpeta y
  cuántas personas activas hay por rol, avisando si una empresa no tiene administrador. Nunca muestra tokens ni huellas.
  También hace que los cambios de Empresas valgan al momento y quita los bloqueos por intentos fallidos.
