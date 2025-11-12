function setRange(range) {
  currentRange = range;
  return loadHistory(range);
}

function makeLocalDemoHistory(count = 12, stepMinutes = 60) {
  const now = Date.now();
  const out = [];
  let t = 28, h = 60, m = 45;
  for (let i = count - 1; i >= 0; i--) {
    const ts = now - i * stepMinutes * 60 * 1000;
    t = Math.max(18, Math.min(42, t + (Math.random()*2-1)*0.8));
    h = Math.max(30, Math.min(90, h + (Math.random()*2-1)*2.0));
    m = Math.max(10, Math.min(95, m + (Math.random()*2-1)*3.0));
    out.push({ timestamp: ts, temperature: Number(t.toFixed(1)), humidity: Number(h.toFixed(1)), moisture: Number(m.toFixed(1)) });
  }
  return out;
}

async function loadHistory(range) {
  let data = await fetchHistory(range);
  if (!data || data.length === 0) {
    data = makeLocalDemoHistory(12, 30);
  }
  if (combinedChart) {
    combinedChart.data.labels = data.map(d => formatLabel(d.timestamp, range));
    combinedChart.data.datasets[0].data = data.map(d => d.temperature);
    combinedChart.data.datasets[1].data = data.map(d => d.humidity);
    combinedChart.data.datasets[2].data = data.map(d => d.moisture);
    combinedChart.update();
  }
  const tStats = computeStats(data.map(d => d.temperature));
  const hStats = computeStats(data.map(d => d.humidity));
  const mStats = computeStats(data.map(d => d.moisture));
  tempValues = data.map(d => d.temperature);
  humidityValues = data.map(d => d.humidity);
  moistureValues = data.map(d => d.moisture);
  renderCombinedStats();
  renderInsights(tStats, hStats, mStats, range);
  renderHistoryTableFrom(data);
}

function formatLabel(ts, range) {
  const d = new Date(ts);
  if (range === 'day') return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (range === 'week' || range === 'month') return d.toLocaleDateString([], { month: 'short', day: '2-digit' });
  return d.toLocaleString();
}

async function fetchHistory(range = 'day') {
  if (!database) return [];
  const limitByRange = {
    day: 50,
    week: 300,
    month: 1000,
  };
  const limit = limitByRange[range] || 50;
  try {
    const snapshot = await database.ref('history').limitToLast(limit).once('value');
    if (!snapshot || !snapshot.exists()) return [];
    const out = [];
    snapshot.forEach(child => {
      const v = child.val();
      if (!v) return;
      let t = parseFloat(v.temperature);
      let h = parseFloat(v.humidity);
      let m = parseFloat(v.moisture);
      if (Number.isFinite(m) && m > 100) m = Math.round(Math.min(100, Math.max(0, (m / 1023) * 100)));
      const ts = Number(v.timestamp) || Date.now();
      if ([t, h, m].every(Number.isFinite)) out.push({ timestamp: ts, temperature: t, humidity: h, moisture: m });
    });
    return out;
  } catch (_) {
    return [];
  }
}

