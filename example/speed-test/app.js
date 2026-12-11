import SpeedTest from 'https://cdn.jsdelivr.net/npm/@cloudflare/speedtest@1.17.0/dist/speedtest.js';

const $ = id => document.getElementById(id);
const engine = new SpeedTest({ autoStart: false, logAimApiUrl: null });
const startButton = $('start-button');
const pauseButton = $('pause-button');
let completedAt = null;

const coloLocations = {
  ATL: { name: 'Atlanta, United States', lat: 33.749, lon: -84.388 },
  BOM: { name: 'Mumbai, India', lat: 19.076, lon: 72.878 },
  CDG: { name: 'Paris, France', lat: 48.857, lon: 2.352 },
  DEL: { name: 'New Delhi, India', lat: 28.614, lon: 77.209 },
  DFW: { name: 'Dallas, United States', lat: 32.777, lon: -96.797 },
  DXB: { name: 'Dubai, United Arab Emirates', lat: 25.204, lon: 55.271 },
  FRA: { name: 'Frankfurt, Germany', lat: 50.11, lon: 8.682 },
  HKG: { name: 'Hong Kong, Hong Kong', lat: 22.319, lon: 114.169 },
  ICN: { name: 'Seoul, South Korea', lat: 37.566, lon: 126.978 },
  IAD: { name: 'Ashburn, United States', lat: 39.043, lon: -77.487 },
  JFK: { name: 'New York, United States', lat: 40.713, lon: -74.006 },
  KIX: { name: 'Osaka, Japan', lat: 34.693, lon: 135.502 },
  LAX: { name: 'Los Angeles, United States', lat: 34.052, lon: -118.244 },
  LHR: { name: 'London, United Kingdom', lat: 51.507, lon: -.128 },
  MNL: { name: 'Manila, Philippines', lat: 14.599, lon: 120.984 },
  NRT: { name: 'Tokyo, Japan', lat: 35.676, lon: 139.65 },
  ORD: { name: 'Chicago, United States', lat: 41.878, lon: -87.63 },
  SIN: { name: 'Singapore, Singapore', lat: 1.352, lon: 103.82 },
  SYD: { name: 'Sydney, Australia', lat: -33.869, lon: 151.209 },
  TYO: { name: 'Tokyo, Japan', lat: 35.676, lon: 139.65 }
};

const fmt = (n, digits = 1) => Number.isFinite(n) ? n.toFixed(digits) : '-';
const mbps = bps => Number.isFinite(bps) ? bps / 1e6 : undefined;
const byteLabel = bytes => bytes >= 1e6 ? (bytes / 1e6) + 'MB' : (bytes / 1e3) + 'kB';
const phaseNames = { latency: 'Measuring latency', download: 'Measuring download', upload: 'Measuring upload', packetLoss: 'Measuring packet loss' };

function drawGraph(id, points, color) {
  const svg = $(id);
  if (!points.length) {
    svg.innerHTML = '';
    return;
  }
  const values = points.map(p => mbps(p.bps)).filter(Number.isFinite);
  if (!values.length) return;
  const max = Math.max(...values, 1) * 1.12;
  const coords = values.map((v, i) => [i / Math.max(values.length - 1, 1) * 600, 108 - v / max * 100]);
  const line = coords.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ' L600 120 L0 120 Z';
  const sorted = [...values].sort((a, b) => a - b);
  const p90 = sorted[Math.floor((sorted.length - 1) * .9)];
  const y90 = 108 - p90 / max * 100;
  svg.innerHTML = '<path class="chart-area" d="' + area + '"></path><path class="chart-p90" d="M0 ' + y90 + 'H600"></path><path class="chart-line" d="' + line + '"></path>';
}

function renderLatencyPlot(id, points) {
  const el = $(id);
  if (!points.length) {
    el.innerHTML = '<span class="axis-label">ms</span><span class="empty-plot">Waiting for measurements</span>';
    return;
  }
  const max = Math.max(...points, 1);
  el.innerHTML = '<span class="axis-label">ms</span><div class="latency-points">' +
    points.map(v => '<i title="' + fmt(v, 2) + ' ms" style="margin-top:' + (Math.max(0, 1 - v / max) * 20).toFixed(1) + 'px"></i>').join('') +
    '</div>';
}

