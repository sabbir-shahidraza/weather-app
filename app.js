const $ = (id) => document.getElementById(id);

const WEATHER_CODES = {
  0: ["Clear sky", "☀️", "clear"],
  1: ["Mainly clear", "🌤️", "clear"],
  2: ["Partly cloudy", "⛅", "cloudy"],
  3: ["Overcast", "☁️", "cloudy"],
  45: ["Foggy", "🌫️", "fog"],
  48: ["Rime fog", "🌫️", "fog"],
  51: ["Light drizzle", "🌦️", "rain"],
  53: ["Drizzle", "🌦️", "rain"],
  55: ["Heavy drizzle", "🌧️", "rain"],
  56: ["Freezing drizzle", "🌧️", "rain"],
  57: ["Dense freezing drizzle", "🌧️", "rain"],
  61: ["Light rain", "🌦️", "rain"],
  63: ["Rain", "🌧️", "rain"],
  65: ["Heavy rain", "🌧️", "rain"],
  66: ["Freezing rain", "🌧️", "rain"],
  67: ["Heavy freezing rain", "🌧️", "rain"],
  71: ["Light snow", "🌨️", "snow"],
  73: ["Snow", "❄️", "snow"],
  75: ["Heavy snow", "❄️", "snow"],
  77: ["Snow grains", "❄️", "snow"],
  80: ["Rain showers", "🌦️", "rain"],
  81: ["Rain showers", "🌧️", "rain"],
  82: ["Heavy showers", "⛈️", "storm"],
  85: ["Snow showers", "🌨️", "snow"],
  86: ["Heavy snow showers", "❄️", "snow"],
  95: ["Thunderstorm", "⛈️", "storm"],
  96: ["Thunderstorm with hail", "⛈️", "storm"],
  99: ["Thunderstorm with heavy hail", "⛈️", "storm"]
};

const state = {
  units: "celsius",
  requestId: 0,
  controller: null,
  forecast: null
};

function getWeather(code) {
  return WEATHER_CODES[code] || ["Cloudy", "☁️", "cloudy"];
}

function formatTemperature(value) {
  const temperature = state.units === "fahrenheit" ? (value * 9) / 5 + 32 : value;
  return `${Math.round(temperature)}°`;
}

function formatWind(value) {
  if (state.units === "fahrenheit") {
    return `${Math.round(value * 0.621371)} mph`;
  }
  return `${Math.round(value)} km/h`;
}

function formatWindDirection(degrees) {
  if (!Number.isFinite(degrees)) return "--";
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const direction = directions[Math.round(degrees / 45) % directions.length];
  return `${direction} ${Math.round(degrees)}°`;
}

function getApiDate(value) {
  return new Date(value.endsWith("Z") ? value : `${value}Z`);
}

function formatApiTime(value) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC"
  }).format(getApiDate(value));
}

function formatHour(value) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    timeZone: "UTC"
  }).format(getApiDate(value));
}

function formatWeekday(value) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    timeZone: "UTC"
  }).format(new Date(`${value}T12:00:00Z`));
}

function formatLocalDate(timezone) {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: timezone
  }).format(new Date());
}

function formatPercent(value) {
  return Number.isFinite(value) ? `${Math.round(value)}%` : "--";
}

function showError(message) {
  $("error-message").textContent = message;
}

function setBusy(isBusy, message = "") {
  $("loading-message").hidden = !isBusy;
  $("loading-text").textContent = message;
  document.querySelector("main").setAttribute("aria-busy", String(isBusy));
}

