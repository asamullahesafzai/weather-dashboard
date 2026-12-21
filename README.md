# Weather Dashboard

A live weather dashboard that runs entirely in the browser. It combines current
conditions, an interactive 24-hour chart, air quality, UV index, a sun-path
visualisation and a 7-day forecast — with no API key, no account and no tracking.

**Live demo:** [asamullahesafzai.github.io/weather-dashboard](https://asamullahesafzai.github.io/weather-dashboard/)

## Features

- **Live current conditions** from Open-Meteo: temperature, feels-like, humidity,
  wind speed and direction, gusts, pressure, cloud cover, visibility and precipitation.
- **City search with autocomplete** backed by Open-Meteo geocoding — debounced
  requests, stale-response protection and full keyboard navigation.
- **Interactive 24-hour chart** on canvas: temperature curve with a rain-probability
  bar series, hover/touch tooltip and a scrollable hourly strip for small screens.
- **7-day forecast** with weather icons, rain chance and a high/low range bar for each day.
- **Air quality panel** showing US AQI, PM2.5 and PM10 with category colours.
- **Sun path** showing sunrise, sunset, day length and the current sun position on an arc.
- **Wind compass** that rotates to the live wind direction.
- **At-a-glance insights**: warmest hour in the next 12 hours, wettest day, current UV and timezone.
- **Unit switching** for °C/°F and km/h/mph — instant, with no refetch.
- **Saved places** in `localStorage`, plus a "My location" button using the browser
  geolocation API.
- **Shareable views** — the URL always carries the current coordinates and name,
  so a link opens the same place. Uses the native share sheet where available.
- **Auto-refresh** every 10 minutes while the tab is visible, with a manual refresh
  button and a "Updated N min ago" indicator.
- **Condition-aware theme**: accent colours react to the current weather and to day/night.
- Responsive layout, keyboard accessible controls and `prefers-reduced-motion` support.

## Run it

No build step and no dependencies. Either open `index.html` directly in a modern
browser, or serve the folder locally for the most reliable results:

```powershell
cd weather-dashboard
python -m http.server 4173
# then open http://127.0.0.1:4173/
```

Any static server works (VS Code Live Server, `npx serve`, nginx, GitHub Pages, …).

## How it works

| Feature | Request |
| --- | --- |
| Geocoding | `https://geocoding-api.open-meteo.com/v1/search?name=…&count=6` |
| Weather | `https://api.open-meteo.com/v1/forecast` with `current`, `hourly` and `daily` variables, `timezone=auto` |
| Air quality | `https://air-quality-api.open-meteo.com/v1/air-quality` with `us_aqi,pm10,pm2_5` |

- Forecast and air-quality requests run in parallel with `Promise.allSettled`;
  an air-quality failure never hides the weather data.
- Requests have timeouts, and geocoding uses a sequence counter so a slow older
  query can never overwrite newer results.
- All units are fetched in metric and converted client-side, which makes the
  unit toggles instant and keeps the cached data reusable.
- Weather codes are mapped to WMO descriptions and icons; the accent theme is
  derived from the same code and the `is_day` flag.
- The sun position is computed on the SVG quadratic Bézier arc from the local
  sunrise/sunset strings returned by the API.
- The chart scales its temperature axis from the visible 24-hour window, with
  a padded range and a gradient area fill; the nearest point follows the pointer.

## Privacy & security

- A `Content-Security-Policy` meta tag limits scripts and styles to this origin
  and network access to the three Open-Meteo hosts only.
- `Referrer-Policy: no-referrer`; no third-party scripts, fonts, images or analytics.
- All values returned by the API are rendered with `textContent`; only static,
  hard-coded SVG markup is inserted as HTML.
- Only preferences (units, favourites and the last place) are stored locally.
  No weather history is uploaded anywhere.
- Geolocation is used only after an explicit button press and a browser permission grant.

> The CSP meta tag cannot set `frame-ancestors` or report-only directives. The
> included `_headers` file adds defence-in-depth headers on hosts that read it.

## Project structure

```
weather-dashboard/
├── index.html     # semantic markup, CSP, SEO metadata and JSON-LD
├── styles.css     # glass UI, condition-aware theme, charts and responsive layout
├── app.js         # API client, search, rendering, chart, favourites and controls
├── favicon.svg    # vector favicon
├── _headers       # security headers for Netlify / Cloudflare Pages
├── robots.txt     # crawler directives
├── sitemap.xml    # sitemap with a last-modified date
└── README.md
```

## Browser support

Recent Chrome, Edge, Firefox and Safari. Canvas chart interaction uses pointer
events, and `Intl.DateTimeFormat` is used for local times in the selected
timezone. Geolocation, native share and clipboard APIs are progressive
enhancements with fallbacks.

## Data

Weather, geocoding and air-quality data by [Open-Meteo](https://open-meteo.com/).
Free for non-commercial use under their API terms.

Built by [Asamullah](https://github.com/asamullahesafzai) · MIT licensed.
