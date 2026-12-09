import { ANCHOR_PATH } from '@ancla/site-ui/AnchorMark/data';
import { palette as c } from 'src/sections/christmas/ChristmasPage/data/palette';
import { wrapText } from '../utils/wrapText';
import { drawNativityScene } from './shareScene';

/** Everything printed on the shared image. */
export interface ShareImageContent {
  eyebrow: string;
  title: string;
  /** A value may span lines, split by `\n` (the place: street, then corner). */
  facts: { label: string; value: string }[];
  activities: string;
  /** The wordmark's two lines, as LogoText prints them. */
  logo: { label: string; name: string };
  site: string;
}

/** Story size (WhatsApp / Instagram stories). */
const WIDTH = 1080;
const HEIGHT = 1920;
const CENTER = WIDTH / 2;
const TEXT_WIDTH = 900;
/** Vertical rhythm of the facts: each value line, then the space before the next label. */
const VALUE_LINE = 62;
const FACT_GAP = 72;

const FONTS = {
  title: '84px "Boston Angel Bold", Georgia, serif',
  value: '54px "Boston Angel Regular", Georgia, serif',
  kicker: '30px "Futura No2 D OT Medium", system-ui, sans-serif',
  body: '38px "Futura No2 D OT Medium", system-ui, sans-serif',
  logoName: 'bold 64px "FuturaNo2D", system-ui, sans-serif',
  logoLabel: '26px "Futura No2 D OT Medium", system-ui, sans-serif',
};

/** The site nav's lockup scaled up: anchor 120 px tall, then the wordmark, centred. */
const LOGO = {
  baseline: HEIGHT - 150,
  anchorHeight: 120,
  gap: 44,
  labelRise: 64,
  labelAlpha: 0.65,
};
/** AnchorMark's path box (it is drawn flipped, from a 2514-unit-tall glyph). */
const ANCHOR_BOX = { width: 200, height: 254, scale: 0.10101 };

/** Fixed sprinkle of small stars (x, y, radius) so every image looks the same. */
const SKY: [number, number, number][] = [
  [90, 140, 3],
  [260, 90, 2],
  [430, 210, 2],
  [700, 120, 3],
  [930, 230, 2],
  [160, 480, 2],
  [980, 520, 3],
  [60, 900, 2],
  [1020, 1000, 2],
  [120, 1500, 3],
  [990, 1420, 2],
  [520, 1760, 2],
  [860, 1700, 3],
];

function drawBackground(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, c.night);
  sky.addColorStop(1, c.dusk);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = c.cream;
  for (const [x, y, r] of SKY) {
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The thin four-pointed star with its glow and rays, centred on (x, y). */
function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
): void {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 3.2);
  glow.addColorStop(0, 'rgba(231, 178, 76, 0.45)');
  glow.addColorStop(1, 'rgba(231, 178, 76, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - size * 3.2, y - size * 3.2, size * 6.4, size * 6.4);
  ctx.strokeStyle = 'rgba(242, 205, 122, 0.55)';
  ctx.lineWidth = 3;
  for (const angle of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
    const reach = angle % (Math.PI / 2) === 0 ? size * 2.6 : size * 1.7;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(angle) * reach, y - Math.sin(angle) * reach);
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    ctx.stroke();
  }
  const waist = size * 0.22;
  ctx.fillStyle = c.star;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + waist, y - waist);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x + waist, y + waist);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - waist, y + waist);
  ctx.lineTo(x - size, y);
  ctx.lineTo(x - waist, y - waist);
  ctx.closePath();
  ctx.fill();
}

function drawCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  font: string,
  color: string
): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, CENTER, y);
}

/** Title, facts and the rest, top to bottom; returns nothing, draws in place. */
function drawText(
  ctx: CanvasRenderingContext2D,
  content: ShareImageContent
): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  drawCentered(ctx, content.eyebrow.toUpperCase(), 470, FONTS.kicker, c.star);

  ctx.font = FONTS.title;
  const titleLines = wrapText(
    content.title,
    TEXT_WIDTH,
    (line) => ctx.measureText(line).width
  );
  let y = 560;
  for (const line of titleLines) {
    drawCentered(ctx, line, y, FONTS.title, c.cream);
    y += 96;
  }

  y += 20;
  for (const fact of content.facts) {
    drawCentered(ctx, fact.label.toUpperCase(), y, FONTS.kicker, c.star);
    for (const line of fact.value.split('\n')) {
      y += VALUE_LINE;
      drawCentered(ctx, line, y, FONTS.value, c.cream);
    }
    y += FACT_GAP;
  }
  drawCentered(ctx, content.activities, y + 10, FONTS.body, c.cream);
  drawCentered(ctx, content.site, HEIGHT - 60, FONTS.kicker, c.woolShade);
}

/** Draws `text` letter by letter so it spans exactly `width` (LogoText's justified label). */
function drawJustified(
  ctx: CanvasRenderingContext2D,
  text: string,
  start: { x: number; y: number },
  width: number
): void {
  const letters = [...text];
  const lettersWidth = letters.reduce(
    (sum, letter) => sum + ctx.measureText(letter).width,
    0
  );
  const spacing = (width - lettersWidth) / Math.max(letters.length - 1, 1);
  let x = start.x;
  for (const letter of letters) {
    ctx.fillText(letter, x, start.y);
    x += ctx.measureText(letter).width + spacing;
  }
}

/** The church logo as the site nav shows it: gold anchor beside "IGLESIA BAUTISTA / EL ANCLA". */
function drawLogo(
  ctx: CanvasRenderingContext2D,
  logo: ShareImageContent['logo']
): void {
  const name = logo.name.toUpperCase();
  ctx.font = FONTS.logoName;
  const nameWidth = ctx.measureText(name).width;
  const anchorScale = LOGO.anchorHeight / ANCHOR_BOX.height;
  const anchorWidth = ANCHOR_BOX.width * anchorScale;
  const left = CENTER - (anchorWidth + LOGO.gap + nameWidth) / 2;
  const textLeft = left + anchorWidth + LOGO.gap;

  ctx.save();
  ctx.translate(left, LOGO.baseline - LOGO.anchorHeight + 18);
  ctx.scale(anchorScale, anchorScale);
  ctx.translate(0, ANCHOR_BOX.height);
  ctx.scale(ANCHOR_BOX.scale, -ANCHOR_BOX.scale);
  ctx.fillStyle = c.star;
  ctx.fill(new Path2D(ANCHOR_PATH));
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = c.cream;
  ctx.fillText(name, textLeft, LOGO.baseline);
  ctx.font = FONTS.logoLabel;
  ctx.globalAlpha = LOGO.labelAlpha;
  drawJustified(
    ctx,
    logo.label.toUpperCase(),
    { x: textLeft, y: LOGO.baseline - LOGO.labelRise },
    nameWidth
  );
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
}

/** The invitation as a 1080×1920 PNG, drawn with the brand fonts once they are loaded. */
export async function buildShareImage(
  content: ShareImageContent
): Promise<Blob> {
  await Promise.all(
    Object.values(FONTS).map((font) => document.fonts.load(font))
  );
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  drawBackground(ctx);
  drawStar(ctx, CENTER, 240, 72);
  await drawNativityScene(ctx);
  drawText(ctx, content);
  drawLogo(ctx, content.logo);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not encode the image')),
      'image/png'
    );
  });
}
