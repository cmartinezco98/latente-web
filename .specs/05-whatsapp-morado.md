# Botón de WhatsApp morado

Fecha: 2026-10-29
Requerimiento: Cambiar el botón flotante de WhatsApp de verde a morado (token lavender).
Alcance: Cambiar el color de fondo de `.whatsapp-float` de `#25D366` a `var(--lavender)`. NO cambia la lógica ni el enlace del botón.
Estatus: revision

***

## Contexto
- `components/WhatsAppButton.tsx` renderiza un `<a className="whatsapp-float">` con un SVG `fill="currentColor"`.
- El color viene de `.whatsapp-float` en `app/globals.css:613-623`; hoy `background: #25D366; color: #FFFFFF` (línea 617).
- El design system ya usa `var(--lavender)` con texto blanco (ej. `CARD_COLORS` en `ServicesPage.tsx`), así que el contraste es consistente.

## Criterios de aceptación
- El botón se ve morado (`var(--lavender)`) con ícono blanco.
- El hover conserva el efecto (elevación/sombra) sin volver al verde.
- En dark mode el botón sigue distinguiéndose y con contraste correcto.
- El cambio usa el token `var(--lavender)`, no un hex nuevo.

## Archivos involucrados
- `app/globals.css` — línea ~617, cambiar `background: #25D366` → `background: var(--lavender)` en `.whatsapp-float`.

## Plan de implementación
1. Editar `background` en `.whatsapp-float`.
2. Revisar que `color: #FFFFFF` siga con buen contraste sobre lavender.
3. Verificar en light y dark mode.

## Notas / bloqueos
- Ninguno. El token `var(--lavender)` ya está definido en `app/globals.css`.