function renderHistoryTableFrom(list) {
  if (!historyTable) return;
  historyTable.innerHTML = '';
  // latest first
  [...list].reverse().forEach(d => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${new Date(d.timestamp).toLocaleString()}</td>
      <td>${d.temperature}°C</td>
      <td>${d.humidity}%</td>
      <td>${d.moisture}%</td>
    `;
    historyTable.appendChild(row);
  });
}

try { window.fetchHistory = fetchHistory; } catch(_) {}

async function seedHistoryDemoIfEmpty() {
  if (!database) return false;
  try {
    const snap = await database.ref('history').limitToLast(1).once('value');
    if (snap && snap.exists()) return false;
    const now = Date.now();
    let t = 28, h = 60, m = 45;
    for (let i = 11; i >= 0; i--) {
      const ts = now - i * 60 * 60 * 1000;
      t = Math.max(18, Math.min(42, t + (Math.random()*2-1)*0.8));
      h = Math.max(30, Math.min(90, h + (Math.random()*2-1)*2.0));
      m = Math.max(10, Math.min(95, m + (Math.random()*2-1)*3.0));
      await database.ref('history').push({ timestamp: ts, temperature: Number(t.toFixed(1)), humidity: Number(h.toFixed(1)), moisture: Number(m.toFixed(1)) });
    }
    return true;
  } catch (_) {
    return false;
  }
}
try { window.seedHistoryDemoIfEmpty = seedHistoryDemoIfEmpty; } catch(_) {}

async function seedHistoryDemo(count = 12, stepMinutes = 60) {
  if (!database) return false;
  try {
    const now = Date.now();
    let t = 28, h = 60, m = 45;
    for (let i = count - 1; i >= 0; i--) {
      const ts = now - i * stepMinutes * 60 * 1000;
      t = Math.max(18, Math.min(42, t + (Math.random()*2-1)*0.8));
      h = Math.max(30, Math.min(90, h + (Math.random()*2-1)*2.0));
      m = Math.max(10, Math.min(95, m + (Math.random()*2-1)*3.0));
      await database.ref('history').push({ timestamp: ts, temperature: Number(t.toFixed(1)), humidity: Number(h.toFixed(1)), moisture: Number(m.toFixed(1)) });
    }
    return true;
  } catch (_) {
    return false;
  }
}
try { window.seedHistoryDemo = seedHistoryDemo; } catch(_) {}

function setChartType(type) {
  if (!combinedChart) return;
  currentChartType = type;
  const ctx = combinedChart.ctx;
  if (type === 'bar') {
    combinedChart.data.datasets[1] = { ...combinedChart.data.datasets[1], borderColor: '#3498db', backgroundColor: makeGradient(ctx, 'rgba(52,152,219,1)'), fill: true, tension: 0.35, pointRadius: 1.5, borderWidth: 2 };
    combinedChart.data.datasets[2] = { ...combinedChart.data.datasets[2], borderColor: '#2ecc71', backgroundColor: makeGradient(ctx, 'rgba(46,204,113,1)'), fill: true, tension: 0.35, pointRadius: 1.5, borderWidth: 2 };
  } else {
    combinedChart.config.type = 'line';
    combinedChart.data.datasets[0] = { ...combinedChart.data.datasets[0], backgroundColor: 'rgba(230,126,34,0.6)', borderColor: '#e67e22', fill: true, tension: 0, pointRadius: 0, borderWidth: 1 };
    combinedChart.data.datasets[1] = { ...combinedChart.data.datasets[1], backgroundColor: 'rgba(52,152,219,0.6)', borderColor: '#3498db', fill: true, tension: 0, pointRadius: 0, borderWidth: 1 };
    combinedChart.data.datasets[2] = { ...combinedChart.data.datasets[2], backgroundColor: 'rgba(46,204,113,0.6)', borderColor: '#2ecc71', fill: true, tension: 0, pointRadius: 0, borderWidth: 1 };
  }
  combinedChart.update();
}
const firebaseConfig = {
  apiKey: "AIzaSyCaRWq7eo4Ozad3bMZalSsxXtzBBhHYSNU",
  authDomain: "soil-nutrition-monitoring.firebaseapp.com",
  projectId: "soil-nutrition-monitoring",
  storageBucket: "soil-nutrition-monitoring.appspot.com",
  databaseURL: "https://soil-nutrition-monitoring-default-rtdb.firebaseio.com",
  messagingSenderId: "637526378151",
  appId: "1:637526378151:web:415809474ac65ce6647d82",
  measurementId: "G-HKB5FRLZ6T"
};


let database = null;
try {
  if (firebaseConfig && firebaseConfig.apiKey && typeof firebase !== 'undefined') {
    if (firebase.apps && firebase.apps.length > 0) {
    } else {
      firebase.initializeApp(firebaseConfig);
    }
    database = firebase.database();
  }
} catch (e) {
  console.warn('Firebase init for writes failed. Mock will run without persisting.', e);
}

const temperatureElement = document.getElementById('temperature');
const humidityElement = document.getElementById('humidity');
const moistureElement = document.getElementById('moisture');
const alertsContainer = document.getElementById('alerts');
const historyTable = document.getElementById('historyTable');
const combinedStatsEl = document.getElementById('combinedStats');

const tempGaugeEl = document.querySelector('#tempGauge .gauge-progress');
const humGaugeEl = document.querySelector('#humGauge .gauge-progress');
const moistGaugeEl = document.querySelector('#moistGauge .gauge-progress');
const tempBadge = document.getElementById('tempBadge');
const humBadge = document.getElementById('humBadge');
const moistBadge = document.getElementById('moistBadge');

const fab = document.getElementById('fab');
const sidebar = document.getElementById('sidebar');
const closeSidebarBtn = document.getElementById('closeSidebar');
const saveThresholdsBtn = document.getElementById('saveThresholds');
const downloadCsvBtn = document.getElementById('downloadCsv');
const expandHistoryBtn = document.getElementById('expandHistory');
const historyPanel = document.querySelector('.history-panel');
const gotoRecommendations = document.getElementById('gotoRecommendations');
const moistThresholdInput = document.getElementById('moistThreshold');
const tempThresholdInput = document.getElementById('tempThreshold');
const humThresholdInput = document.getElementById('humThreshold');
const historyInsightsEl = document.getElementById('historyInsights');

let combinedChart;
let currentRange = 'day';
let currentChartType = 'bar';
const maxDataPoints = 20;
let sensorData = [];
let tempValues = [];
let humidityValues = [];
let moistureValues = [];

// Global flag to hide all data rendering on the website
const HIDE_ALL_DATA = false;

// Force-add demo history on load (set to false to disable)
const FORCE_SEED_HISTORY = true;

let lastUpdateTs = 0;
let resetIntervalId = null;
let suppressNextUpdate = false;
const INACTIVITY_MS = 15000;

let thresholds = {
  moistureLow: 30,
  tempHigh: 35,
  humidityLow: 40,
};

const OPTIMAL = {
  moisture: { low: 40, high: 60 },
  temp: { low: 20, high: 35 },
  humidity: { low: 50, high: 70 },
};

function syncThresholdInputs() {
  moistThresholdInput.value = thresholds.moistureLow;
  tempThresholdInput.value = thresholds.tempHigh;
  humThresholdInput.value = thresholds.humidityLow;
}

const GAUGE_R = 52;
const CIRC = 2 * Math.PI * GAUGE_R;
function setGauge(el, value, max) {
  if (!el) return;
  const pct = Math.max(0, Math.min(1, value / max));
  el.style.strokeDasharray = `${CIRC}`;
  const targetOffset = CIRC * (1 - pct);
  const current = parseFloat(getComputedStyle(el).strokeDashoffset) || CIRC;
  const duration = 500;
  const start = performance.now();
  function step(t) {
    const p = Math.min(1, (t - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = current + (targetOffset - current) * eased;
    el.style.strokeDashoffset = `${val}`;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function badge(el, status, text) {
  if (!el) return;
  el.className = `badge ${status}`;
  el.textContent = text;
}
const thresholdBandsPlugin = {
  id: 'thresholdBands',
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart;
    const bands = chart.options.plugins?.thresholdBands || [];
    bands.forEach(b => {
      const y = scales.y;
      const from = b.from !== undefined ? y.getPixelForValue(b.from) : chartArea.bottom;
      const to = b.to !== undefined ? y.getPixelForValue(b.to) : chartArea.top;
      ctx.save();
      ctx.fillStyle = b.color;
      const top = Math.min(from, to);
      const height = Math.abs(from - to);
      ctx.fillRect(chartArea.left, top, chartArea.right - chartArea.left, height);
      ctx.restore();
    })
  }
}
Chart.register(thresholdBandsPlugin);

function makeGradient(ctx, color) {
  const g = ctx.createLinearGradient(0, 0, 0, 220);
  g.addColorStop(0, color.replace('1)', '0.28)'));
  g.addColorStop(1, color.replace('1)', '0)'));
  return g;
}

function initCharts() {
    const canvas = document.getElementById('combinedChart');
    if (!canvas) return;
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(0,0,0,0.06)' },
                ticks: { color: '#4a3f35' }
            },
            x: {
                grid: {
                    display: false
                },
                ticks: { color: '#4a3f35' }
            }
        },
        animation: {
            duration: 800
        },
        plugins: {
            legend: { display: true },
            tooltip: {
                mode: 'index',
                intersect: false,
                callbacks: {
                    label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y}`
                }
            },
            thresholdBands: []
        }
    };

    const ctxCombined = canvas.getContext('2d');
    const barTemp = 'rgba(230,126,34,0.7)';
    const barHum = 'rgba(52,152,219,0.7)';
    const barMoist = 'rgba(46,204,113,0.7)';

    combinedChart = new Chart(ctxCombined, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { label: 'Temperature (°C)', data: [], borderColor: '#e67e22', backgroundColor: barTemp, tension: 0, fill: true, pointRadius: 0 },
          { label: 'Humidity (%)', data: [], borderColor: '#3498db', backgroundColor: barHum, tension: 0, fill: true, pointRadius: 0 },
          { label: 'Moisture (%)', data: [], borderColor: '#2ecc71', backgroundColor: barMoist, tension: 0, fill: true, pointRadius: 0 }
        ]
      },
      options: {
        ...chartOptions,
        plugins: {
          ...chartOptions.plugins,
          thresholdBands: [
            { from: thresholds.tempHigh, to: undefined, color: 'rgba(243,156,18,0.10)' },
            { from: 0, to: thresholds.humidityLow, color: 'rgba(52,152,219,0.08)' },
            { from: 0, to: thresholds.moistureLow, color: 'rgba(231,76,60,0.08)' },
          ]
        },
        scales: {
          ...chartOptions.scales,
          y: { ...chartOptions.scales.y, min: 0, suggestedMax: 100 }
        }
      }
    });

    // Default to line view for better live trend visualization
    try { setChartType('line'); } catch(_) {}
}

