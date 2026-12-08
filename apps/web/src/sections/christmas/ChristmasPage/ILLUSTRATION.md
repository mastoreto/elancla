# Christmas illustration quality bar

The reference scenes are **GazeScene** (everyone praying over the child) and **HerodScene** (Herod
in his palace hall). Every other scene, symbol and tour card is held to the same bar. Before
merging a drawing change, screenshot the scene and check each point.

## 1. People read as people

- Every visible face has features at its size: closed eyes or an eye dot, and a mouth or a
  beard. No blank skin discs.
- Beards are hair: cheek to cheek, down past the chin, with a moustache and the lips showing
  between them. Never a crescent under the mouth (it reads as an open mouth).
- Each role is told apart by what it wears, not only by colour: crowns and gold trim for the
  wise men, headcloth with a band for the shepherds, a veil with a cream edge for Mary, a hood
  and a beard for Joseph.
- Robes have a shade gradient (`nv-shade` from below the light, `nv-robe-shade` under a sky
  light) and at least one trim: belt, hem, collar or stole.

## 2. One light, and it shows

- Each scene has one key light: the star, a fire, a lamp, the manger. Its glow is a radial
  gradient (`nv-flare` family), never a flat circle.
- What is near the light is warmer and brighter; the rest falls off into the night.
- Gold (`star`, `goldLight`) is the accent colour for light and trim, at 0.5–0.9 opacity on
  dark ground so it never shouts over the focal point.

## 3. Depth and ground

- At least three planes: a far plane (dim, low contrast), the middle plane where the action is,
  and a foreground edge.
- Ground is a gradient, never a flat rect, and carries texture where the eye rests: straw,
  tiles, sand ripples, grass tufts.
- Figures stand on the ground with a soft contact shadow (`nv-contact`). Nothing floats.

## 4. Places have architecture

- Buildings show how they are built: parapets, arches, doors, lit windows with a glow, a trim
  line. A palace is a palace: domes, columns, gold.
- Interiors have a back wall, a floor and at least one prop that tells where we are (columns
  and lamps in the palace, beams and a lantern in the stable).

## 5. Readability and contrast

- The focal point (child, star, Herod and his thought) has the highest contrast in the frame.
- Light shapes on light skin or dark shapes on dark robes get a thin outline (`faceShadow` at
  ~0.45) so they keep their edge.
- Text overlays (thought bubbles, captions) sit on a backing dark enough to read them.
- Shapes stay simple and flat (no textures from photos, no outlines on everything): detail
  comes from shape, light and trim, not noise.

## 6. Motion

- Only `transform` and `opacity` animate; looping life (flames, halos, twinkles) is CSS and
  stops with `prefers-reduced-motion`.
