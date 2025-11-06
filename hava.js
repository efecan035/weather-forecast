// --- 1. GEREKLİ DOM ELEMANLARI ---
// Ana alanlar
const citySelect = document.querySelector("#city-select");
const weatherInfo = document.querySelector(".weather-info");
const errorMessage = document.querySelector(".error-message");

// Aktif edilecek bölümler
const uvIndexSection = document.querySelector(".uv-index");
const precipitationSection = document.querySelector(".precipitation");
const aqiSection = document.querySelector(".aqi-info");
const alertsSection = document.querySelector(".alerts");

// Bölüm içerikleri
const uvText = document.querySelector("#uv-text");
const precipitationText = document.querySelector("#precipitation-text");
const aqiText = document.querySelector("#aqi-text");
const weatherAlertsList = document.querySelector("#weather-alerts");


// --- 2. API ANAHTARI (WeatherAPI.com) ---

// !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
// LÜTFEN GÜVENLİ, YENİ API ANAHTARINIZI BURAYA YAPIŞTIRIN
const apiKey = "d2fb3ac9781f4af6b08230131250511";
// !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!


// --- 3. OLAY DİNLEYİCİSİ ---

citySelect.addEventListener("change", async (event) => {
    const cityName = event.target.value;
    if (!cityName) {
        weatherInfo.hidden = true;
        errorMessage.hidden = true;
        hideAllOptionalSections();
        return;
    }
    await getWeatherData(cityName);
});

