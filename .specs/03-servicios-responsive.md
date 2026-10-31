# Responsive del texto en Servicios

Fecha: 2026-10-29
Requerimiento: Ajustar el tamaño del texto de los títulos y el cuerpo de las cards de Servicios en mobile/tablet mediante media queries.
Alcance: Ajustar `font-size` de `.svc-card__title` y `.svc-card__desc` en los breakpoints existentes. NO toca el `h1` (ya usa `clamp`). NO cambia el layout de la grilla.
Estatus: revision

***

## Contexto
- `components/views/ServicesPage.tsx`: el `h1` usa `clamp(34px, 4vw, 60px)` inline; los títulos usan `.svc-card__title`, las descripciones `.svc-card__desc`.
- Hoy `app/globals.css` define `.svc-card__title { font-size: clamp(24px, 2.4vw, 34px) }` (línea 659) y `.svc-card__desc { font-size: clamp(11px, 0.9vw, 13px) }` (línea 677).
- Breakpoints existentes en `globals.css`: 900px / 820px / 720px / 640px / 600px / 560px / 480px. El requerimiento pide controlar el texto con media queries, no solo con `clamp`.

## Criterios de aceptación
- Títulos de card legibles y proporcionales en 480/560/720px.
- Descripciones de card legibles y sin desbordar en mobile.
- Los tamaños se definen en `globals.css` con tokens `var(--fs-*)` o `clamp()` coherentes con el resto del archivo, no px sueltos.

## Archivos involucrados
- `app/globals.css` — reglas `.svc-card__title` y `.svc-card__desc` (y `.svc-card__*` si aplica).
- `components/views/ServicesPage.tsx` — solo si hay que mover tamaños inline a CSS.

## Plan de implementación
1. Leer las reglas `.svc-card__*` actuales en `globals.css`.
2. Definir los tamaños objetivo por breakpoint (o un `clamp()` que responda mejor en mobile).
3. Aplicar los cambios en `globals.css`.
4. Verificar en mobile/tablet en el dev server.

## Notas / bloqueos
- Confirmar los tamaños objetivo exactos si hay un diseño de referencia; por defecto se usan los tokens y el patrón fluido existentes.
