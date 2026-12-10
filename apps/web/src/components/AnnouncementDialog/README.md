# Avisos con tema de evento

Los avisos se cargan en el CRM (**Avisos**). Cada aviso elige un **estilo**:

| Estilo (`theme`) | Cómo se ve | Dónde está el diseño |
|---|---|---|
| `classic` (o ninguno) | Tarjeta clara de la iglesia, foto opcional | `themes/ClassicAnnouncement/` |
| `christmas` | Cielo nocturno, estrellas doradas y el pesebre en su arco, como `/navidad` | `src/sections/christmas/ChristmasAnnouncement/` |
| `challenge` | Papel, sol y cielo, el wordmark del Desafío y su botón, como desafio.elancla.uy | `src/sections/challenge/ChallengeAnnouncement/` |

El título, el texto y el botón son siempre los del CRM (en cada idioma). Lo que cambia es el aspecto.

## Cómo funciona

- `AnnouncementDialog.astro` es solo el **marco**: tamaño, entrada animada, desenfoque del fondo y el
  script que abre o cierra el aviso (`scripts/`). No sabe nada de estética.
- Cada tema es un componente con las mismas props (`types/AnnouncementThemeProps`) que dibuja el
  interior: superficie, botón de cerrar (`data-announcement-close`), título con `id={titleId}`, texto
  y botones. También exporta el color del fondo (`backdrop`) desde su `styles.ts`.
- `themes/index.ts` une cada tema del CRM con su diseño. Si se agrega un tema a
  `ANNOUNCEMENT_THEMES` (`@ancla/contracts`) y no se dibuja aquí, falla el chequeo de tipos.

## Acceso al evento en la barra

Mientras un aviso con **estilo de evento** y **botón** está vigente, la barra de navegación muestra
una pastilla con el nombre del evento (en el celular, primera en el menú) que lleva al enlace del
botón. Sigue ahí aunque la persona cierre el aviso, y desaparece cuando el aviso vence. Si hay
varios, gana el de mayor prioridad (`utils/pickEventShortcut`). Los avisos clásicos no generan
pastilla. Cada tema define la suya junto a su aviso (`ChristmasShortcut`, `ChallengeShortcut`) y la
registra en `EVENT_SHORTCUTS` (`themes/index.ts`). La pastilla del Desafío reemplaza a la pastilla
roja que la barra ya muestra durante una edición activa, para no repetirla.

## Regla: el aviso sigue al diseño del evento

El tema de un evento **vive con el evento** y se arma con **sus propias piezas** (componentes, tokens
de color, clases de tipografía). Por ejemplo, el de Navidad usa `NativityArch`, `StarMark` y
`TOUR_KICKER`/`TOUR_TITLE` de `/navidad`. Así, cuando se rediseña el evento, el aviso cambia con él.

Cuando el evento vive en **otra app** (el Desafío está en `apps/desafio`), sus piezas pasan a
`@ancla/site-ui` y las dos apps las toman de ahí: `styles/challengeBrand.css` (paleta, PP Woodland,
contorno del wordmark), `ChallengeWordmark` y `CHALLENGE_BUTTON`. Es la única forma de que la
identidad del Desafío (D-61) aparezca en el sitio de la iglesia: solo dentro de su aviso.
Las palabras del wordmark del aviso están en `announcements.json` (`challenge`); si cambian en el
Desafío, se cambian ahí también.

Si se rediseña un evento y alguna pieza del aviso no sale de la página (un color suelto, una
ilustración propia), hay que actualizar el tema **en el mismo cambio**.

## Agregar un evento nuevo (Pascua, Desafío…)

1. Diseñar la página o el material del evento.
2. Sumar el valor a `ANNOUNCEMENT_THEMES` en `packages/contracts/src/announcements/announcementConstants.ts`.
3. Crear `src/sections/<evento>/<Evento>Announcement/` con el componente, `styles.ts` (`backdrop`)
   e `index.ts`, reutilizando las piezas de la página del evento.
4. Registrarlo en `themes/index.ts`, con su pastilla para la barra (`EVENT_SHORTCUTS`).
5. Agregar la opción al selector del CRM
   (`apps/crm/app/(dashboard)/announcements/[id]/components/announcement-button-card`).
6. Textos propios del tema (antetítulo, nombre corto de la pastilla) en `i18n/messages/{es,en,pt}/announcements.json`.