function updateCharts(data) {
    if (!combinedChart) return;
    const time = new Date().toLocaleTimeString();
    const t = parseFloat(data.temperature);
    const h = parseFloat(data.humidity);
    const m = parseFloat(data.moisture);

    tempValues.push(t);
    humidityValues.push(h);
    moistureValues.push(m);

    updateCombinedChart(time, t, h, m);
    renderCombinedStats();
}

function updateCombinedChart(label, t, h, m) {
  const ch = combinedChart;
  ch.data.labels.push(label);
  ch.data.datasets[0].data.push(t);
  ch.data.datasets[1].data.push(h);
  ch.data.datasets[2].data.push(m);

  if (ch.data.labels.length > maxDataPoints) {
    ch.data.labels.shift();
    ch.data.datasets.forEach(ds => ds.data.shift());
  }
  ch.update();
}

function computeStats(values) {
    if (!values.length) return { avg: 0, min: 0, max: 0 };
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    return { avg, min, max };
}

function renderCombinedStats() {
  if (!combinedStatsEl) return;
  const t = computeStats(tempValues);
  const h = computeStats(humidityValues);
  const m = computeStats(moistureValues);
  combinedStatsEl.innerHTML = `
    <div class="stat-chip"><span class="label">Avg Temp:</span> <span class="value">${t.avg.toFixed(1)}°C</span></div>
    <div class="stat-chip"><span class="label">Min Temp:</span> <span class="value">${t.min.toFixed(1)}°C</span></div>
    <div class="stat-chip"><span class="label">Max Temp:</span> <span class="value">${t.max.toFixed(1)}°C</span></div>
    <div class="stat-chip"><span class="label">Avg Humidity:</span> <span class="value">${h.avg.toFixed(1)}%</span></div>
    <div class="stat-chip"><span class="label">Min Humidity:</span> <span class="value">${h.min.toFixed(1)}%</span></div>
    <div class="stat-chip"><span class="label">Max Humidity:</span> <span class="value">${h.max.toFixed(1)}%</span></div>
    <div class="stat-chip"><span class="label">Avg Moisture:</span> <span class="value">${m.avg.toFixed(1)}%</span></div>
    <div class="stat-chip"><span class="label">Min Moisture:</span> <span class="value">${m.min.toFixed(1)}%</span></div>
    <div class="stat-chip"><span class="label">Max Moisture:</span> <span class="value">${m.max.toFixed(1)}%</span></div>
  `;
}

