// Real-day play: one game day per calendar day, and the next one opens at local midnight.
(function (root) {
  const dayNumber = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

  // 0 for Monday to 6 for Sunday. Day 0 of the calendar count, 1 January 1970, was a Thursday.
  const weekday = (day) => (day + 3) % 7;

  // Brings a saved run up to today. "last" is the calendar day its current game day belongs to.
  // Calendar days nobody played count as missed. Returns the calendar day the run is now on.
  function catchUp(game, last, today) {
    while (last < today && game.phase !== 'end') {
      if (game.phase === 'play') game.endDay('midnight');
      if (game.phase === 'brief') game.skipDay();
      if (game.phase === 'night') { game.nextDay(); if (game.phase !== 'end') last++; }
    }
    game.events.length = 0;
    return last;
  }

  function untilMidnight(now) {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const minutes = Math.max(1, Math.ceil((next - now) / 60000));
    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
  }

  const api = { dayNumber, weekday, catchUp, untilMidnight };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Daily = api;
})(typeof window !== 'undefined' ? window : globalThis);
