# Lazy loading de vistas

Fecha: 2026-10-29
Requerimiento: Cargar las vistas del SPA de forma diferida (code splitting) para reducir el bundle inicial.
Alcance: Convertir las importaciones estáticas de las vistas en `app/page.tsx` a `React.lazy()` y envolverlas en `<Suspense>`. NO toca `Header`, `Footer` ni `WhatsAppButton` (siguen estáticos). NO toca imágenes (el portafolio ya usa `next/image`).
Estatus: revision

***

## Contexto
- `app/page.tsx` es un client component que importa estáticamente las 6 vistas en las líneas 9–14: `HomePage`, `PortfolioPage`, `ProjectDetailPage`, `ServicesPage`, `AboutPage`, `ContactPage`.
- El `<main>` usa `key={`${route}-${projectId ?? ''}`}` (línea 81), que remonta la vista al cambiar de ruta.
- Hoy todas las vistas se descargan en el bundle inicial aunque solo una se renderiza.

## Criterios de aceptación
- Cada vista se carga como un chunk separado y solo se descarga al navegar a su ruta.
- `Header`, `Footer` y `WhatsAppButton` se renderizan sin esperar a las vistas.
- Al navegar a una vista aún no cargada se muestra un fallback de carga, sin layout shift brusco.
- La navegación por hash (back/forward) y el remount por `key` siguen funcionando igual.

## Archivos involucrados
- `app/page.tsx` — reemplazar los 6 imports estáticos por `lazy(() => import(...))` y envolver el contenido de `<main>` en `<Suspense fallback={…}>`.
- `app/globals.css` — solo si el fallback requiere una clase nueva (spinner/estado mínimo).

## Plan de implementación
1. Definir el fallback de carga (componente simple o estado inline).
2. Reemplazar los imports estáticos por `const X = lazy(() => import('@/components/views/X'))`.
3. Envolver las vistas dentro de `<main>` en `<Suspense fallback={…}>`.
4. Verificar en el dev server: navegar entre rutas y confirmar chunks separados + fallback.

## Notas / bloqueos
- En Next.js la variante idiomática es `next/dynamic`; para una SPA 100% client (`'use client'`) `React.lazy` es válido. Si se prefiere `next/dynamic`, el cambio es equivalente — confirmar antes de implementar.
- El fallback debe ser ligero para no reintroducir carga pesada.
