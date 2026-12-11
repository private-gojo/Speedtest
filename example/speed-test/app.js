import SpeedTest from 'https://cdn.jsdelivr.net/npm/@cloudflare/speedtest@1.17.0/dist/speedtest.js';

const $ = id => document.getElementById(id);
const engine = new SpeedTest({ autoStart: false, logAimApiUrl: null });
const startButton = $('start-button');
const pauseButton = $('pause-button');
const rabbit = $('speed-rabbit');
const rabbitImages = {
  idle: 'https://speed.cloudflare.com/static/img/speedrabbit-static.png',
  running: 'https://speed.cloudflare.com/static/img/speedrabbit-animate.gif'
};
function setRabbitRunning(running) {
  if (!rabbit) return;
  const src = running ? rabbitImages.running : rabbitImages.idle;
  if (rabbit.getAttribute('src') !== src) rabbit.src = src;
}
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
  $('packet-loss-value').textContent = Number.isFinite(loss) ? fmt(loss * 100, 2) : 'Not configured';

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
  for (const key of ['streaming', 'gaming', 'rtc']) {
    const score = scores[key];
    const label = $(key + '-score');
    const stars = $(key + '-stars');
    const starIcons = stars.querySelectorAll('svg');
    if (!score) {
      label.textContent = 'Pending';
      label.removeAttribute('data-classification');
      stars.setAttribute('aria-label', 'Score pending');
      starIcons.forEach(star => star.classList.remove('is-filled'));
      continue;
    }
    const rating = Math.max(0, Math.min(4, Number(score.classificationIdx)));
    label.textContent = score.classificationName;
    label.dataset.classification = score.classificationName;
    stars.setAttribute('aria-label', score.classificationName + ', ' + (rating + 1) + ' out of 5 stars');
    starIcons.forEach((star, index) => star.classList.toggle('is-filled', index <= rating));
  }
}

function setState(text) {
  $('test-status').textContent = text;
}

engine.onResultsChange = () => updateResults(engine.results);
engine.onPhaseChange = ({ measurement }) => {
  const label = phaseNames[measurement.type];
  if (label) setState(label);
};
engine.onRunningChange = running => {
  startButton.disabled = running;
  pauseButton.disabled = !running;
  pauseButton.textContent = running ? 'Ⅱ Pause' : '▶ Resume';
  setRabbitRunning(running);
  if (running) {
    setState('Testing…');
  } else if (!engine.isFinished) {
    setState('Paused');
  }
};
engine.onFinish = results => {
  updateResults(results);
  updateScores(results);
  setRabbitRunning(false);
  startButton.disabled = false;
  startButton.textContent = '↻ Retest';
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
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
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
    const [traceResponse, metaResponse] = await Promise.all([
      fetch('https://speed.cloudflare.com/cdn-cgi/trace', { cache: 'no-store' }),
      fetch('https://speed.cloudflare.com/meta', { cache: 'no-store' }).catch(() => null)
    ]);
    if (!traceResponse.ok) throw new Error('Trace HTTP ' + traceResponse.status);

    const traceText = await traceResponse.text();
    const trace = Object.fromEntries(
      traceText.trim().split(/\\r?\\n/).map(line => {
        const separator = line.indexOf('=');
        return separator < 0 ? null : [line.slice(0, separator), line.slice(separator + 1)];
      }).filter(Boolean)
    );

    let meta = {};
    if (metaResponse?.ok) {
      try {
        meta = await metaResponse.json();
      } catch {
        meta = {};
      }
    }

    const ip = trace.ip || (typeof meta.clientIp === 'string' ? meta.clientIp : '');
    const asn = Number(meta.asn);
    const org = typeof meta.asOrganization === 'string' ? meta.asOrganization : '';
    const colo = typeof trace.colo === 'string' ? trace.colo.toUpperCase() : '';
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
