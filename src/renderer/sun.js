// Local sunrise and sunset from latitude/longitude, with no internet needed (standard sunrise equation).
export function sunTimes(date, lat, lng) {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const start = new Date(date.getFullYear(), 0, 0);
  const N = Math.floor((date - start) / 86400000);
  const lngHour = lng / 15, tz = -date.getTimezoneOffset() / 60;
  const calc = (rising) => {
    const t = N + ((rising ? 6 : 18) - lngHour) / 24;
    const M = 0.9856 * t - 3.289;
    let L = (M + 1.916 * Math.sin(M * rad) + 0.020 * Math.sin(2 * M * rad) + 282.634) % 360; if (L < 0) L += 360;
    let RA = (Math.atan(0.91764 * Math.tan(L * rad)) * deg) % 360; if (RA < 0) RA += 360;
    RA = (RA + Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90) / 15;
    const sinDec = 0.39782 * Math.sin(L * rad), cosDec = Math.cos(Math.asin(sinDec));
    const cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(lat * rad)) / (cosDec * Math.cos(lat * rad));
    if (cosH > 1) return 'polarNight';
    if (cosH < -1) return 'midnightSun';
    const H = (rising ? 360 - Math.acos(cosH) * deg : Math.acos(cosH) * deg) / 15;
    const T = H + RA - 0.06571 * t - 6.622;
    return (((T - lngHour + tz) % 24) + 24) % 24;
  };
  const rise = calc(true), set = calc(false);
  if (rise === 'polarNight' || set === 'polarNight') return { rise: 24, set: 0, polar: 'night' };
  if (rise === 'midnightSun' || set === 'midnightSun') return { rise: 0, set: 24, polar: 'day' };
  return { rise, set, polar: false };
}

// Rough location from the computer's time zone, used until the person sets a city.
export function approxLocation(date = new Date()) {
  return { lat: 40, lng: -date.getTimezoneOffset() / 4, approx: true };
}

export function clock(h) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  const H = mm === 60 ? hh + 1 : hh, M = mm === 60 ? 0 : mm;
  return ((H + 11) % 12 + 1) + ':' + String(M).padStart(2, '0') + (H % 24 >= 12 ? ' pm' : ' am');
}

export function isNightNow(loc, now = new Date()) {
  const sun = sunTimes(now, loc.lat, loc.lng);
  const h = now.getHours() + now.getMinutes() / 60;
  // Usually sunrise comes before sunset on the clock; for a place far from the computer's time zone it can wrap past midnight.
  const night = sun.rise <= sun.set ? (h >= sun.set || h < sun.rise) : (h >= sun.set && h < sun.rise);
  return { night, sun };
}
