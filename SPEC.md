# SPEC.md — Conteo de Javas

## Objetivo
Aplicación web móvil-first y offline-first para registrar javas de uva por código de cosechador y tandas con hora, pensada para uso en campo (Redmi Note 10 Pro) con legibilidad bajo el sol y cierre rápido sin sumas manuales.

## Archivos y stack
- `index.html`, `style.css`, `app.js` (sin frameworks ni backend).
- Persistencia local en `localStorage`:
  - `conteo_javas_v2`: jornada activa `{ fecha, codigos, ultimaEntrega }`.
  - `conteo_javas_tema`: `"oscuro" | "claro"`.
  - `conteo_javas_perfil_v1`: `{ anotador, grupo, recientes: [{ anotador, grupo }] }` (máx. 3).
  - `conteo_javas_historial_v1`: últimas 3 jornadas archivadas (solo lectura).

## Reglas intocables
- Teclado numérico (`inputmode="numeric"`) en código, cantidad y buscador.
- Las filas de códigos acumulados NO tienen `+1`, `-1` ni `✕` directos; editar o borrar exige abrir el modal del código y confirmar desbloqueo.
- Cada código conserva el arreglo de tandas `{ cantidad, hora, ts }`.
- Ordenamiento sin tope fijo: *Recientes* (por defecto en campo) o *Menor a mayor* (para cierre/informe, saltando códigos ausentes).
- Tema oscuro y claro conmutable desde el encabezado.

## Funciones agregadas
- Pantalla/modal inicial de perfil (**Anotador** y **Grupo**) con arranque rápido si ya existe perfil y accesos rápidos a los últimos 2–3 grupos usados.
- Cabecera con `Anotador · Grupo`, botón para cambiar perfil, **Días anteriores** (hasta 3 jornadas) y **Imprimir / PDF**.
- Detección de cambio de fecha con opción **Archivar y empezar hoy**.
- Vista de impresión (`@media print`) con fondo claro, resumen, totales y desglose de tandas.