#!/usr/bin/env bash
# GEA · Pruebas del servicio multiempresa por rol (Bloque 2). Lanza peticiones reales contra una implementación DE PRUEBA.
#
# Uso:   bash probar-roles.sh /ruta/a/tokens.env
#
# tokens.env (NUNCA en el repositorio: el repositorio es público) define:
#   URL=https://script.google.com/macros/s/…/exec        (implementación de prueba, no la de producción)
#   TENANT=elcaimbo-pruebas
#   T_ADMIN=…   T_SUPER=…   T_OPER=…   T_OPER2=…   T_REVOCADO=…
#
# Escribe filas de prueba («Datos de prueba = Sí», IDs que empiezan por «pr-») en la Hoja de esa empresa, da de alta a una
# persona de prueba («Prueba alta <fecha>»), la revoca y deja la empresa bloqueada 15 minutos para tokens falsos (prueba del límite).

set -u
ENV="${1:?Falta la ruta del archivo de tokens}"
. "$ENV"
OK=0; MAL=0
pedir() { curl -sL "$URL" --data-binary "$1"; }
j() { printf '{"tenant":"%s","token":"%s",%s}' "$TENANT" "$1" "$2"; }
comprobar() { # descripción, respuesta, patrón esperado (grep -E)
  if printf '%s' "$2" | grep -Eq "$3"; then OK=$((OK+1)); echo "OK    $1"; else MAL=$((MAL+1)); echo "FALLO $1"; echo "      → $(printf '%s' "$2" | cut -c1-300)"; fi
}
HOY=$(date -u +%Y-%m-%d); MAN=$(date -u -d tomorrow +%Y-%m-%d 2>/dev/null || date -u -v+1d +%Y-%m-%d)
ISO="${HOY}T12:00:00.000Z"; R="\"rangos\":[[\"${HOY}T00:00:00.000Z\",\"${MAN}T00:00:00.000Z\"]]"; S=$(date +%s)

echo "== Quién soy"
comprobar "administrador" "$(pedir "$(j "$T_ADMIN" '"tipo":"yo"')")" '"rol":"administrador"'
comprobar "supervisor"    "$(pedir "$(j "$T_SUPER" '"tipo":"yo"')")" '"rol":"supervisor"'
comprobar "operario"      "$(pedir "$(j "$T_OPER" '"tipo":"yo"')")" '"rol":"operario"'
comprobar "token revocado → Acceso revocado" "$(pedir "$(j "$T_REVOCADO" '"tipo":"yo"')")" 'Acceso revocado'
comprobar "sin token → error" "$(pedir "{\"tenant\":\"$TENANT\",\"tipo\":\"yo\"}")" 'Falta el token'
comprobar "token de esta empresa en otra inexistente → error" "$(pedir "{\"tenant\":\"no-existe-$S\",\"token\":\"$T_OPER\",\"tipo\":\"yo\"}")" 'Empresa desconocida'

echo "== Escritura: el servidor pone el Empleado"
NOM_OPER=$(pedir "$(j "$T_OPER" '"tipo":"yo"')" | sed -E 's/.*"nombre":"([^"]*)".*/\1/')
NOM_SUPER=$(pedir "$(j "$T_SUPER" '"tipo":"yo"')" | sed -E 's/.*"nombre":"([^"]*)".*/\1/')
comprobar "operario escribe haciéndose pasar por el supervisor" \
  "$(pedir "$(j "$T_OPER" "\"actividades\":[{\"ID\":\"pr-op-$S\",\"Empleado\":\"$NOM_SUPER\",\"Actividad\":\"Riego\",\"Fecha y hora ISO\":\"$ISO\",\"Datos de prueba\":\"Sí\"}]")")" '"nuevas":1'
comprobar "supervisor escribe lo suyo" \
  "$(pedir "$(j "$T_SUPER" "\"actividades\":[{\"ID\":\"pr-su-$S\",\"Actividad\":\"Poda\",\"Fecha y hora ISO\":\"$ISO\",\"Datos de prueba\":\"Sí\"}]")")" '"nuevas":1'
