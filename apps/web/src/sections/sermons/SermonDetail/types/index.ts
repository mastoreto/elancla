/** The previous or next sermon of a series, already formatted for its link. */
export interface SermonNeighborView {
  title: string;
  dateLabel: string;
  /** Localized path of the sermon page. */
  href: string;
}
