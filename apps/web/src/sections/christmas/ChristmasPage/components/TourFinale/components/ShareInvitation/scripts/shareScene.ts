/**
 * The bottom of the share image: the desert at night with the wise men and the shepherds coming
 * to the stable, drawn from the page's own SVG symbols (the hidden sprite) so the image matches
 * the story. The SVG is rasterised through an <img> and painted on the canvas.
 */

/** Symbols and gradients of the nativity, from the page's hidden sprite. */
function spriteMarkup(): string | null {
  const sprite = document.getElementById('nv-nativity')?.closest('svg');
  if (!sprite) return null;
  const serializer = new XMLSerializer();
  return Array.from(sprite.childNodes)
    .map((node) => serializer.serializeToString(node))
    .join('');
}

const KINGS = [
  { x: 36, y: 1424, width: 82, height: 180, robe: '#5a1c26' },
  { x: 118, y: 1408, width: 90, height: 198, robe: '#1f4a3e' },
  { x: 208, y: 1428, width: 80, height: 176, robe: '#3a2a66' },
];
/** Drawn mirrored (facing left), so x counts from the right edge. */
const SHEPHERDS = [
  { x: 40, y: 1430, width: 100, height: 176, robe: '#5a3f28' },
  { x: 140, y: 1446, width: 90, height: 160, robe: '#3f4a2c' },
];

function sceneSvg(defs: string, width: number, height: number): string {
  const kings = KINGS.map(
    ({ robe, ...box }) =>
      `<use href="#nv-king" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" color="${robe}"/>`
  ).join('');
  const shepherds = SHEPHERDS.map(
    ({ robe, ...box }) =>
      `<use href="#nv-shepherd" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" color="${robe}"/>`
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs>${defs}
<linearGradient id="sh-horizon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7b24c" stop-opacity="0"/><stop offset="1" stop-color="#e7b24c" stop-opacity=".2"/></linearGradient>
<linearGradient id="sh-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a26b" stop-opacity=".75"/><stop offset=".45" stop-color="#3a2818"/><stop offset="1" stop-color="#140c08"/></linearGradient>
<radialGradient id="sh-glow"><stop offset="0" stop-color="#e7b24c" stop-opacity=".45"/><stop offset="1" stop-color="#e7b24c" stop-opacity="0"/></radialGradient>
</defs>
<rect y="1100" width="${width}" height="460" fill="url(#sh-horizon)"/>
<path d="M0 1520 Q300 1470 620 1512 T1080 1496 V1920 H0 Z" fill="#c9a26b" opacity=".18"/>
<path d="M0 1566 Q540 1530 1080 1572 V1920 H0 Z" fill="url(#sh-sand)"/>
<path d="M80 1640 Q200 1626 320 1640 M700 1650 Q820 1636 940 1650 M380 1690 Q480 1678 580 1690" stroke="#3a2818" stroke-opacity=".5" stroke-width="3" fill="none"/>
<ellipse cx="540" cy="1600" rx="330" ry="60" fill="url(#sh-glow)"/>
<use href="#nv-nativity" x="365" y="1368" width="350" height="245"/>
${kings}
<g transform="translate(${width} 0) scale(-1 1)">${shepherds}<use href="#nv-sheep" x="236" y="1556" width="72" height="48"/></g>
</svg>`;
}

/** Paints the scene; if the browser cannot rasterise it, the image simply goes without it. */
export async function drawNativityScene(
  ctx: CanvasRenderingContext2D
): Promise<void> {
  const defs = spriteMarkup();
  if (!defs) return;
  const { width, height } = ctx.canvas;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSvg(defs, width, height))}`;
  try {
    await image.decode();
    ctx.drawImage(image, 0, 0, width, height);
  } catch {
    // Rasterising failed (an old browser): the invitation text still carries the image.
  }
}
