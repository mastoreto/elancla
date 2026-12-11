export interface IsoDateRange {
  startsOn: string;
  endsOn: string;
}

/**
 * The range after clicking `day` (`yyyy-MM-dd`): the first click sets the start, the second
 * the end; a click before the start, or on a finished range, starts over from that day.
 */
export function nextDateRange(current: IsoDateRange, day: string): IsoDateRange {
  const startsOver = current.startsOn === "" || current.endsOn !== "" || day < current.startsOn;
  return startsOver ? { startsOn: day, endsOn: "" } : { startsOn: current.startsOn, endsOn: day };
}
