import { palette as c } from 'src/sections/christmas/ChristmasPage/data/palette';
import { wrapText } from '../utils/wrapText';

/** Everything printed on the shared image. */
export interface ShareImageContent {
  eyebrow: string;
  title: string;
  facts: { label: string; value: string }[];
  activities: string;
  address: string;
  brand: string;
  site: string;
}

/** Story size (WhatsApp / Instagram stories). */
const WIDTH = 1080;
const HEIGHT = 1920;
const CENTER = WIDTH / 2;
const TEXT_WIDTH = 900;

const FONTS = {
  title: '88px "Boston Angel Bold", Georgia, serif',
  value: '58px "Boston Angel Regular", Georgia, serif',
  kicker: '30px "Futura No2 D OT Medium", system-ui, sans-serif',
  body: '38px "Futura No2 D OT Medium", system-ui, sans-serif',
};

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
  drawCentered(ctx, content.eyebrow.toUpperCase(), 690, FONTS.kicker, c.star);

  ctx.font = FONTS.title;
  const titleLines = wrapText(
    content.title,
    TEXT_WIDTH,
    (line) => ctx.measureText(line).width
  );
  let y = 800;
  for (const line of titleLines) {
    drawCentered(ctx, line, y, FONTS.title, c.cream);
    y += 100;
  }

  y += 70;
  for (const fact of content.facts) {
    drawCentered(ctx, fact.label.toUpperCase(), y, FONTS.kicker, c.star);
    drawCentered(ctx, fact.value, y + 70, FONTS.value, c.cream);
    y += 170;
  }
  drawCentered(ctx, content.activities, y + 20, FONTS.body, c.cream);
  drawCentered(ctx, content.address, y + 80, FONTS.body, c.woolShade);
  drawCentered(
    ctx,
    content.brand.toUpperCase(),
    HEIGHT - 130,
    FONTS.kicker,
    c.star
  );
  drawCentered(ctx, content.site, HEIGHT - 80, FONTS.kicker, c.woolShade);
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
  drawStar(ctx, CENTER, 380, 90);
  drawText(ctx, content);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not encode the image')),
      'image/png'
    );
  });
}