// --- 4. API VERİ ÇEKME FONKSİYONU (AQI ve Uyarılar dahil) ---
async function getWeatherData(cityName) {
    // 3 günlük tahmin verisini çekmeye devam ediyoruz
    const apiURL = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${cityName}&days=3&lang=tr&aqi=yes&alerts=yes`;

    try {
        const response = await fetch(apiURL);
        if (!response.ok) {
            throw new Error(`API hatası: ${response.status}`);
        }
        const data = await response.json();
        updateWeatherUI(data);
    } catch (error) {
        console.error("Veri çekme hatası:", error);
        showError("Hava durumu verisi alınamadı. API anahtarınızı veya il seçimini kontrol edin.");
    }
}

// --- 5. ARAYÜZ GÜNCELLEME FONKSİYONLARI ---

function updateWeatherUI(data) {
    errorMessage.hidden = true;
    weatherInfo.hidden = false;

    // Veriden ilgili kısımları ayıralım
    const current = data.current;
    const location = data.location;
    const forecast = data.forecast.forecastday;
    const todayForecast = forecast[0];
    const tomorrowForecast = forecast[1]; // Yarının verisi
    
    // 1. MEVCUT BİLGİLERİ GÜNCELLE
    document.querySelector(".city-name").textContent = location.name;
    document.querySelector(".temperature").textContent = `${Math.round(current.temp_c)}°C`;
    document.querySelector(".description").textContent = current.condition.text;
    document.querySelector(".weather-icon-container").innerHTML = 
        `<img src="https:${current.condition.icon}" alt="${current.condition.text}">`;
    document.querySelector(".max-temp").textContent = `${Math.round(todayForecast.day.maxtemp_c)}°C`;
    document.querySelector(".min-temp").textContent = `${Math.round(todayForecast.day.mintemp_c)}°C`;
    document.querySelector("#feels-like").textContent = `${Math.round(current.feelslike_c)}°C`;
    document.querySelector("#updated-time").textContent = formatTime(current.last_updated);

    // 2. DETAYLARI GÜNCELLE
    document.querySelector("#humidity").textContent = `${current.humidity}%`;
    document.querySelector("#wind").textContent = `${current.wind_kph.toFixed(1)} km/s`;
    document.querySelector("#pressure").textContent = `${current.pressure_mb} mb`;
    document.querySelector("#visibility").textContent = `${current.vis_km} km`;
    document.querySelector("#sunrise").textContent = todayForecast.astro.sunrise;
    document.querySelector("#sunset").textContent = todayForecast.astro.sunset;

    // -----------------------------------------------------------
    // 3. SAATLİK TAHMİNİ GÜNCELLE (TAM OLARAK SONRAKİ 24 SAAT)
    // -----------------------------------------------------------
    const hourlyContainer = document.querySelector("#hourly-container");
    hourlyContainer.innerHTML = ""; // Öncekini temizle

    // API'den gelen yerel saate (örn: 02:55) göre şu anki "saati" (2) al
    const currentHour = new Date(location.localtime).getHours();

    // 1. Bugünün kalan saatlerini al (şu anki saat 2 ise, 02:00, 03:00... 23:00)
    const remainingTodayHours = todayForecast.hour.filter(hour => {
        const hourTime = new Date(hour.time).getHours();
        return hourTime >= currentHour;
    });

    // 2. Yarının saatlerini al (tam olarak 24'e tamamlamak için)
    const neededFromTomorrow = 24 - remainingTodayHours.length;
    const tomorrowHoursNeeded = tomorrowForecast.hour.slice(0, neededFromTomorrow);

    // 3. İki listeyi birleştirerek "sonraki 24 saati" oluştur
    const next24Hours = remainingTodayHours.concat(tomorrowHoursNeeded);

    // 4. Bu 24 saati HTML'e bas
    next24Hours.forEach(hour => {
        const hourDiv = document.createElement("div");
        hourDiv.classList.add("hourly-item");
        
        // SAATLİK KART İÇERİĞİ
        hourDiv.innerHTML = `
            <span class="hour-time">${formatTime(hour.time)}</span>
            <img src="https:${hour.condition.icon}" alt="${hour.condition.text}">
            <span class="hour-temp">${Math.round(hour.temp_c)}°C</span>
            
            <span class="hour-condition">${hour.condition.text}</span>
            <span class="hour-precip">
                <span class="material-icons">water_drop</span>
                ${hour.chance_of_rain}%
            </span>
            <span class="hour-wind">
                <span class="material-icons">air</span>
                ${hour.wind_kph.toFixed(0)} km/s
            </span>
        `;
        hourlyContainer.appendChild(hourDiv);
    });
    // -----------------------------------------------------------
    // SAATLİK TAHMİN BÖLÜMÜ SONU
    // -----------------------------------------------------------


    // 4. GÜNLÜK TAHMİNİ GÜNCELLE (3 gün)
    const dailyContainer = document.querySelector("#daily-container");
    dailyContainer.innerHTML = "";
    forecast.forEach(dayData => {
        const day = dayData.day;
        const dayDiv = document.createElement("div");
        dayDiv.classList.add("daily-item");
        
        dayDiv.innerHTML = `
            <span class="day-name">${formatDay(dayData.date)}</span>
            <img src="https:${day.condition.icon}" alt="${day.condition.text}">
            <div class="day-temp">
                <span class="day-max">${Math.round(day.maxtemp_c)}°</span>
                <span class="day-min">${Math.round(day.mintemp_c)}°</span>
            </div>
        `;
        dailyContainer.appendChild(dayDiv);
    });

    // 5. UV İNDEKSİNİ GÜNCELLE
    if (current.uv) {
        const uvDescription = getUVDescription(current.uv);
        uvText.innerHTML = `<b>${current.uv}</b> - (${uvDescription})`;
        uvIndexSection.hidden = false;
    } else {
        uvIndexSection.hidden = true;
    }

    // 6. YAĞIŞ BİLGİSİNİ GÜNCELLE
    if (todayForecast.day.totalprecip_mm !== undefined) {
        precipitationText.textContent = `Bugün toplam ${todayForecast.day.totalprecip_mm} mm yağış bekleniyor. Yağmur ihtimali: %${todayForecast.day.daily_chance_of_rain}.`;
        precipitationSection.hidden = false;
    } else {
        precipitationSection.hidden = true;
    }

    // 7. HAVA KALİTESİNİ (AQI) GÜNCELLE
    if (data.current.air_quality) {
        const aqiIndex = data.current.air_quality['us-epa-index']; 
        const aqiDescription = getAQIDescription(aqiIndex);
        aqiText.innerHTML = `<b>${aqiIndex}</b> - (${aqiDescription})`;
        aqiSection.hidden = false;
    } else {
        aqiSection.hidden = true;
    }
    
    // 8. HAVA UYARILARINI GÜNCELLE
    if (data.alerts && data.alerts.alert.length > 0) {
        weatherAlertsList.innerHTML = "";
        data.alerts.alert.forEach(alert => {
            const alertItem = document.createElement("li");
            alertItem.textContent = `[${alert.event}] - ${alert.headline}`;
            weatherAlertsList.appendChild(alertItem);
        });
        alertsSection.hidden = false;
    } else {
        alertsSection.hidden = true;
    }
}

// Hata durumunda tüm bölümleri gizle
function showError(message) {
    weatherInfo.hidden = true;
    errorMessage.hidden = false;
    errorMessage.querySelector("p").textContent = message;
    hideAllOptionalSections();
}

// Tüm opsiyonel bölümleri gizleyen yardımcı fonksiyon
function hideAllOptionalSections() {
    if (uvIndexSection) uvIndexSection.hidden = true;
    if (precipitationSection) precipitationSection.hidden = true;
    if (aqiSection) aqiSection.hidden = true;
    if (alertsSection) alertsSection.hidden = true;
}

// --- 6. YARDIMCI FONKSİYONLAR ---

// Saati formatla (örn: "14:30")
function formatTime(dateTimeString) {
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

// Günü formatla (örn: "Cuma")
function formatDay(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
        return "Bugün";
    }
    if (date.toDateString() === tomorrow.toDateString()) {
        return "Yarın";
    }
    return date.toLocaleString('tr-TR', { weekday: 'long' });
}

// UV İndeksi için açıklama
function getUVDescription(uv) {
    if (uv <= 2) return "Düşük";
    if (uv <= 5) return "Orta";
    if (uv <= 7) return "Yüksek";
    if (uv <= 10) return "Çok Yüksek";
    return "Aşırı Yüksek";
}

// Hava Kalitesi için açıklama (US EPA Index)
function getAQIDescription(index) {
    if (index === 1) return "İyi";
    if (index === 2) return "Orta";
    if (index === 3) return "Hassas Gruplar İçin Sağlıksız";
    if (index === 4) return "Sağlıksız";
    if (index === 5) return "Çok Sağlıksız";
    if (index === 6) return "Tehlikeli";
    return "Bilinmiyor";
}