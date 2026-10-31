# Video de presentación en Nosotras

Fecha: 2026-10-29
Requerimiento: Agregar un video de presentación en la sección Nosotras, con un estilo visual referente a otra web.
Alcance: Video local en `public/assets/` optimizado con `scripts/optimizar-videos.js` y referenciado como `.optimized.mp4`; sección nueva o inserción en `AboutPage.tsx`. NO cambia el resto del contenido de Nosotras.
Estatus: revision

***

## Contexto
- `components/views/AboutPage.tsx` hoy no tiene video (solo `AboutPhotoRotator` + Ticker + Q&A).
- El proyecto referencia videos optimizados (`.optimized.mp4`) generados por `scripts/optimizar-videos.js`; los originales son gitignored.

## Criterios de aceptación
- La sección Nosotras muestra el video de presentación.
- El video se sirve como `.optimized.mp4` (optimizado), no el archivo fuente.
- El estilo visual sigue el referente indicado.
- Funciona en es/en y respeta dark mode y `prefers-reduced-motion`.

## Archivos involucrados
- `components/views/AboutPage.tsx` — insertar la sección de video.
- `app/globals.css` — estilos de la sección.
- `lib/data.ts` — copy nuevo (es/en) si la sección lleva texto.
- `public/assets/…` — video fuente + `.optimized.mp4`.

## Plan de implementación
1. (Bloqueado) Recibir el video fuente y la web de referencia (estilo).
2. Correr `node scripts/optimizar-videos.js` para generar el `.optimized.mp4`.
3. Insertar la sección en `AboutPage.tsx` + estilos en `globals.css`.
4. Verificar en el dev server.

## Notas / bloqueos
- **Resuelto:** video y referencia entregados. Referencia = https://www.further.group/ (hero video fijo + contenido que sube por encima; bloque `scroll-work_first` pinneado con sticky).
- El video fuente se comprimió a mano (`intro-latente-web-comprimido.mp4`, 720×960, ~19.8 MB) porque `scripts/optimizar-videos.js` no puede correr: no hay `fluent-ffmpeg` ni binario `ffmpeg`. Se referencia ese archivo en vez de un `.optimized.mp4`.
