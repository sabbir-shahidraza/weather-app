# SkyCast Weather Dashboard

SkyCast is a responsive, single-page weather dashboard built with plain HTML, CSS, and JavaScript. It shows current conditions and forecasts for a searched city or your current location.

## Features

- Search for a city and view its current weather.
- Use your device's location to get local weather.
- See temperature, today's high and low, humidity, wind speed, feels-like temperature, rain chance, UV index, and cloud cover.
- View an hourly forecast and a 7-day forecast.
- Use the dashboard on desktop or mobile screens.

## Getting started

You need a modern web browser and an internet connection. No package installation or API key is required.

1. Clone or download this repository.
2. Open `index.html` in a browser.
3. Search for a city, or select the location button and allow location access.

Location access requires a secure context. If it is unavailable when opening the file directly, serve the project locally instead:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser. The location button also requires browser permission.

## Weather data

Weather data is provided by [Open-Meteo](https://open-meteo.com/). The app uses its geocoding API to find city coordinates and its forecast API for current conditions and forecasts. Temperatures are displayed in Celsius and wind speed in km/h. Forecast times use the location's timezone.

## Project structure

```text
weather-app/
└── index.html    # App markup, styles, and client-side JavaScript
```
