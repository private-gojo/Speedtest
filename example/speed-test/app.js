import SpeedTest from 'https://cdn.jsdelivr.net/npm/@cloudflare/speedtest@1.17.0/dist/speedtest.js';

const $ = id => document.getElementById(id);
const engine = new SpeedTest({ autoStart: false, logAimApiUrl: null });
const startButton = $('start-button');
const pauseButton = $('pause-button');
const statusText = $('test-status');

const coloLocations = {
  ATL: ['Atlanta', 'United States', 84, 45],
  BOM: ['Mumbai', 'India', 69, 59],
  CDG: ['Paris', 'France', 48, 36],
  DEL: ['New Delhi', 'India', 68, 53],
  DFW: ['Dallas', 'United States', 24, 43],
  DXB: ['Dubai', 'United Arab Emirates', 61, 51],
  FRA: ['Frankfurt', 'Germany', 52, 34],
  HKG: ['Hong Kong', 'Hong Kong', 79, 56],
  ICN: ['Seoul', 'South Korea', 84, 40],
  IAD: ['Ashburn', 'United States', 84, 38],
  JFK: ['New York', 'United States', 86, 39],
  KIX: ['Osaka', 'Japan', 87, 44],
  LAX: ['Los Angeles', 'United States', 17, 43],
  LHR: ['London', 'United Kingdom', 47, 34],
  MNL: ['Manila', 'Philippines', 81, 59],
  NRT: ['Tokyo', 'Japan', 88, 42],
  ORD: ['Chicago', 'United States', 77, 39],
  SIN: ['Singapore', 'Singapore', 76, 66],
  SYD: ['Sydney', 'Australia', 91, 83],
  TYO: ['Tokyo', 'Japan', 88, 42]
};

const formatSpeed = bps => Number.isFinite(bps) ? (bps / 1e6).toFixed(1) : '—';
const formatMs = value => Number.isFinite(value) ? value.toFixed(0) : '—';

function setGauge(direction, bps) {
  const value = Number.isFinite(bps) ? bps / 1e6 : 0;
  const max = 1000;
  const progress = Math.min(value / max, 1);
  const gauge = $(`${direction}-gauge`);
  gauge.style.setProperty('--value', String(progress));
  gauge.querySelector('.gauge-progress').style.strokeDashoffset = String(283 * (1 - progress));
  $(`${direction}-value`).textContent = formatSpeed(bps);
}

function updateMeasurements(results) {
  setGauge('download', results.getDownloadBandwidth());
  setGauge('upload', results.getUploadBandwidth());
  $('latency-value').innerHTML = `${formatMs(results.getUnloadedLatency())} <small>ms</small>`;
  $('jitter-value').innerHTML = `${formatMs(results.getUnloadedJitter())} <small>ms</small>`;

  const loss = results.getPacketLoss();
  if (Number.isFinite(loss)) {
    $('packet-loss-value').innerHTML = `${(loss * 100).toFixed(2)} <small>%</small>`;
    $('packet-loss-note').textContent = 'Measured';
  } else {
    $('packet-loss-value').innerHTML = '— <small>%</small>';
    $('packet-loss-note').textContent = 'Not measured';
  }
}

function updateScores(scores) {
  const labels = { streaming: 'Streaming', gaming: 'Gaming', rtc: 'Video Calls' };
  for (const key of Object.keys(labels)) {
    const score = scores[key];
    $(`${key}-score`).textContent = score ? String(score.points) : '—';
    const classification = $(`${key}-class`);
    classification.textContent = score ? score.classificationName : 'Pending';
    classification.className = `score-class ${score ? score.classificationName : ''}`;
  }
}

function setStatus(text) {
  statusText.textContent = text;
}