function beginRequest(message) {
  state.controller?.abort();
  state.controller = new AbortController();
  state.requestId += 1;
  showError("");
  setBusy(true, message);
  return { requestId: state.requestId, signal: state.controller.signal };
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Weather service returned an error (${response.status}).`);
  }
  return response.json();
}

function getErrorMessage(error) {
  if (error instanceof TypeError) {
    return "Couldn't reach Open-Meteo. Check your internet connection and try again.";
  }
  return error.message || "The forecast couldn't be loaded. Please try again.";
}

async function searchCity(city = $("city-input").value.trim()) {
  const query = city.trim();
  if (!query) {
    showError("Enter a city name to search.");
    return;
  }

  const { requestId, signal } = beginRequest(`Finding ${query}...`);
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    const data = await fetchJson(url, signal);
    if (requestId !== state.requestId) return;
    if (!data.results?.length) {
      throw new Error(`No city found for "${query}". Try another spelling.`);
    }

    const place = data.results[0];
    const name = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    $("city-input").value = place.name;
    setBusy(true, `Loading ${place.name}...`);
    await loadWeather(place.latitude, place.longitude, name, requestId, signal);
  } catch (error) {
    if (requestId === state.requestId && error.name !== "AbortError") {
      showError(getErrorMessage(error));
    }
  } finally {
    if (requestId === state.requestId) setBusy(false);
  }
}

async function loadWeather(latitude, longitude, name, requestId, signal) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "weather_code",
      "cloud_cover",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m"
    ].join(","),
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset",
    timezone: "auto",
    forecast_days: "7"
  });
  const data = await fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`, signal);
  if (requestId !== state.requestId) return;

  state.forecast = data;
  renderForecast(name, data);
}

function renderForecast(name, data) {
  const { current, daily, hourly, timezone } = data;
  const [description, icon, condition] = getWeather(current.weather_code);
  const todayIndex = daily.time.indexOf(current.time.slice(0, 10));
  const dailyIndex = todayIndex >= 0 ? todayIndex : 0;

  $("city-name").textContent = name;
  $("location-label").textContent = timezone.replaceAll("_", " ");
  $("local-date").textContent = formatLocalDate(timezone);
  $("current-time").textContent = formatApiTime(current.time);
  $("condition-label").textContent = description;
  $("weather-symbol").textContent = icon;
  $("current-card").dataset.condition = condition;
  $("temperature").textContent = formatTemperature(current.temperature_2m);
  $("high-low").innerHTML = `H: ${formatTemperature(daily.temperature_2m_max[dailyIndex])} <span aria-hidden="true">·</span> L: ${formatTemperature(daily.temperature_2m_min[dailyIndex])}`;
  $("feels-like").textContent = `Feels like ${formatTemperature(current.apparent_temperature)}`;
  $("weather-summary").textContent = `Updated ${formatApiTime(current.time)}`;
  $("humidity").textContent = formatPercent(current.relative_humidity_2m);
  $("wind").textContent = formatWind(current.wind_speed_10m);
  $("rain-chance").textContent = formatPercent(daily.precipitation_probability_max[dailyIndex]);
  $("cloud-cover").textContent = formatPercent(current.cloud_cover);
  $("wind-direction").textContent = formatWindDirection(current.wind_direction_10m);
  $("wind-gusts").textContent = formatWind(current.wind_gusts_10m);
  $("uv-index").textContent = Number.isFinite(daily.uv_index_max[dailyIndex])
    ? Math.round(daily.uv_index_max[dailyIndex]).toString()
    : "--";

  renderHourly(current, hourly);
  renderWeekly(daily);
  renderSunPath(current.time, daily.sunrise[dailyIndex], daily.sunset[dailyIndex]);
}

function renderHourly(current, hourly) {
  const currentHour = hourly.time.findIndex((time) => time >= current.time);
  const nextHour = hourly.time.findIndex((time) => time > current.time);
  const firstFutureHour = nextHour < 0 ? hourly.time.length : nextHour;
  const hours = [
    {
      time: current.time,
      temperature: current.temperature_2m,
      code: current.weather_code,
      rain: hourly.precipitation_probability[currentHour]
    },
    ...hourly.time.slice(firstFutureHour, firstFutureHour + 11).map((time, offset) => ({
      time,
      temperature: hourly.temperature_2m[firstFutureHour + offset],
      code: hourly.weather_code[firstFutureHour + offset],
      rain: hourly.precipitation_probability[firstFutureHour + offset]
    }))
  ];

  $("hourly-forecast").innerHTML = hours.map((hour, index) => {
    const [description, icon] = getWeather(hour.code);
    const label = index === 0 ? "Now" : formatHour(hour.time);
    return `
      <article class="hour-card" aria-label="${label}, ${description}, ${formatTemperature(hour.temperature)}">
        <span class="hour-time">${label}</span>
        <span class="hour-icon" aria-hidden="true">${icon}</span>
        <strong class="hour-temp">${formatTemperature(hour.temperature)}</strong>
        <span class="hour-rain">${formatPercent(hour.rain)} rain</span>
      </article>`;
  }).join("");
}