function renderBandwidthRows(id, points, kind) {
  const groups = new Map();
  for (const point of points) {
    const key = point.bytes;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(point.bps);
  }
  const container = $(id);
  if (!groups.size) {
    container.innerHTML = '<p class="empty-list">Measurements will appear while the test runs.</p>';
    return;
  }
  container.innerHTML = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([bytes, raw]) => {
    const vals = raw.filter(Number.isFinite).sort((a, b) => a - b);
    const max = Math.max(...vals, 1);
    const q = p => vals[Math.min(vals.length - 1, Math.floor((vals.length - 1) * p))] || 0;
    const left = q(.1) / max * 90;
    const width = Math.max(2, (q(.9) - q(.1)) / max * 90);
    const median = q(.5) / max * 90;
    return '<article class="measurement-row"><h3>' + byteLabel(bytes) + ' ' + kind + ' test <small>(' + vals.length + ')</small><span class="chevron">⌄</span></h3><div class="boxplot ' + kind + '"><span class="whisker" style="left:' + left + '%;width:' + Math.max(2, q(1) / max * 90 - left) + '%"></span><span class="box" style="left:' + left + '%;width:' + width + '%"></span><span class="median" style="left:' + median + '%"></span><span class="dots">' + vals.map(() => '<i></i>').join('') + '</span></div><div class="plot-scale"><span>0</span><span>' + fmt(max / 1e6, 0) + 'M</span><span>' + fmt(max / 1e6, 0) + 'M</span></div></article>';
  }).join('');
}

function updateResults(results) {
  const download = results.getDownloadBandwidthPoints();
  const upload = results.getUploadBandwidthPoints();
  $('download-value').textContent = fmt(mbps(results.getDownloadBandwidth()));
  $('upload-value').textContent = fmt(mbps(results.getUploadBandwidth()));
  drawGraph('download-chart', download, 'orange');
  drawGraph('upload-chart', upload, 'purple');

  $('latency-value').textContent = fmt(results.getUnloadedLatency(), 2);
  $('jitter-value').textContent = fmt(results.getUnloadedJitter(), 2);
  $('download-latency').textContent = fmt(results.getDownLoadedLatency(), 2);
  $('upload-latency').textContent = fmt(results.getUpLoadedLatency(), 2);
  $('download-jitter').textContent = fmt(results.getDownLoadedJitter(), 2);
  $('upload-jitter').textContent = fmt(results.getUpLoadedJitter(), 2);
  const loss = results.getPacketLoss();
  $('packet-loss-value').textContent = Number.isFinite(loss) ? fmt(loss * 100, 2) : 'Not measured';

  const latencyPoints = results.getUnloadedLatencyPoints();
  $('latency-count').textContent = '(' + latencyPoints.length + ' samples)';
  renderLatencyPlot('latency-plot', latencyPoints);
  renderLatencyPlot('download-latency-plot', results.getDownLoadedLatencyPoints());
  renderLatencyPlot('upload-latency-plot', results.getUpLoadedLatencyPoints());
  renderBandwidthRows('download-measurements', download, 'download');
  renderBandwidthRows('upload-measurements', upload, 'upload');
}

function updateScores(results) {
  const scores = results.getScores();
  for (const [key, id] of [['streaming', 'streaming-score'], ['gaming', 'gaming-score'], ['rtc', 'rtc-score']]) {
    const score = scores[key];
    if (!score) {
      $(id).textContent = 'Pending';
      continue;
    }
    const stars = Math.max(0, Math.min(5, Number(score.classificationIdx) + 1));
    $(id).innerHTML = '<span class="score-stars" aria-label="' + stars + ' out of 5 stars">' +
      '★'.repeat(stars) + '<span class="empty-stars">' + '☆'.repeat(5 - stars) + '</span></span>' +
      '<span class="score-label">' + score.classificationName + '</span>';
  }
}

function setState(text) {
  $('test-status').textContent = text;
}

engine.onResultsChange = () => updateResults(engine.results);
function formatPayload(bytes) {
  if (!Number.isFinite(bytes)) return '';
  return bytes >= 1e6 ? (bytes / 1e6).toFixed(bytes % 1e6 === 0 ? 0 : 1) + ' MB' : Math.round(bytes / 1e3) + ' kB';
}

function showPhase({ measurement }) {
  const strip = $('phase-strip');
  const type = measurement.type;
  strip.dataset.phase = type;
  strip.classList.remove('is-paused');
  const label = phaseNames[type] || 'Measuring connection';
  let detail = '';
  if (type === 'download' || type === 'upload') {
    detail = label.replace('Measuring ', '') + ' · ' + formatPayload(measurement.bytes);
  } else if (type === 'latency') {
    detail = 'Latency · ' + (measurement.numPackets || 0) + ' packets';
  } else if (type === 'packetLoss') {
    detail = 'Packet loss · ' + (measurement.numPackets || 0).toLocaleString() + ' packets';
  }
  $('phase-label').textContent = label;
  $('phase-detail').textContent = detail;
  setState(label + (detail ? ' · ' + detail.split(' · ').slice(-1)[0] : ''));
}