function updateDashboard(data) {
    const t = parseFloat(data.temperature);
    const h = parseFloat(data.humidity);
    const m = parseFloat(data.moisture);

    if (temperatureElement) temperatureElement.textContent = `${t}°C`;
    if (humidityElement) humidityElement.textContent = `${h}%`;
    if (moistureElement) moistureElement.textContent = `${m}%`;

    setGauge(tempGaugeEl, t, 50);
    setGauge(humGaugeEl, h, 100);
    setGauge(moistGaugeEl, m, 100);

    if (t > thresholds.tempHigh) badge(tempBadge, 'warn', 'High'); else badge(tempBadge, 'ok', 'OK');
    if (h < thresholds.humidityLow) badge(humBadge, 'warn', 'Low'); else badge(humBadge, 'ok', 'OK');
    if (m < thresholds.moistureLow) badge(moistBadge, 'danger', 'Dry'); else badge(moistBadge, 'ok', 'OK');
}

function updateRecommendations(data) {
    if (!alertsContainer) return;
    const alerts = [];

    const t = parseFloat(data.temperature);
    const h = parseFloat(data.humidity);
    const m = parseFloat(data.moisture);

    if (m < OPTIMAL.moisture.low) {
      alerts.push({
        type: 'danger',
        message: 'Moisture level is low. Irrigation recommended.',
        details: `Current moisture: ${m}% (optimal ${OPTIMAL.moisture.low}-${OPTIMAL.moisture.high}%).`
      });
    } else if (m > OPTIMAL.moisture.high) {
      alerts.push({
        type: 'warning',
        message: 'Moisture level is high. Drainage or less irrigation advised.',
        details: `Current moisture: ${m}% (optimal ${OPTIMAL.moisture.low}-${OPTIMAL.moisture.high}%).`
      });
    }

    if (t < OPTIMAL.temp.low || t > OPTIMAL.temp.high) {
      alerts.push({
        type: 'warning',
        message: 'Temperature out of optimal range. Monitor for crop stress.',
        details: `Current temperature: ${t}°C (optimal ${OPTIMAL.temp.low}-${OPTIMAL.temp.high}°C).`
      });
    }

    if (h < OPTIMAL.humidity.low || h > OPTIMAL.humidity.high) {
      alerts.push({
        type: 'warning',
        message: 'Humidity is outside ideal range. Adjust microclimate if possible.',
        details: `Current humidity: ${h}% (ideal ${OPTIMAL.humidity.low}-${OPTIMAL.humidity.high}%).`
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        type: 'success',
        message: 'Soil conditions are optimal for plant growth.',
        details: `T: ${t}°C, H: ${h}%, M: ${m}%.`
      });
    }

    alertsContainer.innerHTML = alerts.map(alert => `
      <div class="alert ${alert.type}">
        <strong>${alert.message}</strong>
        <div class="alert-details">${alert.details}</div>
      </div>
    `).join('');
}

