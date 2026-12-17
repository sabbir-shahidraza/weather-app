# SkyCast Weather Dashboard

SkyCast is a responsive weather dashboard built with plain HTML, CSS, and JavaScript. It pairs a detailed current-conditions view with hourly, seven-day, and daylight forecasts.

## Features

- Search for a city and view its current weather.
- Use your device's location to get local weather.
- Switch between Celsius and Fahrenheit.
- See today's high and low, feels-like temperature, humidity, wind speed and direction, wind gusts, cloud cover, rain chance, and UV index.
- View the next 12 hours, a seven-day temperature range, and today's sunrise and sunset.
- Jump to popular cities or search for another location.
- Use the dashboard on desktop or mobile screens.

## Getting started

You need a modern web browser and an internet connection. No package installation or API key is required.

1. Clone or download this repository.
2. Open `index.html` in a browser, or serve the project locally:
   ```bash
   python -m http.server 8000
   ```
3. If using the local server, open [http://localhost:8000](http://localhost:8000).
4. Search for a city, or select the location button and allow location access.

Location access requires a secure context and browser permission. `localhost` is treated as secure by modern browsers.

## Weather data

Weather data is provided by [Open-Meteo](https://open-meteo.com/). The app uses its geocoding API to find city coordinates and its forecast API for current conditions and forecasts. Temperatures are displayed in Celsius and wind speed in km/h. Forecast times use the location's timezone.

## Project structure

```text
weather-app/
├── index.html    # Dashboard structure
├── styles.css    # Responsive layout and visual design
└── app.js        # Weather requests, rendering, and interactions
```