engine.onResultsChange = () => {
  updateMeasurements(engine.results);
};
engine.onRunningChange = running => {
  startButton.disabled = running;
  startButton.innerHTML = running ? 'Testing…' : engine.isFinished ? '↻ Test again' : '▶ Start';
  pauseButton.hidden = !running;
  if (running) setStatus('Measuring your connection…');
};
engine.onPhaseChange = ({ measurement }) => {
  const names = { latency: 'Measuring latency', download: 'Measuring download', upload: 'Measuring upload', packetLoss: 'Measuring packet loss' };
  setStatus(names[measurement.type] || 'Measuring connection quality…');
};
engine.onFinish = results => {
  updateMeasurements(results);
  updateScores(results.getScores());
  setStatus('Test complete');
  startButton.disabled = false;
  startButton.innerHTML = '↻ Test again';
  pauseButton.hidden = true;
};
engine.onError = message => {
  setStatus('Measurement issue: ' + message);
};

startButton.addEventListener('click', () => {
  if (engine.isFinished) {
    updateScores({});
    updateMeasurements({ getDownloadBandwidth: () => undefined, getUploadBandwidth: () => undefined, getUnloadedLatency: () => undefined, getUnloadedJitter: () => undefined, getPacketLoss: () => undefined });
    engine.restart();
  } else {
    engine.play();
  }
});
pauseButton.addEventListener('click', () => {
  engine.pause();
  pauseButton.hidden = true;
  startButton.disabled = false;
  startButton.textContent = '▶ Resume';
  setStatus('Test paused');
});
startButton.addEventListener('click', () => {
  if (!engine.isRunning && !engine.isFinished && !pauseButton.hidden) {
    engine.play();
  }
});

async function loadConnectionInfo() {
  try {
    const response = await fetch('https://speed.cloudflare.com/meta', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Metadata request failed: HTTP ${response.status}`);
    const meta = await response.json();

    const ip = typeof meta.clientIp === 'string' ? meta.clientIp : '';
    const isV6 = ip.includes(':');
    $('connection-type').textContent = ip ? (isV6 ? 'IPv6' : 'IPv4') : 'Unavailable';

    const asn = Number(meta.asn);
    const network = meta.asOrganization || '';
    $('network-name').textContent = network && Number.isFinite(asn) && asn > 0
      ? `${network} (AS${asn})`
      : network || (Number.isFinite(asn) && asn > 0 ? `AS${asn}` : 'Unavailable');
    if (Number.isFinite(asn) && asn > 0) {
      $('network-name').innerHTML = '';
      const label = document.createElement('span');
      label.textContent = network ? `${network} (AS${asn})` : `AS${asn}`;
      const link = document.createElement('a');
      link.href = `https://radar.cloudflare.com/quality/as${asn}`;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = label.textContent;
      $('network-name').append(link);
    }

    if (ip) {
      const ipLink = $('ip-address');
      ipLink.textContent = ip;
      ipLink.href = `https://radar.cloudflare.com/ip/${encodeURIComponent(ip)}`;
    } else {
      $('ip-address').textContent = 'Unavailable';
      $('ip-address').removeAttribute('href');
    }

    const colo = String(meta.colo || '').toUpperCase();
    const location = coloLocations[colo];
    const locationText = location ? `${location[0]}, ${location[1]} (${colo})` : (colo || 'Unavailable');
    $('server-location').textContent = locationText;
    $('map-caption').textContent = locationText;
    if (location) {
      $('map-point').style.display = 'block';
      $('map-halo').style.display = 'block';
      $('map-point').setAttribute('cx', String(location[2] * 6));
      $('map-point').setAttribute('cy', String(location[3] * 3));
      $('map-halo').setAttribute('cx', String(location[2] * 6));
      $('map-halo').setAttribute('cy', String(location[3] * 3));
    } else {
      $('map-point').style.display = 'none';
      $('map-halo').style.display = 'none';
    }
  } catch (error) {
    $('connection-type').textContent = 'Unavailable';
    $('server-location').textContent = 'Unavailable';
    $('network-name').textContent = 'Unavailable';
    $('ip-address').textContent = 'Unavailable';
    $('ip-address').removeAttribute('href');
    $('map-caption').textContent = 'Location unavailable';
    setStatus('Connection details could not be loaded');
    console.error(error);
  }
}

loadConnectionInfo();
