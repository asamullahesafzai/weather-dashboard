/* Weather Dashboard — live Open-Meteo data, charts and interaction logic */

'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const ENDPOINTS = {
  geocode: 'https://geocoding-api.open-meteo.com/v1/search',
  forecast: 'https://api.open-meteo.com/v1/forecast',
  air: 'https://air-quality-api.open-meteo.com/v1/air-quality'
};

const STORAGE = {
  unit: 'wd.unit',
  wind: 'wd.wind',
  favorites: 'wd.favorites',
  last: 'wd.last'
};

const DEFAULT_PLACE = {
  name: 'Peshawar',
  admin1: 'Khyber Pakhtunkhwa',
  country: 'Pakistan',
  latitude: 34.008,
  longitude: 71.57849
};

const CURRENT_FIELDS = [
  'temperature_2m', 'relative_humidity_2m', 'apparent_temperature', 'is_day',
  'precipitation', 'weather_code', 'cloud_cover', 'pressure_msl',
  'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m'
].join(',');

const HOURLY_FIELDS = [
  'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
  'precipitation_probability', 'precipitation', 'weather_code',
  'wind_speed_10m', 'uv_index', 'visibility'
].join(',');

const DAILY_FIELDS = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min',
  'apparent_temperature_max', 'apparent_temperature_min', 'sunrise', 'sunset',
  'uv_index_max', 'precipitation_probability_max', 'wind_speed_10m_max',
  'precipitation_sum'
].join(',');

const CONDITIONS = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Depositing rime fog',
  51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
  56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
  61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  66: 'Light freezing rain', 67: 'Heavy freezing rain',
  71: 'Slight snowfall', 73: 'Moderate snowfall', 75: 'Heavy snowfall',
  77: 'Snow grains', 80: 'Slight rain showers', 81: 'Rain showers',
  82: 'Violent rain showers', 85: 'Slight snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm', 96: 'Storm with hail', 99: 'Storm with heavy hail'
};

const ICON_SHAPES = {
  sun: '<circle cx="32" cy="32" r="12"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M50.4 13.6l-5.7 5.7M19.3 44.7l-5.7 5.7"/>',
  moon: '<path d="M44 43A20 20 0 0 1 21 20a20 20 0 1 0 23 23Z"/>',
  cloud: '<path d="M18 47h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/>',
  partlyDay: '<circle cx="22" cy="20" r="7"/><path d="M22 5v4M22 31v4M7 20h4M33 20h4M11 9l3 3M30 28l3 3M33 9l-3 3M14 28l-3 3"/><path d="M20 53h27a8 8 0 0 0 0-16 12 12 0 0 0-22-3 10 10 0 0 0-5 19Z" fill="#0d1730" fill-opacity=".55"/>',
  partlyNight: '<path d="M27 27A14 14 0 0 1 13 13a14 14 0 1 0 14 14Z"/><path d="M21 53h27a8 8 0 0 0 0-16 12 12 0 0 0-22-3 10 10 0 0 0-5 19Z" fill="#0d1730" fill-opacity=".55"/>',
  fog: '<path d="M18 38h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/><path d="M12 46h40M16 53h32"/>',
  drizzle: '<path d="M18 36h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/><path d="M23 44v4M32 43v6M41 44v4"/>',
  rain: '<path d="M18 35h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/><path d="m23 43-3 9M33 43l-3 9M43 43l-3 9"/>',
  snow: '<path d="M18 35h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/><path d="M23 47h.1M33 51h.1M43 47h.1"/><circle cx="23" cy="47" r="1.6" fill="currentColor"/><circle cx="33" cy="51" r="1.6" fill="currentColor"/><circle cx="43" cy="47" r="1.6" fill="currentColor"/>',
  storm: '<path d="M18 34h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/><path d="m34 39-9 12h8l-4 11 14-16h-9l5-7Z" fill="currentColor" stroke="none"/>',
  hail: '<path d="M18 33h28a9 9 0 0 0 0-18 13 13 0 0 0-24-4 11 11 0 0 0-4 22Z"/><circle cx="23" cy="46" r="3"/><circle cx="33" cy="51" r="3"/><circle cx="43" cy="46" r="3"/>'
};

const MINI_ICONS = {
  thermometer: '<path d="M14 14V5a2 2 0 1 1 4 0v9a6 6 0 1 1-4 0Z"/><path d="M16 10v8"/>',
  droplet: '<path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10Z"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>',
  gauge: '<path d="M4 17a9 9 0 1 1 16 0"/><path d="m12 14 4-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11-2 5 5 0 0 0-1 10Z"/>',
  umbrella: '<path d="M12 3a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9ZM12 12v7a2 2 0 0 0 4 0"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  rain: '<path d="M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11-2 5 5 0 0 0-1 10Z"/><path d="m9 18-1 3M14 18l-1 3"/>'
};

