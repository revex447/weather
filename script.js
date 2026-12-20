const cityInput = document.getElementById('city');
const searchBtn = document.getElementById('search');
const result = document.getElementById('result');

searchBtn.addEventListener('click', getWeather);
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') getWeather();
});

async function getWeather() {
  const city = cityInput.value.trim();

  if (!city) {
    result.textContent = 'Введите город';
    return;
  }

  result.textContent = 'Загрузка...';

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru`
    );
    const geo = await geoRes.json();

    if (!geo.results || geo.results.length === 0) {
      result.textContent = 'Город не найден';
      return;
    }

    const { latitude, longitude, name } = geo.results[0];

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,relative_humidity_2m&hourly=temperature_2m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=7`
    );
    const weather = await weatherRes.json();

    const c = weather.current;
    const d = weather.daily;
    const h = weather.hourly;

    const todayDate = new Date(d.time[0]);
    const todayLabel = todayDate.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Moscow'
    });

    const todayMin = Math.round(d.temperature_2m_min[0]);
    const todayMax = Math.round(d.temperature_2m_max[0]);

    const restDays = d.time.slice(1).map((date, i) => {
      const idx = i + 1;
      const dt = new Date(date);
      const label = dt.toLocaleDateString('ru-RU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'Europe/Moscow'
      });
      const min = Math.round(d.temperature_2m_min[idx]);
      const max = Math.round(d.temperature_2m_max[idx]);
      return `
        <div class="day">
          <span>${label}</span>
          <span>${min}° / ${max}°</span>
        </div>
      `;
    }).join('');

    const now = new Date();
    const hourlyRows = h.time
      .map((time, i) => {
        const dt = new Date(time);
        const diffHours = (dt - now) / 1000 / 60 / 60;
        if (diffHours < 0 || diffHours > 24) return null;
        const hours = dt.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Moscow'
        });
        const temp = Math.round(h.temperature_2m[i]);
        return `
          <div class="hour">
            <span>${hours}</span>
            <span>${temp}°</span>
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    result.innerHTML = `
      <strong>${name}</strong><br>
      Сегодня, ${todayLabel}: ${todayMin}° / ${todayMax}°<br>
      Сейчас: ${c.temperature_2m}°C<br>
      Ветер: ${c.wind_speed_10m} км/ч<br>
      Влажность: ${c.relative_humidity_2m}%
      <div class="forecast">
        <h2>Почасовой прогноз</h2>
        ${hourlyRows}
      </div>
      <div class="forecast">
        <h2>Прогноз на неделю</h2>
        ${restDays}
      </div>
    `;
  } catch (e) {
    result.textContent = 'Ошибка запроса';
  }
}