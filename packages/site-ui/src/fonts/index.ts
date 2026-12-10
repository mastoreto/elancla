// Hashed URLs of the Futura cuts, for `<link rel="preload">`: the same files `brandFonts.css` uses.
import futuraBold from './futura-no2-d-bold.woff2?url';
import futuraMedium from './futura-no2-d-ot-medium.woff2?url';
import woodland from './PPWoodland-Bold.woff2?url';

/** The wordmark's faces, in the order the sites preload them. */
export const BRAND_FONT_URLS: readonly string[] = [futuraMedium, futuraBold];

/** The challenge's display face (D-61), the same file `challengeBrand.css` uses. */
export const CHALLENGE_FONT_URL: string = woodland;