const state = {
  place: null,
  forecast: null,
  air: null,
  unit: localStorage.getItem(STORAGE.unit) === 'f' ? 'f' : 'c',
  windUnit: localStorage.getItem(STORAGE.wind) === 'mph' ? 'mph' : 'kmh',
  favorites: readJSON(STORAGE.favorites, []),
  loading: false,
  requestId: 0,
  geoSeq: 0,
  suggestions: [],
  activeSuggestion: -1,
  chart: null,
  toastTimer: null
};

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value == null ? fallback : value;
  } catch (_) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* storage disabled */ }
}

function isFiniteNumber(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

function round(value, digits = 0) {
  return isFiniteNumber(value) ? Number(value).toFixed(digits) : '—';
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function toCelsius(value) {
  if (!isFiniteNumber(value)) return null;
  const c = Number(value);
  return state.unit === 'f' ? c * 9 / 5 + 32 : c;
}

function tempText(value) {
  const converted = toCelsius(value);
  return converted === null ? '—' : `${Math.round(converted)}°`;
}

function windText(value) {
  if (!isFiniteNumber(value)) return '—';
  const kmh = Number(value);
  return round(state.windUnit === 'mph' ? kmh * 0.621371 : kmh, 1);
}

function distanceText(meters) {
  if (!isFiniteNumber(meters)) return { value: '—', unit: '' };
  const km = Number(meters) / 1000;
  return state.windUnit === 'mph'
    ? { value: round(km * 0.621371, 1), unit: 'mi' }
    : { value: round(km, 1), unit: 'km' };
}

function iconSVG(code, isDay) {
  const c = Number(code);
  let shape = 'cloud';
  if (c === 0) shape = isDay ? 'sun' : 'moon';
  else if (c === 1 || c === 2) shape = isDay ? 'partlyDay' : 'partlyNight';
  else if (c === 3) shape = 'cloud';
  else if (c === 45 || c === 48) shape = 'fog';
  else if ((c >= 51 && c <= 57) || (c >= 80 && c <= 82)) shape = c >= 80 ? 'rain' : 'drizzle';
  else if ((c >= 61 && c <= 67)) shape = 'rain';
  else if ((c >= 71 && c <= 77) || c === 85 || c === 86) shape = 'snow';
  else if (c >= 95) shape = c === 95 ? 'storm' : 'hail';
  const raw = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICON_SHAPES[shape]}</svg>`;
  const holder = document.createElement('span');
  holder.innerHTML = raw;
  return holder.firstElementChild;
}

function toneFor(code) {
  const c = Number(code);
  if (c === 0 || c === 1 || c === 2) return 'clear';
  if (c === 3) return 'cloud';
  if (c === 45 || c === 48) return 'fog';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if (c >= 95) return 'storm';
  return 'rain';
}

function compassPoint(degrees) {
  if (!isFiniteNumber(degrees)) return '—';
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(Number(degrees) / 45) % 8];
}

function uvLabel(uv) {
  if (!isFiniteNumber(uv)) return 'Unknown';
  const v = Number(uv);
  if (v < 3) return 'Low';
  if (v < 6) return 'Moderate';
  if (v < 8) return 'High';
  if (v < 11) return 'Very high';
  return 'Extreme';
}

function aqiInfo(aqi) {
  if (!isFiniteNumber(aqi)) return { label: 'Unavailable', color: 'var(--muted)' };
  const v = Number(aqi);
  if (v <= 50) return { label: 'Good', color: '#22c55e' };
  if (v <= 100) return { label: 'Moderate', color: '#eab308' };
  if (v <= 150) return { label: 'Sensitive groups', color: '#f97316' };
  if (v <= 200) return { label: 'Unhealthy', color: '#ef4444' };
  if (v <= 300) return { label: 'Very unhealthy', color: '#a855f7' };
  return { label: 'Hazardous', color: '#7f1d1d' };
}

function setText(selector, value) {
  const node = $(selector);
  if (node) node.textContent = value;
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { toast.hidden = true; }, 2400);
}

function showError(message) {
  setText('#errorText', message || 'Check your connection and try again.');
  $('#errorPanel').hidden = false;
}

async function fetchJSON(url, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function placeLabel(place) {
  if (!place) return '';
  const region = [place.admin1, place.country].filter(Boolean).join(', ');
  return region ? `${place.name}, ${region}` : place.name;
}

function updateURL(place) {
  try {
    const url = new URL(location.href);
    url.searchParams.set('lat', Number(place.latitude).toFixed(4));
    url.searchParams.set('lon', Number(place.longitude).toFixed(4));
    url.searchParams.set('name', place.name);
    history.replaceState(null, '', url);
  } catch (_) { /* history unavailable */ }
}

function placeKey(place) {
  return `${Number(place.latitude).toFixed(3)},${Number(place.longitude).toFixed(3)}`;
}

function validPlace(place) {
  return place && isFiniteNumber(place.latitude) && isFiniteNumber(place.longitude) && typeof place.name === 'string';
}

/* ---------- Loading ---------- */

function setLoading(loading) {
  state.loading = loading;
  document.body.dataset.loading = String(loading);
  const refresh = $('#refreshBtn');
  refresh.classList.toggle('spinning', loading);
  refresh.disabled = loading;
}

async function loadPlace(place, silent = false) {
  if (!validPlace(place)) return;
  state.place = place;
  const requestId = ++state.requestId;
  writeJSON(STORAGE.last, place);
  updateURL(place);
  $('#errorPanel').hidden = true;
  setLoading(true);
  setText('#placeName', place.name);
  setText('#placeRegion', [place.admin1, place.country].filter(Boolean).join(', '));

  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: CURRENT_FIELDS,
    hourly: HOURLY_FIELDS,
    daily: DAILY_FIELDS,
    timezone: 'auto',
    forecast_days: '7'
  });
  const airParams = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'us_aqi,pm10,pm2_5',
    timezone: 'auto'
  });

  try {
    const [forecastResult, airResult] = await Promise.allSettled([
      fetchJSON(`${ENDPOINTS.forecast}?${params}`),
      fetchJSON(`${ENDPOINTS.air}?${airParams}`, 20000)
    ]);
    if (requestId !== state.requestId) return;
    if (forecastResult.status !== 'fulfilled') throw forecastResult.reason || new Error('Forecast request failed');
    state.forecast = forecastResult.value;
    state.air = airResult.status === 'fulfilled' ? airResult.value : null;
    renderAll();
    if (!state.favorites.some(f => placeKey(f) === placeKey(place))) renderFavorites();
    if (!silent) showToast(`Live weather for ${place.name}`);
  } catch (error) {
    if (requestId !== state.requestId) return;
    showError(error && error.name === 'AbortError'
      ? 'The weather service took too long. Tap Retry to try again.'
      : 'Unable to reach the weather service right now.');
  } finally {
    if (requestId === state.requestId) setLoading(false);
  }
}

/* ---------- Rendering ---------- */

function renderAll() {
  if (!state.forecast) return;
  const data = state.forecast;
  const current = data.current || {};
  const daily = data.daily || {};
  const isDay = Number(current.is_day) !== 0;
  document.body.dataset.weather = toneFor(current.weather_code);
  document.body.dataset.day = isDay ? 'day' : 'night';

  renderHero();
  renderMetrics();
  renderAir();
  renderSun();
  renderWind();
  renderDaily();
  renderHourly();
  renderInsights();
  renderFavorites();
}

function renderHero() {
  const data = state.forecast;
  const current = data.current || {};
  const daily = data.daily || {};
  const isDay = Number(current.is_day) !== 0;
  setText('#placeName', state.place.name);
  setText('#placeRegion', [state.place.admin1, state.place.country].filter(Boolean).join(', '));

  // Show the API's own local timestamp so the display cannot drift from the data
  // when a visitor's device clock is inaccurate.
  const [datePart = '', timePart = ''] = String(current.time || '').split('T');
  const [hour = 0, minute = 0] = timePart.split(':').map(Number);
  const weekday = datePart
    ? new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(`${datePart}T12:00:00`))
    : '';
  const clock = `${String(hour % 12 || 12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  setText('#localTime', [weekday + ',', clock, data.timezone_abbreviation || ''].filter(Boolean).join(' '));

  const icon = $('#heroIcon');
  icon.replaceChildren(iconSVG(current.weather_code, isDay));
  setText('#tempNow', tempText(current.temperature_2m).replace('°', ''));
  setText('#tempUnit', state.unit === 'f' ? 'F' : 'C');
  setText('#conditionText', CONDITIONS[Number(current.weather_code)] || 'Current conditions');
  setText('#tempRange', `Today: ${tempText(daily.temperature_2m_max?.[0])} / ${tempText(daily.temperature_2m_min?.[0])}`);
  setText('#feelsPill', `Feels like ${tempText(current.apparent_temperature)}`);

  const offset = Number(data.utc_offset_seconds || 0);
  const observed = Date.parse(`${current.time}Z`) - offset * 1000;
  if (Number.isFinite(observed)) {
    const minutes = Math.round((Date.now() - observed) / 60000);
    if (minutes <= 1) setText('#updatedPill', 'Updated just now');
    else if (minutes <= 180) setText('#updatedPill', `Updated ${minutes} min ago`);
    else setText('#updatedPill', 'Live data');
  } else {
    setText('#updatedPill', 'Live data');
  }
}

function metricCard(definition) {
  const card = document.createElement('div');
  card.className = 'metric';

  const top = document.createElement('div');
  top.className = 'metric-top';
  const label = document.createElement('span');
  label.className = 'metric-label';
  label.textContent = definition.label;
  const holder = document.createElement('span');
  holder.className = 'metric-icon';
  holder.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${MINI_ICONS[definition.icon] || MINI_ICONS.cloud}</svg>`;
  top.append(label, holder.firstElementChild);

  const value = document.createElement('div');
  value.className = 'metric-value';
  value.textContent = definition.value;
  if (definition.unit) {
    const small = document.createElement('small');
    small.textContent = ` ${definition.unit}`;
    value.append(small);
  }

  const sub = document.createElement('div');
  sub.className = 'metric-sub';
  sub.textContent = definition.sub || '';

  card.append(top, value, sub);
  if (isFiniteNumber(definition.meter)) {
    const meter = document.createElement('div');
    meter.className = 'meter';
    const fill = document.createElement('span');
    fill.style.width = `${clamp(definition.meter, 0, 100)}%`;
    meter.append(fill);
    card.append(meter);
  }
  return card;
}

function renderMetrics() {
  const { current = {}, hourly = {} } = state.forecast;
  const index = hourlyIndex();
  const visibility = distanceText(hourly.visibility?.[index]);
  const precipProb = hourly.precipitation_probability?.[index];
  const uv = hourly.uv_index?.[index];
  const cards = [
    { label: 'Feels like', icon: 'thermometer', value: tempText(current.apparent_temperature), sub: `Actual ${tempText(current.temperature_2m)}` },
    { label: 'Humidity', icon: 'droplet', value: isFiniteNumber(current.relative_humidity_2m) ? `${round(current.relative_humidity_2m)}%` : '—', sub: 'Relative humidity', meter: current.relative_humidity_2m },
    { label: 'Wind', icon: 'wind', value: windText(current.wind_speed_10m), unit: state.windUnit, sub: `Gusts ${windText(current.wind_gusts_10m)}` },
    { label: 'Pressure', icon: 'gauge', value: round(current.pressure_msl, 1), unit: 'hPa', sub: 'At sea level' },
    { label: 'UV index', icon: 'sun', value: round(uv, 1), sub: uvLabel(uv), meter: isFiniteNumber(uv) ? Number(uv) / 11 * 100 : null },
    { label: 'Cloud cover', icon: 'cloud', value: isFiniteNumber(current.cloud_cover) ? `${round(current.cloud_cover)}%` : '—', sub: 'Of the sky', meter: current.cloud_cover },
    { label: 'Rain chance', icon: 'umbrella', value: isFiniteNumber(precipProb) ? `${round(precipProb)}%` : '—', sub: 'This hour', meter: precipProb },
    { label: 'Visibility', icon: 'eye', value: visibility.value, unit: visibility.unit, sub: 'Horizontal range' },
    { label: 'Precipitation', icon: 'rain', value: round(current.precipitation, 2), unit: 'mm', sub: 'Latest interval' }
  ];
  $('#metrics').replaceChildren(...cards.map(metricCard));
}

function renderAir() {
  const current = state.air?.current || {};
  const info = aqiInfo(current.us_aqi);
  setText('#aqiValue', isFiniteNumber(current.us_aqi) ? round(current.us_aqi) : '--');
  setText('#aqiLabel', info.label);
  $('#aqiLabel').style.color = info.color;
  $('#aqiFill').style.width = `${clamp(Number(current.us_aqi || 0) / 300 * 100, 0, 100)}%`;
  setText('#pm25', isFiniteNumber(current.pm2_5) ? `${round(current.pm2_5, 1)} µg/m³` : '—');
  setText('#pm10', isFiniteNumber(current.pm10) ? `${round(current.pm10, 1)} µg/m³` : '—');
}

function sunPosition(currentTime, sunrise, sunset) {
  const now = Date.parse(currentTime);
  const start = Date.parse(sunrise);
  const end = Date.parse(sunset);
  if (![now, start, end].every(Number.isFinite)) return { t: 0.5, daylight: null, night: false };
  const t = clamp((now - start) / (end - start || 1), 0, 1);
  const minutes = Math.max(0, Math.round((end - start) / 60000));
  return { t, daylight: minutes, night: now < start || now > end };
}

function renderSun() {
  const { current = {}, daily = {} } = state.forecast;
  const sunrise = daily.sunrise?.[0];
  const sunset = daily.sunset?.[0];
  const position = sunPosition(current.time, sunrise, sunset);
  const t = position.t;
  const x = (1 - t) ** 2 * 12 + 2 * (1 - t) * t * 120 + t ** 2 * 228;
  const y = (1 - t) ** 2 * 96 + 2 * (1 - t) * t * -14 + t ** 2 * 96;
  for (const id of ['#sunDot', '#sunGlow']) {
    $(id).setAttribute('cx', x.toFixed(1));
    $(id).setAttribute('cy', y.toFixed(1));
  }
  const format = value => value ? new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '—';
  setText('#sunrise', format(sunrise));
  setText('#sunset', format(sunset));
  if (position.daylight !== null) {
    const h = Math.floor(position.daylight / 60);
    const m = position.daylight % 60;
    setText('#dayLength', `${h}h ${m}m of daylight`);
  } else {
    setText('#dayLength', '—');
  }
}

function renderWind() {
  const { current = {} } = state.forecast;
  setText('#windDir', compassPoint(current.wind_direction_10m));
  setText('#windDirDeg', isFiniteNumber(current.wind_direction_10m)
    ? `${round(current.wind_direction_10m)}° · ${windText(current.wind_speed_10m)} ${state.windUnit}` : '—');
  $('#windNeedle').setAttribute('transform', `rotate(${Number(current.wind_direction_10m || 0)} 40 40)`);
}

function hourlyIndex() {
  const { current = {}, hourly = {} } = state.forecast;
  const times = hourly.time || [];
  if (!times.length) return 0;
  const found = times.findIndex(t => t >= current.time);
  return found < 0 ? times.length - 1 : found;
}

function renderDaily() {
  const { daily = {} } = state.forecast;
  const times = daily.time || [];
  if (!times.length) return;
  const lows = daily.temperature_2m_min || [];
  const highs = daily.temperature_2m_max || [];
  const all = [...lows, ...highs].filter(isFiniteNumber).map(Number);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = Math.max(1, max - min);
  const rows = times.map((date, i) => {
    const code = daily.weather_code?.[i];
    const isDay = true;
    const low = Number(lows[i]);
    const high = Number(highs[i]);
    const row = document.createElement('div');
    row.className = 'day-row';

    const name = document.createElement('span');
    name.className = 'day-name';
    name.textContent = i === 0 ? 'Today' : new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(`${date}T12:00:00`));

    const icon = document.createElement('span');
    icon.className = 'day-icon';
    icon.replaceChildren(iconSVG(code, isDay));

    const condition = document.createElement('span');
    condition.className = 'day-condition';
    condition.textContent = CONDITIONS[Number(code)] || '—';

    const pop = document.createElement('span');
    pop.className = 'day-pop';
    pop.textContent = isFiniteNumber(daily.precipitation_probability_max?.[i])
      ? `${round(daily.precipitation_probability_max[i])}%` : '—';

    const rangeCell = document.createElement('div');
    rangeCell.className = 'range-cell';
    const bar = document.createElement('div');
    bar.className = 'range-bar';
    const fill = document.createElement('span');
    if (isFiniteNumber(low) && isFiniteNumber(high)) {
      fill.style.left = `${(low - min) / span * 100}%`;
      fill.style.width = `${Math.max(6, (high - low) / span * 100)}%`;
    }
    bar.append(fill);
    const labels = document.createElement('div');
    labels.className = 'range-labels';
    const lowLabel = document.createElement('span');
    lowLabel.textContent = tempText(low);
    const highLabel = document.createElement('span');
    highLabel.textContent = tempText(high);
    labels.append(lowLabel, highLabel);
    rangeCell.append(bar, labels);

    row.append(name, icon, condition, pop, rangeCell);
    return row;
  });
  $('#dailyList').replaceChildren(...rows);
}

function chartColors() {
  const styles = getComputedStyle(document.body);
  return {
    accent: styles.getPropertyValue('--accent').trim() || '#5eead4',
    text: styles.getPropertyValue('--muted').trim() || '#9aa8c4'
  };
}

function prepareHourly() {
  const { hourly = {} } = state.forecast;
  const start = hourlyIndex();
  const times = (hourly.time || []).slice(start, start + 24);
  return {
    times,
    temps: (hourly.temperature_2m || []).slice(start, start + 24),
    pops: (hourly.precipitation_probability || []).slice(start, start + 24),
    codes: (hourly.weather_code || []).slice(start, start + 24),
    hover: null
  };
}

function drawChart() {
  const chart = state.chart;
  const canvas = $('#hourlyChart');
  if (!chart || !canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !chart.times.length) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const w = rect.width;
  const h = rect.height;
  const padL = 40;
  const padR = 14;
  const top = 14;
  const bottom = h - 72;
  const plotW = w - padL - padR;
  const temps = chart.temps.filter(isFiniteNumber).map(Number);
  const min = temps.length ? Math.min(...temps) : 0;
  const max = temps.length ? Math.max(...temps) : 1;
  const pad = Math.max(1, (max - min) * 0.22);
  const low = min - pad;
  const high = max + pad;
  const n = chart.times.length;
  const xAt = i => padL + (n === 1 ? plotW / 2 : i * plotW / (n - 1));
  const yAt = v => bottom - (Number(v) - low) / (high - low || 1) * (bottom - top);
  const colors = chartColors();

  ctx.font = '11px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (let g = 0; g <= 3; g++) {
    const value = low + (high - low) * g / 3;
    const y = yAt(value);
    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(value)}°`, padL - 8, y);
  }

  const barTop = bottom + 14;
  const barMax = 24;
  chart.pops.forEach((pop, i) => {
    if (!isFiniteNumber(pop)) return;
    const height = clamp(Number(pop), 0, 100) / 100 * barMax;
    ctx.fillStyle = 'rgba(56,189,248,.35)';
    const barW = Math.max(4, plotW / Math.max(1, n) * 0.45);
    ctx.beginPath();
    ctx.roundRect(xAt(i) - barW / 2, barTop + barMax - height, barW, height, 3);
    ctx.fill();
  });

  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, `${colors.accent}55`);
  gradient.addColorStop(1, `${colors.accent}00`);
  ctx.beginPath();
  chart.temps.forEach((value, i) => {
    if (!isFiniteNumber(value)) return;
    const x = xAt(i);
    const y = yAt(value);
    if (i === 0 || !isFiniteNumber(chart.temps[i - 1])) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  const lastX = xAt(n - 1);
  ctx.lineTo(lastX, bottom);
  ctx.lineTo(xAt(0), bottom);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  chart.temps.forEach((value, i) => {
    if (!isFiniteNumber(value)) return;
    const x = xAt(i);
    const y = yAt(value);
    if (i === 0 || !isFiniteNumber(chart.temps[i - 1])) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = colors.text;
  const step = n > 18 ? 4 : n > 12 ? 3 : 2;
  chart.times.forEach((time, i) => {
    if (i % step !== 0) return;
    const label = new Intl.DateTimeFormat('en-US', { hour: 'numeric' }).format(new Date(`${time}:00`));
    ctx.fillText(label, xAt(i), h - 12);
  });

  if (chart.hover !== null && isFiniteNumber(chart.temps[chart.hover])) {
    const x = xAt(chart.hover);
    const y = yAt(chart.temps[chart.hover]);
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom + barMax + 14);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = colors.accent;
    ctx.fill();
    ctx.strokeStyle = '#0a1224';
    ctx.lineWidth = 2;
    ctx.stroke();

    const tooltip = $('#chartTooltip');
    const time = chart.times[chart.hover];
    tooltip.replaceChildren();
    const strong = document.createElement('strong');
    strong.textContent = new Intl.DateTimeFormat('en-US', {
      weekday: 'short', hour: 'numeric', minute: '2-digit'
    }).format(new Date(`${time}:00`));
    const line = document.createElement('div');
    line.textContent = `${tempText(chart.temps[chart.hover])}  ·  Rain ${isFiniteNumber(chart.pops[chart.hover]) ? `${round(chart.pops[chart.hover])}%` : '—'}`;
    tooltip.append(strong, line);
    tooltip.style.left = `${clamp(x, 60, w - 60)}px`;
    tooltip.style.top = `${Math.max(50, y - 8)}px`;
    tooltip.hidden = false;
  } else {
    $('#chartTooltip').hidden = true;
  }
  chart.xAt = xAt;
  chart.plotW = plotW;
}

function renderHourly() {
  state.chart = prepareHourly();
  const strip = $('#hourlyStrip');
  const items = state.chart.times.map((time, i) => {
    const item = document.createElement('div');
    item.className = `hour-item${i === 0 ? ' is-now' : ''}`;
    const hour = document.createElement('span');
    hour.textContent = i === 0 ? 'Now' : new Intl.DateTimeFormat('en-US', { hour: 'numeric' }).format(new Date(`${time}:00`));
    const icon = document.createElement('span');
    icon.style.display = 'block';
    icon.replaceChildren(iconSVG(state.chart.codes[i], true));
    const temp = document.createElement('strong');
    temp.textContent = tempText(state.chart.temps[i]);
    const rain = document.createElement('span');
    rain.className = 'rain';
    rain.textContent = isFiniteNumber(state.chart.pops[i]) ? `${round(state.chart.pops[i])}% rain` : '—';
    item.append(hour, icon, temp, rain);
    return item;
  });
  strip.replaceChildren(...items);
  drawChart();
}

function renderInsights() {
  const { hourly = {}, daily = {} } = state.forecast;
  const index = hourlyIndex();
  const nextHours = (hourly.temperature_2m || []).slice(index, index + 12);
  let warmIndex = -1;
  let warmest = -Infinity;
  nextHours.forEach((value, i) => {
    if (isFiniteNumber(value) && Number(value) > warmest) { warmest = Number(value); warmIndex = i; }
  });
  let wetDay = -1;
  let wetest = -Infinity;
  (daily.precipitation_probability_max || []).forEach((value, i) => {
    if (isFiniteNumber(value) && Number(value) > wetest) { wetest = Number(value); wetDay = i; }
  });
  const uv = (hourly.uv_index || [])[index];
  const insights = [
    { label: 'Warmest in next 12h', value: warmIndex >= 0
      ? `${tempText(warmest)} · ${new Intl.DateTimeFormat('en-US', { hour: 'numeric' }).format(new Date(`${hourly.time[index + warmIndex]}:00`))}` : '—' },
    { label: 'Wettest day', value: wetDay >= 0 ? `${wetDay === 0 ? 'Today' : new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(`${daily.time[wetDay]}T12:00:00`))} · ${round(wetest)}%` : '—' },
    { label: 'Current UV level', value: `${round(uv, 1)} · ${uvLabel(uv)}` },
    { label: 'Local timezone', value: state.forecast.timezone || '—' }
  ];
  const nodes = insights.map(entry => {
    const row = document.createElement('div');
    row.className = 'insight';
    const label = document.createElement('span');
    label.textContent = entry.label;
    const value = document.createElement('strong');
    value.textContent = entry.value;
    row.append(label, value);
    return row;
  });
  $('#insights').replaceChildren(...nodes);
}

function renderFavorites() {
  const container = $('#favorites');
  const nodes = state.favorites.map(place => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'fav';
    chip.title = `Load ${placeLabel(place)}`;
    chip.append(document.createTextNode(place.name));
    const remove = document.createElement('span');
    remove.className = 'fav-remove';
    remove.setAttribute('role', 'button');
    remove.setAttribute('aria-label', `Remove ${place.name}`);
    remove.textContent = '×';
    remove.addEventListener('click', event => {
      event.stopPropagation();
      state.favorites = state.favorites.filter(f => placeKey(f) !== placeKey(place));
      writeJSON(STORAGE.favorites, state.favorites);
      renderFavorites();
    });
    chip.append(remove);
    chip.addEventListener('click', () => loadPlace(place));
    return chip;
  });

  const current = state.place;
  if (validPlace(current) && !state.favorites.some(f => placeKey(f) === placeKey(current))) {
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'save-fav';
    save.textContent = '+ Save this place';
    save.addEventListener('click', () => {
      state.favorites.push({
        name: current.name,
        admin1: current.admin1 || '',
        country: current.country || '',
        latitude: current.latitude,
        longitude: current.longitude
      });
      writeJSON(STORAGE.favorites, state.favorites);
      renderFavorites();
      showToast(`${current.name} saved`);
    });
    nodes.push(save);
  }
  container.replaceChildren(...nodes);
}

/* ---------- Search ---------- */

function hideSuggestions() {
  $('#suggestions').hidden = true;
  $('#searchInput').setAttribute('aria-expanded', 'false');
  state.activeSuggestion = -1;
  state.suggestions = [];
}

function showSuggestions(results) {
  const list = $('#suggestions');
  state.suggestions = results;
  state.activeSuggestion = -1;
  list.replaceChildren();
  if (!results.length) {
    const empty = document.createElement('div');
    empty.className = 'suggestion-empty';
    empty.textContent = 'No matching city found.';
    list.append(empty);
  } else {
    results.forEach((place, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      button.setAttribute('role', 'option');
      button.dataset.index = String(index);
      const text = document.createElement('span');
      const name = document.createElement('strong');
      name.textContent = place.name;
      const region = document.createElement('small');
      region.textContent = [place.admin1, place.country].filter(Boolean).join(', ');
      text.append(name, region);
      const coords = document.createElement('span');
      coords.className = 'coords';
      coords.textContent = `${Number(place.latitude).toFixed(2)}, ${Number(place.longitude).toFixed(2)}`;
      button.append(text, coords);
      button.addEventListener('click', () => selectSuggestion(index));
      list.append(button);
    });
  }
  list.hidden = false;
  $('#searchInput').setAttribute('aria-expanded', 'true');
}

function markSuggestion(index) {
  const buttons = $$('.suggestion', $('#suggestions'));
  buttons.forEach((button, i) => button.classList.toggle('is-active', i === index));
  state.activeSuggestion = index;
}

function selectSuggestion(index) {
  const place = state.suggestions[index];
  if (!place) return;
  $('#searchInput').value = '';
  hideSuggestions();
  loadPlace(place);
}

async function runSearch(query) {
  const sequence = ++state.geoSeq;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const params = new URLSearchParams({ name: query, count: '6', language: 'en', format: 'json' });
    const response = await fetch(`${ENDPOINTS.geocode}?${params}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (sequence !== state.geoSeq) return;
    showSuggestions(data.results || []);
  } catch (error) {
    if (sequence !== state.geoSeq) return;
    if (error.name !== 'AbortError') showSuggestions([]);
  } finally {
    clearTimeout(timer);
  }
}

function initSearch() {
  const input = $('#searchInput');
  let debounce;

  input.addEventListener('input', () => {
    clearTimeout(debounce);
    const query = input.value.trim();
    if (query.length < 2) { hideSuggestions(); return; }
    debounce = setTimeout(() => runSearch(query), 320);
  });

  input.addEventListener('keydown', event => {
    const list = $('#suggestions');
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (list.hidden || !state.suggestions.length) return;
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const next = (state.activeSuggestion + delta + state.suggestions.length) % state.suggestions.length;
      markSuggestion(next);
    } else if (event.key === 'Enter') {
      if (!list.hidden && state.suggestions.length) {
        event.preventDefault();
        selectSuggestion(state.activeSuggestion >= 0 ? state.activeSuggestion : 0);
      }
    } else if (event.key === 'Escape') {
      hideSuggestions();
      input.blur();
    }
  });

  document.addEventListener('click', event => {
    if (!$('.searchbar').contains(event.target)) hideSuggestions();
  });
}

/* ---------- Controls ---------- */

function initControls() {
  $$('[data-unit]').forEach(button => {
    button.classList.toggle('is-active', button.dataset.unit === state.unit);
    button.setAttribute('aria-pressed', String(button.dataset.unit === state.unit));
    button.addEventListener('click', () => {
      state.unit = button.dataset.unit;
      localStorage.setItem(STORAGE.unit, state.unit);
      $$('[data-unit]').forEach(other => {
        const active = other.dataset.unit === state.unit;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      if (state.forecast) renderAll();
    });
  });

  $$('[data-wind]').forEach(button => {
    button.classList.toggle('is-active', button.dataset.wind === state.windUnit);
    button.setAttribute('aria-pressed', String(button.dataset.wind === state.windUnit));
    button.addEventListener('click', () => {
      state.windUnit = button.dataset.wind;
      localStorage.setItem(STORAGE.wind, state.windUnit);
      $$('[data-wind]').forEach(other => {
        const active = other.dataset.wind === state.windUnit;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      if (state.forecast) renderAll();
    });
  });

  $('#refreshBtn').addEventListener('click', () => { if (state.place) loadPlace(state.place, true); });
  $('#retryBtn').addEventListener('click', () => { if (state.place) loadPlace(state.place, true); });

  $('#locateBtn').addEventListener('click', () => {
    if (!navigator.geolocation) { showToast('Geolocation is not supported here.'); return; }
    showToast('Locating you…');
    navigator.geolocation.getCurrentPosition(position => {
      loadPlace({
        name: 'My location',
        admin1: '',
        country: '',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });
    }, () => showToast('Location access was denied or timed out.'), { timeout: 10000, maximumAge: 300000 });
  });

  $('#shareBtn').addEventListener('click', async () => {
    if (!state.place) return;
    const url = new URL(location.href);
    url.searchParams.set('lat', Number(state.place.latitude).toFixed(4));
    url.searchParams.set('lon', Number(state.place.longitude).toFixed(4));
    url.searchParams.set('name', state.place.name);
    const link = url.toString();
    try {
      if (navigator.share) {
        await navigator.share({ title: `Weather in ${state.place.name}`, url: link });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        const area = document.createElement('textarea');
        area.value = link;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      showToast('Shareable link copied');
    } catch (error) {
      if (error.name !== 'AbortError') showToast('Could not copy — use the address bar instead.');
    }
  });

  const chart = $('#hourlyChart');
  chart.addEventListener('pointermove', event => {
    if (!state.chart || !state.chart.xAt) return;
    const rect = chart.getBoundingClientRect();
    const x = event.clientX - rect.left;
    let nearest = 0;
    let distance = Infinity;
    state.chart.times.forEach((_, i) => {
      const d = Math.abs(state.chart.xAt(i) - x);
      if (d < distance) { distance = d; nearest = i; }
    });
    if (state.chart.hover !== nearest) { state.chart.hover = nearest; drawChart(); }
  });
  chart.addEventListener('pointerleave', () => {
    if (state.chart && state.chart.hover !== null) { state.chart.hover = null; drawChart(); }
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawChart, 150);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.forecast) drawChart();
  });

  setInterval(() => {
    if (!document.hidden && state.place) loadPlace(state.place, true);
  }, 10 * 60 * 1000);
}

function initialPlace() {
  const params = new URLSearchParams(location.search);
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  if (Number.isFinite(lat) && Number.isFinite(lon) && params.has('lat') && params.has('lon')) {
    return {
      name: params.get('name') || 'Shared location',
      admin1: '',
      country: '',
      latitude: lat,
      longitude: lon
    };
  }
  const saved = readJSON(STORAGE.last, null);
  return validPlace(saved) ? saved : DEFAULT_PLACE;
}

async function init() {
  initSearch();
  initControls();
  renderFavorites();
  const place = initialPlace();
  const params = new URLSearchParams(location.search);
  if (params.has('city') && params.get('city').trim().length >= 2) {
    const query = params.get('city').trim();
    try {
      const search = new URLSearchParams({ name: query, count: '1', language: 'en', format: 'json' });
      const response = await fetch(`${ENDPOINTS.geocode}?${search}`);
      const data = await response.json();
      if (data.results?.length) {
        const found = data.results[0];
        await loadPlace({
          name: found.name, admin1: found.admin1 || '', country: found.country || '',
          latitude: found.latitude, longitude: found.longitude
        }, true);
        return;
      }
    } catch (_) { /* fall back to coordinates/default */ }
  }
  loadPlace(place, true);
}

init();
