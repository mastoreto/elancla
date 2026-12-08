interface EventDateLabels {
  day: string;
  time: string;
}

/** Day and time of an event as people read them, in the church's time zone and the page language. */
export function formatEventDate(
  startsAt: string,
  options: { language: string; timeZone: string }
): EventDateLabels {
  const date = new Date(startsAt);
  const { language, timeZone } = options;
  const day = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(date);
  const time = new Intl.DateTimeFormat(language, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
  return {
    day: day.charAt(0).toLocaleUpperCase(language) + day.slice(1),
    time,
  };
}