comprobar "operario intenta sobrescribir la fila del supervisor → rechazada" \
  "$(pedir "$(j "$T_OPER" "\"actividades\":[{\"ID\":\"pr-su-$S\",\"Actividad\":\"CAMBIADA\",\"Fecha y hora ISO\":\"$ISO\"}]")")" "\"rechazadas\":\\[\"pr-su-$S\"\\]"
LEE=$(pedir "$(j "$T_SUPER" "\"tipo\":\"leer\",$R")")
comprobar "la fila del operario quedó con SU nombre ($NOM_OPER), no con el del supervisor" "$LEE" "\"id\":\"pr-op-$S\",\"nombre\":\"$NOM_OPER\""
comprobar "la fila del supervisor no cambió" "$LEE" "\"id\":\"pr-su-$S\",\"nombre\":\"$NOM_SUPER\",\"actividad\":\"Poda\""

echo "== Lectura"
LOP=$(pedir "$(j "$T_OPER" "\"tipo\":\"leer\",$R,\"empleados\":[\"$NOM_SUPER\"]")")
comprobar "operario lee lo suyo" "$LOP" "\"id\":\"pr-op-$S\""
if printf '%s' "$LOP" | grep -q "\"nombre\":\"$NOM_SUPER\""; then MAL=$((MAL+1)); echo "FALLO operario ve datos ajenos"; else OK=$((OK+1)); echo "OK    operario NO ve datos ajenos aunque los pida"; fi
comprobar "supervisor lee a todos" "$LEE" "\"id\":\"pr-op-$S\""
comprobar "administrador lee" "$(pedir "$(j "$T_ADMIN" "\"tipo\":\"leer\",$R")")" '"ok":true'

echo "== Seguimiento de incidencias"
pedir "$(j "$T_OPER" "\"incidencias\":[{\"ID\":\"pr-inc-$S\",\"Tipo\":\"Riego\",\"Comentario\":\"Prueba de roles\",\"Fecha y hora ISO\":\"$ISO\",\"Datos de prueba\":\"Sí\"}]")" >/dev/null
comprobar "operario NO anota seguimiento" "$(pedir "$(j "$T_OPER" "\"tipo\":\"estado\",\"id\":\"pr-inc-$S\",\"estado\":\"Resuelta\",\"entrada\":\"x\"")")" 'No tienes permiso'
comprobar "supervisor anota, firmado con su nombre aunque mande otro" \
  "$(pedir "$(j "$T_SUPER" "\"tipo\":\"estado\",\"id\":\"pr-inc-$S\",\"estado\":\"Resuelta\",\"entrada\":\"Revisado en la prueba de roles\",\"usuario\":\"Otro\"")")" "\\[$NOM_SUPER\\] Revisado"

