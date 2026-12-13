const END_TOLERANCE_PX = 24;

interface ScrollMetrics {
  offset: number;
  viewportHeight: number;
  contentHeight: number;
}

/** Whether the bottom of the content is on screen (also true when it all fits without scrolling). */
export function isScrolledToEnd({
  offset,
  viewportHeight,
  contentHeight,
}: ScrollMetrics): boolean {
  if (viewportHeight <= 0 || contentHeight <= 0) return false;
  return offset + viewportHeight >= contentHeight - END_TOLERANCE_PX;
}