engine.onPhaseChange = showPhase;
engine.onRunningChange = running => {
  startButton.disabled = running;
  pauseButton.disabled = !running;
  pauseButton.textContent = running ? 'Ⅱ Pause' : '▶ Resume';
  if (running) {
    setState('Testing…');
    $('phase-strip').classList.remove('is-paused');
  } else if (!engine.isFinished) {
    setState('Paused');
    $('phase-strip').classList.add('is-paused');
  }
};
engine.onFinish = results => {
  updateResults(results);
  updateScores(results);
  startButton.disabled = false;
  startButton.textContent = '↻ Retest';
  $('phase-strip').dataset.phase = 'complete';
  $('phase-strip').classList.remove('is-paused');
  $('phase-label').textContent = 'Test complete';
  $('phase-detail').textContent = 'All configured measurements finished';
  completedAt = new Date();
  $('measured-at').textContent = 'Measured at ' + completedAt.toLocaleTimeString();
  setState('Complete');
  pauseButton.disabled = true;
  pauseButton.textContent = 'Ⅱ Pause';
};
engine.onError = message => {
  setState('Measurement issue: ' + message);
};

startButton.addEventListener('click', () => {
  if (engine.isFinished) {
    engine.restart();
    $('phase-strip').dataset.phase = 'idle';
    $('phase-strip').classList.remove('is-paused');
    $('phase-label').textContent = 'Starting test';
    $('phase-detail').textContent = 'Preparing measurements';
    $('measured-at').textContent = '';
    setState('Starting test…');
  } else {
    engine.play();
  }
});
pauseButton.addEventListener('click', () => {
  if (engine.isRunning) engine.pause();
  else if (!engine.isFinished) engine.play();
});
$('copy-button').addEventListener('click', async () => {
  const summary = engine.results.getSummary();
  try {
    await navigator.clipboard.writeText(JSON.stringify(summary, null, 2));
    setState('Results copied');
  } catch {
    setState('Copy unavailable in this browser');
  }
});

let mapInstance;
let mapMarkers;

function ensureMap() {
  if (mapInstance || !window.L || !$('map-canvas')) return;
  mapInstance = L.map('map-canvas', { zoomControl: true, scrollWheelZoom: false, worldCopyJump: true });
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 18,
    subdomains: 'abcd',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }).addTo(mapInstance);
  mapMarkers = L.layerGroup().addTo(mapInstance);
  mapInstance.setView([20, 0], 2);
}

function updateMap(user, edge) {
  ensureMap();
  if (!mapInstance) return;
  mapMarkers.clearLayers();
  const points = [];
  if (user) {
    L.circleMarker([user.lat, user.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#2878bd', fillOpacity: 1 })
      .bindPopup('Your approximate location').addTo(mapMarkers);
    points.push([user.lat, user.lon]);
  }
  if (edge) {
    L.circleMarker([edge.lat, edge.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#f48120', fillOpacity: 1 })
      .bindPopup('Cloudflare server location').addTo(mapMarkers);
    points.push([edge.lat, edge.lon]);
  }
  if (points.length === 2) {
    L.polyline(points, { color: '#f48120', weight: 2, dashArray: '5 6', opacity: .9 }).addTo(mapMarkers);
    mapInstance.fitBounds(L.latLngBounds(points).pad(.35), { maxZoom: 5 });
  } else if (points.length === 1) {
    mapInstance.setView(points[0], 4);
  }
  setTimeout(() => mapInstance && mapInstance.invalidateSize(), 100);
}

async function loadConnectionInfo() {
  try {
    const response = await fetch('https://speed.cloudflare.com/meta', { cache: 'no-store' });
    if (!response.ok) throw new Error('Metadata HTTP ' + response.status);
    const meta = await response.json();
    const ip = typeof meta.clientIp === 'string' ? meta.clientIp : '';
    const asn = Number(meta.asn);
    const org = typeof meta.asOrganization === 'string' ? meta.asOrganization : '';
    const colo = typeof meta.colo === 'string' ? meta.colo.toUpperCase() : '';
    const edge = coloLocations[colo];

    $('ip-version').textContent = ip.includes(':') ? 'IPv6' : ip ? 'IPv4' : 'Unavailable';
    $('ip-address').textContent = ip || 'Unavailable';
    $('network-name').textContent = org && Number.isFinite(asn) && asn > 0 ? org + ' (AS' + asn + ')' : org || (asn > 0 ? 'AS' + asn : 'Unavailable');
    $('server-location').textContent = edge ? edge.name + ' (' + colo + ')' : colo || 'Unavailable';

    const userLat = Number(meta.latitude);
    const userLon = Number(meta.longitude);
    const user = Number.isFinite(userLat) && Number.isFinite(userLon) ? { lat: userLat, lon: userLon } : null;
    updateMap(user, edge);
  } catch (error) {
    $('ip-version').textContent = 'Unavailable';
    $('ip-address').textContent = 'Unavailable';
    $('network-name').textContent = 'Unavailable';
    $('server-location').textContent = 'Unavailable';
    console.error(error);
  }
}

loadConnectionInfo();