function updateHistoryTable(data) {
    if (!historyTable) return;
    const row = document.createElement('tr');
    row.innerHTML = `
        <td>${new Date().toLocaleString()}</td>
        <td>${data.temperature}°C</td>
        <td>${data.humidity}%</td>
        <td>${data.moisture}%</td>
    `;
    
    if (historyTable.firstChild) {
        historyTable.insertBefore(row, historyTable.firstChild);
    } else {
        historyTable.appendChild(row);
    }
    
    while (historyTable.rows.length > 10) {
        historyTable.deleteRow(historyTable.rows.length - 1);
    }
}

 

function startFirebaseStream() {
  if (!database) {
    console.warn('Firebase database not available. Waiting for real data; mock disabled.');
    return;
  }
  const handleUpdate = (raw) => {
    if (!raw) return;
    let t = parseFloat(raw.temperature);
    let h = parseFloat(raw.humidity);
    let m = parseFloat(raw.moisture);
    if (Number.isFinite(m) && m > 100) {
      m = Math.round(Math.min(100, Math.max(0, (m / 1023) * 100)));
    }
    if (![t, h, m].every(Number.isFinite)) return;
    const data = { temperature: t, humidity: h, moisture: m };
    try { console.debug('Live update', data); } catch(_) {}
    if (suppressNextUpdate) { suppressNextUpdate = false; } else { lastUpdateTs = Date.now(); }
    sensorData.push({ timestamp: Date.now(), ...data });
    updateDashboard(data);
    updateCharts(data);
    updateRecommendations(data);
    updateHistoryTable(data);
    try {
      if (database) {
        database.ref('history').push({ timestamp: Date.now(), ...data });
      }
    } catch (_) {}
  };

  database.ref('current').on('value', (snapshot) => {
    const data = snapshot?.val();
    handleUpdate(data);
  });
}