echo "== Personas (solo administrador)"
comprobar "operario NO lista personas"   "$(pedir "$(j "$T_OPER" '"tipo":"usuarios","accion":"listar"')")" 'No tienes permiso'
comprobar "supervisor NO lista personas" "$(pedir "$(j "$T_SUPER" '"tipo":"usuarios","accion":"listar"')")" 'No tienes permiso'
comprobar "supervisor NO da de alta"     "$(pedir "$(j "$T_SUPER" '"tipo":"usuarios","accion":"alta","nombre":"Intruso"')")" 'No tienes permiso'
LIS=$(pedir "$(j "$T_ADMIN" '"tipo":"usuarios","accion":"listar"')")
comprobar "administrador lista personas" "$LIS" '"usuarios":\['
if printf '%s' "$LIS" | grep -Eq '[0-9a-f]{64}'; then MAL=$((MAL+1)); echo "FALLO la lista lleva huellas"; else OK=$((OK+1)); echo "OK    la lista no lleva huellas ni tokens"; fi
ALTA=$(pedir "$(j "$T_ADMIN" "\"tipo\":\"usuarios\",\"accion\":\"alta\",\"nombre\":\"Prueba alta $S\",\"rol\":\"operario\",\"nota\":\"creada por probar-roles.sh\"")")
comprobar "administrador da de alta" "$ALTA" '"token":"[A-Za-z0-9_-]{43}"'
NUEVO=$(printf '%s' "$ALTA" | sed -E 's/.*"token":"([^"]*)".*/\1/'); NID=$(printf '%s' "$ALTA" | sed -E 's/.*"id":"(u[0-9]+)".*/\1/')
comprobar "el token nuevo funciona" "$(pedir "$(j "$NUEVO" '"tipo":"yo"')")" "\"nombre\":\"Prueba alta $S\""
comprobar "nombre repetido → error" "$(pedir "$(j "$T_ADMIN" "\"tipo\":\"usuarios\",\"accion\":\"alta\",\"nombre\":\"prueba ALTA $S\"")")" 'Ya hay una persona'
ROT=$(pedir "$(j "$T_ADMIN" "\"tipo\":\"usuarios\",\"accion\":\"rotar\",\"id\":\"$NID\"")"); NUEVO2=$(printf '%s' "$ROT" | sed -E 's/.*"token":"([^"]*)".*/\1/')
comprobar "rotar: el token viejo deja de valer" "$(pedir "$(j "$NUEVO" '"tipo":"yo"')")" 'Token no válido'
comprobar "rotar: el nuevo vale" "$(pedir "$(j "$NUEVO2" '"tipo":"yo"')")" '"ok":true'
comprobar "revocar" "$(pedir "$(j "$T_ADMIN" "\"tipo\":\"usuarios\",\"accion\":\"revocar\",\"id\":\"$NID\"")")" '"estado":"revocado"'
comprobar "el revocado deja de valer al momento" "$(pedir "$(j "$NUEVO2" '"tipo":"yo"')")" 'Acceso revocado'
AID=$(pedir "$(j "$T_ADMIN" '"tipo":"yo"')" | sed -E 's/.*"id":"(u[0-9]+)".*/\1/')
comprobar "no se puede revocar al único administrador" "$(pedir "$(j "$T_ADMIN" "\"tipo\":\"usuarios\",\"accion\":\"revocar\",\"id\":\"$AID\"")")" 'único administrador'

echo "== Auditoría"
comprobar "supervisor NO ve la auditoría" "$(pedir "$(j "$T_SUPER" '"tipo":"auditoria"')")" 'No tienes permiso'
AUD=$(pedir "$(j "$T_ADMIN" '"tipo":"auditoria","limite":300')")
comprobar "administrador ve la auditoría con altas y rechazos" "$AUD" 'usuarios.alta.*|token revocado'
FUGA=0; for t in "$T_ADMIN" "$T_SUPER" "$T_OPER" "$T_OPER2" "$T_REVOCADO" "$NUEVO" "$NUEVO2"; do printf '%s' "$AUD" | grep -q -- "$t" && FUGA=1; done
if [ $FUGA = 0 ]; then OK=$((OK+1)); echo "OK    la auditoría no contiene ningún token"; else MAL=$((MAL+1)); echo "FALLO la auditoría contiene un token"; fi

echo "== Límite de intentos (deja la empresa 15 min bloqueada para tokens falsos)"
for i in $(seq 1 10); do pedir "$(j "falso-falso-falso-falso-$S-$i" '"tipo":"yo"')" >/dev/null; done
comprobar "tras 10 fallos, un token falso → bloqueo" "$(pedir "$(j "falso-falso-falso-falso-$S-x" '"tipo":"yo"')")" 'Demasiados intentos'
comprobar "…un token bueno sigue entrando" "$(pedir "$(j "$T_OPER" '"tipo":"yo"')")" '"ok":true'

echo; echo "Resultado: $OK bien, $MAL mal"
[ $MAL = 0 ]
