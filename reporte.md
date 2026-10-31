# Reporte de implementación — specs 01, 03, 05

Fecha: 2026-10-31
Rama: `refactor/specs-31-10-2026`
Alcance ejecutado: `.specs/01-lazy-loading-vistas.md`, `.specs/03-servicios-responsive.md`, `.specs/05-whatsapp-morado.md`
Fuera de alcance: specs 02 (link LinkedIn) y 04 (video Nosotras) siguen en `pendiente`.

Cada spec se implementó y se commiteó por separado, con su `Estatus` cambiado a `revision`.

---

## 01 — Lazy loading de vistas

Commit: `c0a408a` — *Lazy-load SPA views with React.lazy and Suspense*

Archivos:
- `app/page.tsx`
- `app/globals.css`
- `.specs/01-lazy-loading-vistas.md`

Cambios:
- Las 6 vistas se importan con `lazy(() => import(...))` en vez de import estático.
- El contenido de `<main>` quedó dentro de un único `<Suspense fallback={<ViewFallback lang={lang} />}>`.
- `Header`, `Footer` y `WhatsAppButton` siguen estáticos y se renderizan fuera del boundary.
- Se conserva `key={`${route}-${projectId ?? ''}`}` en `<main>`, así que el remount por ruta y la navegación por hash (back/forward) no cambian.
- `ViewFallback` muestra "Cargando" / "Loading" según `lang`, con `role="status"` y `aria-live="polite"`.
- CSS nuevo en `app/globals.css`: `.view-loading` con `min-height: 60vh` (evita salto de layout) y animación de pulso. Respeta `prefers-reduced-motion`.

Verificación:
- `npx tsc --noEmit` limpio.
- `npm run build` OK (Next 16.2.7 con Turbopack).
- Chunks emitidos comprobados en `.next/static/chunks/`: cada vista tiene su propio archivo (`home-hero` en `13_ulmvhh9l9o.js`, `svc-card` en `1k7d8a_oy506k.js`, `about-hero` en `3xsey99bm0rln.js`, `proj__*` en `2mr3zrk8lszsp.js`, `contact-form` en `3k1twge29vg5m.js`, portafolio en `3gp7upctv-uwm.js`). El chunk de `app/page.tsx` pesa ~12.7 KB.

### Observaciones (no bloqueantes)

1. **HomePage también quedó lazy.** El spec pedía convertir las 6 vistas, así que se hizo. Efecto: la primera carga de `/` ahora hace una petición extra para el chunk de Home antes de pintar el contenido. Si la prioridad es el LCP del home, conviene evaluar dejar `HomePage` estático (o precargarlo con `import()` en el mount). Requiere decisión de producto.
2. **Se usó `React.lazy` + `Suspense`, no `next/dynamic`.** El spec lo marca como equivalente y pide confirmar antes de cambiar al idiomático de Next. Se respetó el "Alcance". Si se prefiere `next/dynamic`, el cambio es mecánico y el resultado es el mismo.
3. **Suspense durante el prerender.** Con App Router la vista también suspende en el render del servidor; el build estático de `/` terminó sin errores y el contenido real se incluye en el HTML. No hay degradación funcional.

---

## 03 — Responsive del texto en Servicios

Commit: `762ba3d` — *Scale services card text per breakpoint*

Archivos:
- `app/globals.css`
- `.specs/03-servicios-responsive.md`

Cambios (solo `.svc-card__title` y `.svc-card__desc`; el `h1` y la grilla no se tocaron):

| Breakpoint | `.svc-card__title` | `.svc-card__desc` |
|---|---|---|
| base (> 900px) | `clamp(24px, 2.4vw, 34px)` (sin cambios) | `clamp(11px, 0.9vw, 13px)` (sin cambios) |
| ≤ 900px (2 columnas) | `clamp(22px, 3vw, 28px)` | `var(--fs-small)` (13px) |
| ≤ 720px | `clamp(20px, 3.6vw, 26px)` | `var(--fs-small)` |
| ≤ 560px (1 columna) | `clamp(24px, 6.5vw, 32px)` | `var(--fs-body)` (16px), `line-height: 1.55` |
| ≤ 480px | `clamp(22px, 6.2vw, 30px)` | `var(--fs-body)`, `line-height: 1.55` |

- En ≤ 560px y ≤ 480px se añadió `overflow-wrap: break-word` en la descripción para evitar desbordes horizontales.
- Los tamaños usan `clamp()` o tokens `var(--fs-*)`, sin px sueltos nuevos.

Verificación:
- `npm run build` OK.

### Bloqueantes

1. **Verificación visual en dispositivo pendiente.** No hay herramienta de navegador automatizado en el repo, así que no se pudo validar el render real en 480 / 560 / 720px. Antes de aprobar hay que revisar en dev server (`npm run dev`) que los títulos no se partan feo en 2 columnas y que la descripción a 16px no sature el panel de 170px de alto.
2. **Sin diseño de referencia.** El spec pide confirmar tamaños objetivo; se usaron los tokens y el patrón fluido del archivo. Si diseño tiene valores exactos, hay que sustituir los `clamp()`.

### Observación

- El panel abierto mide 170px fijos (`.services__grid { --svc-panel-open-h: 170px }`). Con la descripción a 16px el texto hace más scroll interno en mobile. Funciona, pero si molesta se puede subir el alto del panel en ≤ 560px (fuera del alcance de este spec).

---

## 05 — Botón de WhatsApp morado

Commit: `db3ccec` — *Switch floating WhatsApp button to lavender*

Archivos:
- `app/globals.css`
- `.specs/05-whatsapp-morado.md`

Cambios:
- `.whatsapp-float`: `background: #25D366` → `background: var(--lavender)`.
- `color: #FFFFFF` se mantiene, igual que el `:hover` (solo elevación y sombra, sin volver al verde).
- No se tocó la lógica, el enlace ni el componente `WhatsAppButton.tsx`.

Verificación:
- `npm run build` OK.
- `var(--lavender)` (`#7972FA`) no tiene override en `[data-theme="dark"]`, así que el botón mantiene el mismo morado en dark mode y sigue destacando sobre `--bg` (`#050504`).

### Observación (no bloqueante)

- Contraste blanco sobre `#7972FA` = **3.75:1**. Cumple AA para elementos gráficos no textuales (mínimo 3:1), que es el caso del ícono. Si más adelante se añade texto dentro del botón, ese contraste no alcanza el 4.5:1 exigido para texto normal.

---

## Estado general

- 3 commits nuevos, uno por spec, cada uno con el `.specs/*.md` correspondiente en `Estatus: revision`.
- `next-env.d.ts` aparece modificado por `next build` (cambia la referencia de `./.next/dev/types/routes.d.ts` a `./.next/types/routes.d.ts`). Es un artefacto generado y se dejó **fuera** de los commits.
- `.specs/` se versiona desde el commit `c0a408a` (antes no estaba en git).
- Pendientes para aprobar: revisión visual de Servicios en mobile/tablet (bloqueante 1 del spec 03) y confirmación de tamaños con diseño.