function renderWeekly(daily) {
  const lows = daily.temperature_2m_min;
  const highs = daily.temperature_2m_max;
  const lowest = Math.min(...lows);
  const highest = Math.max(...highs);
  const totalRange = Math.max(highest - lowest, 1);

  $("weekly-forecast").innerHTML = daily.time.map((date, index) => {
    const [description, icon] = getWeather(daily.weather_code[index]);
    const lowOffset = ((lows[index] - lowest) / totalRange) * 100;
    const rangeWidth = Math.max(((highs[index] - lows[index]) / totalRange) * 100, 8);
    const day = index === 0 ? "Today" : formatWeekday(date);
    return `
      <div class="day-row" aria-label="${day}: ${description}, high ${formatTemperature(highs[index])}, low ${formatTemperature(lows[index])}">
        <span class="day-name${index === 0 ? " is-today" : ""}">${day}</span>
        <span class="day-icon" aria-hidden="true">${icon}</span>
        <span class="day-low">${formatTemperature(lows[index])}</span>
        <span class="temperature-range" aria-hidden="true">
          <span class="temperature-range-fill" style="left:${lowOffset}%;width:${Math.min(rangeWidth, 100 - lowOffset)}%"></span>
        </span>
        <span class="day-high">${formatTemperature(highs[index])}</span>
      </div>`;
  }).join("");
}

function minutesSinceMidnight(value) {
  const match = value.match(/T(\d{2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function renderSunPath(currentTime, sunrise, sunset) {
  if (!sunrise || !sunset) {
    $("sunrise").textContent = "--:--";
    $("sunset").textContent = "--:--";
    $("daylight-duration").textContent = "Daylight data unavailable";
    return;
  }

  const start = minutesSinceMidnight(sunrise);
  const end = minutesSinceMidnight(sunset);
  const current = minutesSinceMidnight(currentTime);
  const daylightMinutes = end - start;
  const progress = daylightMinutes > 0 && current !== null
    ? Math.min(100, Math.max(0, ((current - start) / daylightMinutes) * 100))
    : 0;
  const hours = Math.floor(daylightMinutes / 60);
  const minutes = daylightMinutes % 60;

  $("sunrise").textContent = formatApiTime(sunrise);
  $("sunset").textContent = formatApiTime(sunset);
  $("sun-track-fill").style.width = `${progress}%`;
  $("sun-track-marker").style.left = `${progress}%`;
  $("daylight-duration").textContent = `About ${hours}h ${minutes}m of daylight`;
}

function setUnits(units) {
  state.units = units;
  $("unit-c").classList.toggle("is-active", units === "celsius");
  $("unit-f").classList.toggle("is-active", units === "fahrenheit");
  $("unit-c").setAttribute("aria-pressed", String(units === "celsius"));
  $("unit-f").setAttribute("aria-pressed", String(units === "fahrenheit"));
  if (state.forecast) renderForecast($("city-name").textContent, state.forecast);
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    showError("Location is not supported by this browser.");
    return;
  }

  const { requestId, signal } = beginRequest("Finding your location...");
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      if (requestId !== state.requestId) return;
      try {
        setBusy(true, "Loading your local forecast...");
        await loadWeather(coords.latitude, coords.longitude, "My location", requestId, signal);
      } catch (error) {
        if (requestId === state.requestId && error.name !== "AbortError") {
          showError(getErrorMessage(error));
        }
      } finally {
        if (requestId === state.requestId) setBusy(false);
      }
    },
    (error) => {
      if (requestId !== state.requestId) return;
      const message = {
        1: "Location permission was denied. Allow location access in your browser and try again.",
        2: "Your location could not be determined. Try again or search for a city.",
        3: "Location lookup timed out. Please try again."
      }[error.code] || "Unable to get your location.";
      showError(message);
      setBusy(false);
    },
    { enableHighAccuracy: false, maximumAge: 300000, timeout: 12000 }
  );
}

$("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity();
});

document.querySelectorAll("[data-city]").forEach((button) => {
  button.addEventListener("click", () => searchCity(button.dataset.city));
});

$("location-button").addEventListener("click", useCurrentLocation);
$("unit-c").addEventListener("click", () => setUnits("celsius"));
$("unit-f").addEventListener("click", () => setUnits("fahrenheit"));

searchCity("Indore");
