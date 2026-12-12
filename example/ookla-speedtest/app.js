(() => {
  const BRIDGE = 'http://127.0.0.1:8765';
  const INVENTORY = '../speed-test/ookla-global-servers.json';
  const SERVER_API = 'https://www.speedtest.net/speedtest-servers-static.php?threads=8';
  const $ = id => document.getElementById(id);
  let servers = [];
  let filtered = [];
  let selected = null;
  let map = null;
  let markers = null;
  let coordinateIndex = new Map();
  let bridgeOnline = false;
  let busy = false;

  function setBridge(online, message) {
    bridgeOnline = online;
    const state = $('bridge-state');
    state.className = 'bridge-state ' + (online ? 'online' : 'offline');
    state.innerHTML = '<i></i>' + message;
    $('go-button').disabled = !online || busy || !selected;
  }

  async function checkBridge() {
    try {
      const response = await fetch(BRIDGE + '/health', { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      setBridge(true, 'Local Ookla bridge online');
    } catch {
      setBridge(false, 'Local Ookla bridge offline');
    }
  }

  function initMap() {
    if (!window.L) {
      $('server-map').innerHTML = '<div class="empty-state">Map library unavailable. Server search is still available.</div>';
      return;
    }
    map = L.map('server-map', { zoomControl: true, scrollWheelZoom: false, worldCopyJump: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    markers = L.layerGroup().addTo(map);
    map.setView([18, 15], 2);
  }

  function serverLabel(server) {
    return [server.city, server.country].filter(Boolean).join(', ');
  }

  function markerColor(server) {
    return selected && String(selected.id) === String(server.id) ? '#1689ff' : '#91a2ba';
  }

  function renderMap() {
    if (!map || !markers) return;
    markers.clearLayers();
    const points = [];
    const mapped = servers.filter(server => coordinateIndex.has(String(server.id)));
    const stride = Math.max(1, Math.ceil(mapped.length / 650));
    mapped.forEach((server, index) => {
      if (index % stride !== 0 && (!selected || String(server.id) !== String(selected.id))) return;
      const point = coordinateIndex.get(String(server.id));
      const isSelected = selected && String(selected.id) === String(server.id);
      const marker = L.circleMarker([point.lat, point.lon], {
        radius: isSelected ? 7 : 3,
        color: isSelected ? '#fff' : '#25364e',
        weight: isSelected ? 2 : 1,
        fillColor: markerColor(server),
        fillOpacity: isSelected ? 1 : .72
      });
      marker.bindPopup('<strong>' + escapeHtml(server.provider || server.city || 'Speedtest server') +
        '</strong>' + escapeHtml(serverLabel(server)) + '<br>ID ' + escapeHtml(server.id));
      marker.on('click', () => chooseServer(server));
      marker.addTo(markers);
      if (isSelected) points.push([point.lat, point.lon]);
    });
    if (selected && coordinateIndex.has(String(selected.id))) {
      const point = coordinateIndex.get(String(selected.id));
      map.setView([point.lat, point.lon], Math.max(map.getZoom(), 5));
      $('map-server-name').textContent = selected.provider || selected.city;
      $('map-server-meta').textContent = serverLabel(selected) + ' · ID ' + selected.id;
    } else {
      $('map-server-name').textContent = selected ? (selected.provider || selected.city) : 'Not selected';
      $('map-server-meta').textContent = selected ? serverLabel(selected) + ' · Coordinates unavailable' : 'Choose a server to see its location';
      if (!mapped.length) $('map-server-meta').textContent = 'Location coordinates are not available from the server directory response.';
    }
    $('server-count').textContent = servers.length.toLocaleString() + ' servers';
    setTimeout(() => map.invalidateSize(), 80);
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  async function loadCoordinates() {
    try {
      const response = await fetch(SERVER_API, { cache: 'no-store' });
      if (!response.ok) throw new Error('Server directory HTTP ' + response.status);
      const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
      if (xml.querySelector('parsererror')) throw new Error('Invalid server directory XML');
      xml.querySelectorAll('server').forEach(node => {
        const id = node.getAttribute('id');
        const lat = Number(node.getAttribute('lat'));
        const lon = Number(node.getAttribute('lon'));
        if (id && Number.isFinite(lat) && Number.isFinite(lon)) coordinateIndex.set(id, { lat, lon });
      });
      renderMap();
    } catch (error) {
      $('map-server-meta').textContent = 'Map coordinates unavailable: ' + error.message;
    }
  }

  function renderServerList() {
    const query = $('server-search').value.trim().toLowerCase();
    const country = $('country-filter').value;
    filtered = servers.filter(server => {
      const matchesCountry = !country || server.country === country;
      const haystack = [server.id, server.country, server.city, server.provider, server.host].join(' ').toLowerCase();
      return matchesCountry && (!query || haystack.includes(query));
    });
    $('match-count').textContent = filtered.length.toLocaleString() + ' matching servers';
    const list = $('server-list');
    list.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No servers match this search.';
      list.append(empty);
      return;
    }
    const fragment = document.createDocumentFragment();
    filtered.slice(0, 250).forEach(server => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'server-option' + (selected && String(selected.id) === String(server.id) ? ' selected' : '');
      const detail = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = server.provider || server.city || 'Speedtest server';
      const location = document.createElement('span');
      location.textContent = serverLabel(server) + ' · ' + server.host;
      detail.append(name, location);
      const id = document.createElement('em');
      id.textContent = 'ID ' + server.id;
      button.append(detail, id);
      button.addEventListener('click', () => {
        chooseServer(server);
        closeServerPicker();
      });
      fragment.append(button);
    });
    list.append(fragment);
    if (filtered.length > 250) {
      const note = document.createElement('div');
      note.className = 'empty-state';
      note.textContent = 'Showing first 250 results. Refine your search to see more.';
      list.append(note);
    }
  }

  function chooseServer(server) {
    selected = server;
    $('selected-server').textContent = server.provider || server.city || 'Ookla server';
    $('selected-location').textContent = serverLabel(server) + ' · ID ' + server.id;
    $('result-message').textContent = 'Selected ' + (server.provider || server.city) + '. Ready to test.';
    $('go-button').disabled = !bridgeOnline || busy;
    renderMap();
    if (!$('server-modal').hidden) renderServerList();
  }

  function openServerPicker() {
    $('server-modal').hidden = false;
    $('server-search').focus();
    renderServerList();
    if (map) setTimeout(() => map.invalidateSize(), 100);
  }

  function closeServerPicker() {
    $('server-modal').hidden = true;
  }

  function mbps(bytesPerSecond) {
    const value = Number(bytesPerSecond) * 8 / 1000000;
    return Number.isFinite(value) ? value.toFixed(2) : '-';
  }

  function showResult(data) {
    $('ping-value').textContent = Number(data.ping?.latency).toFixed(2);
    $('download-value').textContent = mbps(data.download?.bandwidth);
    $('upload-value').textContent = mbps(data.upload?.bandwidth);
    $('client-isp').textContent = data.isp || data.client?.isp || 'ISP unavailable';
    $('client-ip').textContent = data.client?.ip || 'IP address unavailable';
    const server = data.server || {};
    $('selected-server').textContent = server.name || selected?.provider || 'Ookla server';
    $('selected-location').textContent = [server.location, server.country].filter(Boolean).join(', ') + ' · ID ' + (server.id || selected?.id || '');
    $('result-message').textContent = 'Test completed successfully.';
    if (data.result?.url) {
      $('result-link').href = data.result.url;
      $('result-link').hidden = false;
    }
    $('gauge-caption').textContent = 'DOWNLOAD';
    $('gauge-unit').textContent = 'Mbps';
    $('go-button').textContent = 'GO';
    $('go-button').disabled = !bridgeOnline;
    $('phase').textContent = 'Test complete';
    $('map-server-name').textContent = server.name || selected?.provider || 'Selected server';
    $('map-server-meta').textContent = [server.location, server.country].filter(Boolean).join(', ');
  }

  async function runTest() {
    if (!selected || busy) return;
    if (!bridgeOnline) {
      $('phase').textContent = 'Start the local Ookla bridge first.';
      return;
    }
    busy = true;
    $('go-button').disabled = true;
    $('go-button').textContent = 'WAIT';
    $('gauge').classList.add('running');
    $('gauge-caption').textContent = 'TEST IN PROGRESS';
    $('phase').textContent = 'Running Ookla test against ' + (selected.provider || selected.city) + '…';
    $('result-message').textContent = 'Measuring ping, download and upload from this device.';
    $('result-link').hidden = true;
    try {
      const response = await fetch(BRIDGE + '/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ server_id: Number(selected.id) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Ookla test failed with HTTP ' + response.status);
      showResult(data);
    } catch (error) {
      $('phase').textContent = 'Test failed';
      $('result-message').textContent = error.message;
      $('go-button').textContent = 'GO';
      $('gauge-caption').textContent = 'YOUR SPEED';
    } finally {
      busy = false;
      $('gauge').classList.remove('running');
      $('go-button').disabled = !bridgeOnline || !selected;
    }
  }

  async function loadInventory() {
    try {
      const response = await fetch(INVENTORY, { cache: 'no-store' });
      if (!response.ok) throw new Error('Inventory HTTP ' + response.status);
      const data = await response.json();
      servers = Array.isArray(data.servers) ? data.servers : [];
      if (!servers.length) throw new Error('Server inventory is empty');
      const countries = [...new Set(servers.map(server => server.country).filter(Boolean))].sort();
      countries.forEach(country => {
        const option = document.createElement('option');
        option.value = country;
        option.textContent = country;
        $('country-filter').append(option);
      });
      const defaultServer = servers.find(server => String(server.id) === '34625') ||
        servers.find(server => server.country === 'Philippines') || servers[0];
      chooseServer(defaultServer);
      $('result-message').textContent = servers.length.toLocaleString() + ' servers loaded. Select a server or press GO.';
      renderServerList();
      loadCoordinates();
    } catch (error) {
      $('selected-server').textContent = 'Inventory unavailable';
      $('selected-location').textContent = error.message;
      $('result-message').textContent = 'Could not load server inventory.';
      $('server-list').textContent = error.message;
    }
  }

  $('go-button').addEventListener('click', runTest);
  $('change-server').addEventListener('click', openServerPicker);
  $('map-change-server').addEventListener('click', openServerPicker);
  $('close-modal').addEventListener('click', closeServerPicker);
  $('server-modal').addEventListener('click', event => {
    if (event.target === $('server-modal')) closeServerPicker();
  });
  $('server-search').addEventListener('input', renderServerList);
  $('country-filter').addEventListener('change', renderServerList);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeServerPicker();
  });

  initMap();
  checkBridge();
  loadInventory();
  window.setInterval(checkBridge, 15000);
})();