function initApp() {
    initCharts();
    syncThresholdInputs();
    
    if (temperatureElement) temperatureElement.textContent = 'Loading...';
    if (humidityElement) humidityElement.textContent = 'Loading...';
    if (moistureElement) moistureElement.textContent = 'Loading...';
    
    // If data should be hidden, hide key sections and stop further initialization
    if (HIDE_ALL_DATA) {
      try {
        // Hide combined chart and stats
        const combinedCanvas = document.getElementById('combinedChart');
        combinedCanvas?.parentElement && (combinedCanvas.parentElement.style.display = 'none');
        combinedStatsEl && (combinedStatsEl.style.display = 'none');
        // Hide history panel
        historyPanel && (historyPanel.style.display = 'none');
        // Hide alerts
        alertsContainer && (alertsContainer.style.display = 'none');
        // Clear live values
        if (temperatureElement) temperatureElement.textContent = '';
        if (humidityElement) humidityElement.textContent = '';
        if (moistureElement) moistureElement.textContent = '';
      } catch (_) {}
      return;
    }

    if (database && combinedChart) {
      database.ref('current').once('value').then((snapshot) => {
          const raw = snapshot?.val();
          if (!raw) return;
          let t = parseFloat(raw.temperature);
          let h = parseFloat(raw.humidity);
          let m = parseFloat(raw.moisture);
          if (Number.isFinite(m) && m > 100) {
            m = Math.round(Math.min(100, Math.max(0, (m / 1023) * 100)));
          }
          if (![t, h, m].every(Number.isFinite)) return;
          const lastData = { temperature: t, humidity: h, moisture: m };
          lastUpdateTs = Date.now();
          updateDashboard(lastData);
          updateRecommendations(lastData);
          tempValues.push(t); humidityValues.push(h); moistureValues.push(m);
          updateCombinedChart(new Date().toLocaleTimeString(), t, h, m);
          updateHistoryTable(lastData);
          renderCombinedStats();
      });
    }
    fab?.addEventListener('click', () => sidebar.classList.add('open'));
    closeSidebarBtn?.addEventListener('click', () => sidebar.classList.remove('open'));
    saveThresholdsBtn?.addEventListener('click', () => {
      thresholds = {
        moistureLow: Number(moistThresholdInput.value) || thresholds.moistureLow,
        tempHigh: Number(tempThresholdInput.value) || thresholds.tempHigh,
        humidityLow: Number(humThresholdInput.value) || thresholds.humidityLow,
      };
      sidebar.classList.remove('open');
    });
    expandHistoryBtn?.addEventListener('click', () => historyPanel.classList.toggle('expanded'));
    downloadCsvBtn?.addEventListener('click', () => downloadCSV());
    gotoRecommendations?.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelector('.recommendations')?.scrollIntoView({ behavior: 'smooth' });
      sidebar.classList.remove('open');
    });

    const dayBtn = document.getElementById('rangeDay');
    const weekBtn = document.getElementById('rangeWeek');
    if (dayBtn && weekBtn && typeof window.fetchHistory === 'function') {
      const activate = (btn) => {
        dayBtn.classList.remove('active');
        weekBtn.classList.remove('active');
        btn.classList.add('active');
      };
      dayBtn.addEventListener('click', () => { activate(dayBtn); setRange('day'); });
      weekBtn.addEventListener('click', () => { activate(weekBtn); setRange('week'); });
      // Only set initial range if historical fetch is available
      setRange('day');
    }

    try { seedHistoryDemoIfEmpty(); } catch(_) {}
    if (FORCE_SEED_HISTORY) { try { seedHistoryDemo(12, 30).then(() => { if (combinedChart) loadHistory('day'); }); } catch(_) {} }

    const typeLine = document.getElementById('typeLine');
    const typeBar = document.getElementById('typeBar');
    if (typeLine && typeBar) {
      const activateType = (btn) => {
        typeLine.classList.remove('active');
        typeBar.classList.remove('active');
        btn.classList.add('active');
      };
      typeLine.addEventListener('click', () => { activateType(typeLine); setChartType('line'); });
      typeBar.addEventListener('click', () => { activateType(typeBar); setChartType('bar'); });
  
      setChartType('line');
    }

    const histDay = document.getElementById('histDay');
    const histWeek = document.getElementById('histWeek');
    const histMonth = document.getElementById('histMonth');
    const histLine = document.getElementById('histLine');
    const histBar = document.getElementById('histBar');
    if (histDay && histWeek && histMonth) {
      const activate = (btn) => {
        histDay.classList.remove('active');
        histWeek.classList.remove('active');
        histMonth.classList.remove('active');
        btn.classList.add('active');
      };
      histDay.addEventListener('click', () => { activate(histDay); loadHistory('day'); });
      histWeek.addEventListener('click', () => { activate(histWeek); loadHistory('week'); });
      histMonth.addEventListener('click', () => { activate(histMonth); loadHistory('month'); });
      loadHistory('day');
    }
    // If there are no explicit history range controls, still load recent history for visualization
    if (!histDay && historyTable && combinedChart) {
      loadHistory('day');
    }

    startFirebaseStream();

    if (!resetIntervalId) {
      resetIntervalId = setInterval(() => {
        const now = Date.now();
        if (lastUpdateTs && now - lastUpdateTs > INACTIVITY_MS) {
          const zeroData = { temperature: 0, humidity: 0, moisture: 0 };
          try {
            if (database) {
              suppressNextUpdate = true;
              database.ref('current').update(zeroData);
            }
          } catch (_) {}
          updateDashboard(zeroData);
          updateCharts(zeroData);
          updateRecommendations(zeroData);
          updateHistoryTable(zeroData);
          if (alertsContainer) {
            alertsContainer.innerHTML = '<div class="alert warning"><strong>⚠ Device Disconnected — Values Reset to 0</strong></div>';
          }
          lastUpdateTs = Date.now();
        }
      }, 10000);
    }
}
document.addEventListener('DOMContentLoaded', initApp);

function downloadCSV() {
  if (!sensorData.length) return;
  const header = ['timestamp','temperature','humidity','moisture'];
  const rows = sensorData.map(d => [new Date(d.timestamp).toISOString(), d.temperature, d.humidity, d.moisture]);
  const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'soil_readings.csv'; a.click();
  URL.revokeObjectURL(url);
}
