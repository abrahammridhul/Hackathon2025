// script.js — handles alerts, weather fetch (OpenWeatherMap), and shared UI
const ALERTS_KEY = 'floodsafe_alerts_v1'

function loadAlerts(){
  try{
    const raw = localStorage.getItem(ALERTS_KEY)
    return raw?JSON.parse(raw):[]
  }catch(e){console.error('Failed to parse alerts',e);return[]}
}

function saveAlerts(list){
  localStorage.setItem(ALERTS_KEY,JSON.stringify(list))
}

function renderAlerts(containerId){
  const container = document.getElementById(containerId)
  if(!container) return
  const list = loadAlerts()
  container.innerHTML = ''
  if(list.length===0){ container.innerHTML = '<p>No alerts reported.</p>'; return }
  list.slice().reverse().forEach(a=>{
    const div = document.createElement('div')
    div.className = 'alert-item '+(a.severity||'low')
    div.innerHTML = `<strong>${escapeHtml(a.title)}</strong>
      <div class="meta">${escapeHtml(a.location||'')} • ${new Date(a.ts).toLocaleString()}</div>
      <p>${escapeHtml(a.desc)}</p>`
    container.appendChild(div)
  })
}

function escapeHtml(s){
  return String(s||'').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]))
}

// Hook up alert form on index.html
document.addEventListener('DOMContentLoaded',()=>{
  const form = document.getElementById('alertForm')
  if(form){
    form.addEventListener('submit',e=>{
      e.preventDefault()
      const title = document.getElementById('alertTitle').value.trim()
      const desc = document.getElementById('alertDesc').value.trim()
      const location = document.getElementById('alertLocation').value.trim()
      const severity = document.getElementById('alertSeverity').value
      if(!title||!desc){ alert('Please provide title and description'); return }
      const list = loadAlerts()
      list.push({title,desc,location,severity,ts:Date.now()})
      saveAlerts(list)
      renderAlerts('alertsList')
      form.reset()
    })
  }

  const clearBtn = document.getElementById('clearAlerts')
  if(clearBtn){ clearBtn.addEventListener('click', ()=>{ if(confirm('Clear all alerts?')){ localStorage.removeItem(ALERTS_KEY); renderAlerts('alertsList'); } }) }

  // Render alerts on pages that show them
  renderAlerts('alertsList')
  renderAlerts('floodAlerts')

  // Weather page actions
  const getWeatherBtn = document.getElementById('getWeather')
  if(getWeatherBtn){
    getWeatherBtn.addEventListener('click', async ()=>{
      const key = document.getElementById('owmKey').value.trim()
      const city = document.getElementById('cityInput').value.trim() || 'London'
      const target = document.getElementById('weatherResult')
      target.innerHTML = '<p>Loading…</p>'
      if(!key){
        target.innerHTML = '<p>No API key provided. Enter an OpenWeatherMap API key to fetch live data.</p>'
        return
      }
      try{
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${encodeURIComponent(key)}`
        const res = await fetch(url)
        if(!res.ok) throw new Error('Network response not ok: '+res.status)
        const data = await res.json()
        // Format weather icon URL
        const iconUrl = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`
        const feelsLike = Math.round(data.main.feels_like)
        const temp = Math.round(data.main.temp)
        
        target.innerHTML = `
          <div class="weather-main">
            <img src="${iconUrl}" alt="${escapeHtml(data.weather[0].description)}" class="weather-icon" />
            <h3>${escapeHtml(data.name)} — ${escapeHtml(data.weather[0].description)}</h3>
            <div class="temp-large">${temp}°C</div>
            <p class="feels-like">Feels like: ${feelsLike}°C</p>
          </div>
          <div class="weather-grid">
            <div class="weather-item">
              <strong>Humidity</strong>
              <span>${data.main.humidity}%</span>
            </div>
            <div class="weather-item">
              <strong>Wind</strong>
              <span>${data.wind.speed} m/s</span>
            </div>
            <div class="weather-item">
              <strong>Pressure</strong>
              <span>${data.main.pressure} hPa</span>
            </div>
            ${data.rain ? `
            <div class="weather-item warning">
              <strong>Rain (1h)</strong>
              <span>${data.rain['1h']} mm</span>
            </div>` : ''}
          </div>`
        
        // Show weather details section
        document.querySelector('.weather-details').style.display = 'block'
      }catch(err){
        console.error(err)
        target.innerHTML = '<p>Failed to fetch weather. Check API key, network, and city name.</p>'
      }
    })
  }

})
