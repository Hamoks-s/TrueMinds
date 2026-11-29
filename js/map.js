// Map page for responders.
// Shows everyone registered in the responder's kraj, live SOS calls,
// lets responders say "I'm going to help" and mark people as rescued.

const KRAJ_CENTERS = {
  'Bratislavský': [48.1486, 17.1077],
  'Trnavský': [48.3774, 17.5872],
  'Trenčiansky': [48.8945, 18.0444],
  'Nitriansky': [48.3061, 18.0764],
  'Žilinský': [49.2231, 18.7394],
  'Banskobystrický': [48.7363, 19.1462],
  'Prešovský': [48.9984, 21.2339],
  'Košický': [48.7164, 21.2611],
};
const SLOVAKIA_CENTER = [48.7, 19.5];

const CHANNEL_NAMES = {
  wifi: 'internet',
  sms: 'SMS',
  satellite: 'satelit',
  flood: 'údaje o povodni',
};

// Rough average speed of a rescue team in a flooded area, used for the arrival estimate.
const RESCUE_SPEED_KMH = 25;

const GROUPS = [
  { key: 'sos', title: 'SOS' },
  { key: 'preventive', title: 'Ohrození povodňou' },
  { key: 'others', title: 'Ďalší v kraji' },
  { key: 'helped', title: 'Zachránení' },
];

const layout = document.getElementById('map-layout');
const listBody = document.getElementById('list-body');
const listOrigin = document.getElementById('list-origin');
const searchInput = document.getElementById('search');
const panelContent = document.getElementById('panel-content');
const nearestCard = document.getElementById('nearest-card');
const floodButton = document.getElementById('flood-button');
const floodButtonText = document.getElementById('flood-button-text');

let me = null;
let people = [];
let selectedDeviceId = null;
let myPosition = null;
let knownSosKeys = null;
let floodIsActive = false;
let floodLayer = null;
let myLocationMarker = null;
let markers = [];
let mapHasBeenFitted = false;

// ---------- Map ----------

const map = L.map('map', { zoomControl: false });
L.control.zoom({ position: 'topright' }).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19,
}).addTo(map);

// ---------- Small helpers ----------

function getPersonState(person) {
  if (!person.alert) {
    return 'none';
  }
  if (person.alert.status === 'helped') {
    return 'helped';
  }
  if (person.alert.helpers.length > 0) {
    return 'helping';
  }
  if (person.alert.type === 'preventive') {
    if (person.alert.answer === 'safe') {
      return 'safe';
    }
    if (person.alert.answer === 'need_help') {
      return 'needhelp';
    }
    return 'preventive';
  }
  return 'sos';
}

function needsHelpAfterFloodWarning(person) {
  return person.alert !== null && person.alert.status === 'active' && person.alert.type === 'preventive' && person.alert.answer === 'need_help';
}

// Short text about the answer to the flood warning on the band.
function floodAnswerText(person) {
  if (person.alert.answer === 'safe') {
    return 'V bezpečí';
  }
  if (person.alert.answer === 'need_help') {
    return 'Potrebuje pomoc';
  }
  return 'Bez odpovede';
}

function getPersonGroup(person) {
  if (!person.alert) {
    return 'others';
  }
  if (person.alert.status === 'helped') {
    return 'helped';
  }
  return person.alert.type;
}

function hasActiveSos(person) {
  return person.alert !== null && person.alert.status === 'active' && person.alert.type === 'sos';
}

function getPersonPosition(person) {
  if (person.alert) {
    return [person.alert.lat, person.alert.lon];
  }
  return [person.homeLat, person.homeLon];
}

function getOrigin() {
  if (myPosition) {
    return myPosition;
  }
  return KRAJ_CENTERS[me.kraj] || SLOVAKIA_CENTER;
}

function distanceInKm(from, to) {
  const earthRadiusKm = 6371;
  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const latDifference = toRadians(to[0] - from[0]);
  const lonDifference = toRadians(to[1] - from[1]);

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(toRadians(from[0])) * Math.cos(toRadians(to[0])) * Math.sin(lonDifference / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

function getDistance(person) {
  return distanceInKm(getOrigin(), getPersonPosition(person));
}

function formatDistance(km) {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1).replace('.', ',')} km`;
}

function formatTravelTime(km) {
  const minutes = Math.max(1, Math.round((km / RESCUE_SPEED_KMH) * 60));
  return `~${minutes} min`;
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  const firstLetter = parts[0] ? parts[0][0] : '';
  const lastLetter = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (firstLetter + lastLetter).toUpperCase();
}

function floorText(floor) {
  if (floor === 0) {
    return 'prízemie';
  }
  return `${floor}. poschodie`;
}

function describeHousing(person) {
  if (person.housing === 'dom') {
    return `Rodinný dom, ${floorText(person.floor)}`;
  }
  const liftText = person.lift ? 's výťahom' : 'bez výťahu';
  return `Byt, ${floorText(person.floor)}, ${liftText}`;
}

function shortHousing(person) {
  if (person.housing === 'dom') {
    return 'dom';
  }
  return `byt, ${floorText(person.floor)}`;
}

function removeAccents(text) {
  return String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function matchesSearch(person) {
  const searchText = removeAccents(searchInput.value.trim());
  if (searchText === '') {
    return true;
  }
  const personText = removeAccents(`${person.name} ${person.houseAddress} ${person.disability} ${person.needs}`);
  return searchText.split(/\s+/).every((word) => personText.includes(word));
}

function getVisiblePeople() {
  return people.filter(matchesSearch).sort((a, b) => getDistance(a) - getDistance(b));
}

function findPerson(deviceId) {
  return people.find((person) => person.deviceId === deviceId) || null;
}

// ---------- Left list ----------

function personRowHtml(person) {
  const state = getPersonState(person);
  const selectedClass = person.deviceId === selectedDeviceId ? 'selected' : '';

  let meta = `${escapeHtml(person.disability)} · ${escapeHtml(shortHousing(person))}`;
  if (hasActiveSos(person)) {
    meta = `SOS ${formatTime(person.alert.calledTime)} · ${meta}`;
  } else if (getPersonGroup(person) === 'preventive') {
    meta = `${floodAnswerText(person)} · ${meta}`;
  }

  return `
    <button class="person-row ${selectedClass}" type="button" data-device-id="${person.deviceId}">
      <span class="status-dot ${state}"></span>
      <span class="person-text">
        <span class="person-name">${escapeHtml(person.name)}, <b>${escapeHtml(person.age)}</b></span>
        <span class="person-meta">${meta}</span>
      </span>
      <span class="person-distance">${formatDistance(getDistance(person))}</span>
    </button>`;
}

function renderList() {
  const visiblePeople = getVisiblePeople();

  if (visiblePeople.length === 0) {
    listBody.innerHTML = '<p class="empty-list">Nikto nezodpovedá hľadaniu.</p>';
    return;
  }

  let html = '';
  for (const group of GROUPS) {
    const peopleInGroup = visiblePeople.filter((person) => getPersonGroup(person) === group.key);
    if (peopleInGroup.length === 0) {
      continue;
    }
    html += `<div class="group-title ${group.key}">${group.title}<span class="group-count">${peopleInGroup.length}</span></div>`;
    html += peopleInGroup.map(personRowHtml).join('');
  }
  listBody.innerHTML = html;
}

function renderOriginText() {
  if (myPosition) {
    listOrigin.innerHTML = `${icon('locate')}Vzdialenosť od vašej polohy`;
  } else {
    listOrigin.innerHTML = `${icon('pin')}Vzdialenosť od centra kraja (poloha nie je dostupná)`;
  }
}

listBody.addEventListener('click', (event) => {
  const row = event.target.closest('.person-row');
  if (row) {
    openPanel(Number(row.dataset.deviceId));
  }
});

searchInput.addEventListener('input', () => {
  renderList();
  renderMarkers();
});

// ---------- Markers ----------

function renderMarkers() {
  for (const marker of markers) {
    marker.remove();
  }
  markers = [];

  for (const person of getVisiblePeople()) {
    const state = getPersonState(person);
    const selectedClass = person.deviceId === selectedDeviceId ? 'selected' : '';

    const marker = L.marker(getPersonPosition(person), {
      icon: L.divIcon({
        className: 'pin-wrapper',
        html: `<div class="pin ${state} ${selectedClass}"></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      }),
      zIndexOffset: state === 'sos' ? 1000 : 0,
      title: person.name,
    });

    marker.on('click', () => openPanel(person.deviceId));
    marker.addTo(map);
    markers.push(marker);
  }
}

function drawMyLocation() {
  if (!myPosition) {
    return;
  }
  if (myLocationMarker) {
    myLocationMarker.setLatLng(myPosition);
    return;
  }
  myLocationMarker = L.marker(myPosition, {
    icon: L.divIcon({ className: 'pin-wrapper', html: '<div class="my-location"></div>', iconSize: [32, 32], iconAnchor: [16, 16] }),
    zIndexOffset: 2000,
    title: 'Vaša poloha',
  }).addTo(map);
}

function fitMapToPeopleOnce() {
  if (mapHasBeenFitted || people.length === 0) {
    return;
  }
  const positions = people.map(getPersonPosition);
  map.fitBounds(L.latLngBounds(positions), { padding: [50, 50], maxZoom: 14 });
  mapHasBeenFitted = true;
}

// ---------- Info panel ----------

function statusBannerHtml(person) {
  const state = getPersonState(person);
  const alert = person.alert;

  let iconName = 'info';
  let title = 'Bez aktívneho volania';
  let text = 'Osoba je registrovaná, zatiaľ nepožiadala o pomoc.';

  if (state === 'helped') {
    iconName = 'shield';
    title = 'Zachránený';
    text = `Označené o ${formatTime(alert.helpedTime)}`;
  } else if (alert && alert.type === 'sos') {
    iconName = 'alert';
    title = state === 'helping' ? 'SOS · pomoc prebieha' : 'SOS';
    text = `Prijaté o ${formatTime(alert.calledTime)} cez ${escapeHtml(CHANNEL_NAMES[alert.channel] || alert.channel)}`;
  } else if (alert && alert.type === 'preventive') {
    iconName = 'waves';
    title = 'Ohrozený povodňou';
    if (state === 'helping') {
      title = 'Ohrozený povodňou · pomoc prebieha';
    } else if (state === 'needhelp') {
      title = 'Ohrozený povodňou · potrebuje pomoc';
    } else if (state === 'safe') {
      title = 'Ohrozený povodňou · v bezpečí';
    }
    text = `Odpoveď na náramku: ${floodAnswerText(person).toLowerCase()} · upozornenie o ${formatTime(alert.calledTime)}`;
  }

  return `
    <div class="status-banner ${state}">
      ${icon(iconName)}
      <div><strong>${title}</strong>${text}</div>
    </div>`;
}

function detailHtml(iconName, label, value, isWarning = false) {
  const warningClass = isWarning ? 'warning' : '';
  return `
    <div class="detail">
      <span class="detail-icon">${icon(iconName)}</span>
      <div>
        <div class="detail-label">${label}</div>
        <div class="detail-value ${warningClass}">${value}</div>
      </div>
    </div>`;
}

function helpersHtml(person) {
  if (!person.alert) {
    return '';
  }

  const helpers = person.alert.helpers;
  let content = '<p class="helpers-empty">Zatiaľ nikto nepomáha.</p>';

  if (helpers.length > 0) {
    const chips = helpers.map((helper) => `
      <span class="helper-chip"><span class="avatar">${escapeHtml(getInitials(helper.name))}</span>${escapeHtml(helper.name)}</span>`);
    content = `<div class="helper-chips">${chips.join('')}</div>`;
  }

  return `
    <div class="helpers">
      <h3>${icon('users')}Pomáhajú (${helpers.length})</h3>
      ${content}
    </div>`;
}

function actionsHtml(person) {
  const alert = person.alert;
  if (!alert || alert.status === 'helped') {
    return '';
  }

  if (!alert.iAmHelping) {
    return `
      <div class="panel-actions">
        <button class="button button-primary button-block" type="button" id="help-button">${icon('shield')}Idem pomôcť</button>
      </div>`;
  }

  return `
    <div class="panel-actions">
      <button class="button button-secondary button-block" type="button" disabled>${icon('check')}Pomáhate tejto osobe</button>
      <button class="button button-success button-block" type="button" id="helped-button">${icon('shield')}Označiť ako zachránený</button>
    </div>`;
}

function renderPanel() {
  const person = findPerson(selectedDeviceId);
  if (!person) {
    closePanel();
    return;
  }

  const distance = getDistance(person);
  const stairsText = person.stairs ? 'Zvládne schody' : 'Nezvládne schody';

  panelContent.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-name">${escapeHtml(person.name)}</h2>
      <button class="button button-ghost button-icon" type="button" id="close-panel" aria-label="Zavrieť">${icon('close')}</button>
    </div>
    <div class="panel-tags">
      <span class="age-badge">${escapeHtml(person.age)}<small>rokov</small></span>
      <span class="disability-tag">${escapeHtml(person.disability)}</span>
    </div>

    ${statusBannerHtml(person)}

    <div class="stat-tiles">
      <div class="stat-tile"><span>Vzdialenosť</span><strong>${formatDistance(distance)}</strong></div>
      <div class="stat-tile"><span>Odhad príchodu</span><strong>${formatTravelTime(distance)}</strong></div>
    </div>

    <div class="detail-list">
      ${person.needs ? detailHtml('note', 'Dôležité', escapeHtml(person.needs)) : ''}
      ${detailHtml('home', 'Bývanie', escapeHtml(describeHousing(person)))}
      ${detailHtml('stairs', 'Schody', stairsText, !person.stairs)}
      ${detailHtml('pin', 'Adresa', escapeHtml(person.houseAddress))}
      ${detailHtml('phone', 'Kontaktná osoba', `${escapeHtml(person.contactName)}<br>${escapeHtml(person.contactPhone)}`)}
    </div>

    ${helpersHtml(person)}
    ${actionsHtml(person)}
  `;

  document.getElementById('close-panel').addEventListener('click', closePanel);

  const helpButton = document.getElementById('help-button');
  if (helpButton) {
    helpButton.addEventListener('click', () => sendHelpAction(person, 'help', helpButton));
  }

  const helpedButton = document.getElementById('helped-button');
  if (helpedButton) {
    helpedButton.addEventListener('click', () => sendHelpAction(person, 'helped', helpedButton));
  }
}

async function sendHelpAction(person, action, button) {
  button.disabled = true;
  try {
    await postJson(`/api/alerts/${person.alert.id}/${action}`);
    if (action === 'helped') {
      showToast(`${person.name} je označený ako zachránený.`);
    }
    await loadPeople();
  } catch (error) {
    showToast(error.message, 'danger');
    button.disabled = false;
  }
}

// The map gets narrower when the panel opens, so Leaflet must re-measure it.
function resizeMapAfterPanelAnimation(personToShow) {
  setTimeout(() => {
    map.invalidateSize();
    if (personToShow) {
      map.panTo(getPersonPosition(personToShow), { animate: true });
    }
  }, 360);
}

function openPanel(deviceId) {
  const person = findPerson(deviceId);
  if (!person) {
    return;
  }
  selectedDeviceId = deviceId;
  layout.classList.add('panel-open');
  renderPanel();
  renderList();
  renderMarkers();
  resizeMapAfterPanelAnimation(person);
}

function closePanel() {
  selectedDeviceId = null;
  layout.classList.remove('panel-open');
  renderList();
  renderMarkers();
  resizeMapAfterPanelAnimation(null);
}

document.getElementById('map-dim').addEventListener('click', closePanel);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && selectedDeviceId !== null) {
    closePanel();
  }
});

// ---------- Nearest SOS card (only visible on phones) ----------

function renderNearestCard() {
  const activeSosPeople = people.filter(hasActiveSos).sort((a, b) => getDistance(a) - getDistance(b));
  const nearest = activeSosPeople[0];

  if (!nearest) {
    nearestCard.classList.add('hidden');
    return;
  }

  const distance = getDistance(nearest);
  nearestCard.classList.remove('hidden');
  nearestCard.dataset.deviceId = nearest.deviceId;
  nearestCard.innerHTML = `
    <span class="status-dot ${getPersonState(nearest)}"></span>
    <span class="person-text">
      <span class="person-name">Najbližšie SOS: ${escapeHtml(nearest.name)}, <b>${escapeHtml(nearest.age)}</b></span>
      <span class="person-meta">${escapeHtml(nearest.disability)} · ${formatTravelTime(distance)}</span>
    </span>
    <span class="person-distance">${formatDistance(distance)}</span>`;
}

nearestCard.addEventListener('click', () => {
  openPanel(Number(nearestCard.dataset.deviceId));
});

// ---------- Drawing everything ----------

function renderAll() {
  renderList();
  renderMarkers();
  renderNearestCard();
  if (selectedDeviceId !== null) {
    renderPanel();
  }
}

// ---------- Loading data from the server ----------

function goToLoginIfLoggedOut(error) {
  if (error.status === 401) {
    window.location.href = '/';
    return true;
  }
  return false;
}

// Every SOS and every "I need help" answer gets a key like "12:sos".
// A key we have not seen before means something new happened.
function getAlarmKeys(person) {
  const keys = [];
  if (hasActiveSos(person)) {
    keys.push(`${person.alert.id}:sos`);
  }
  if (needsHelpAfterFloodWarning(person)) {
    keys.push(`${person.alert.id}:need_help`);
  }
  return keys;
}

function announceNewAlarms() {
  const currentKeys = [];

  for (const person of people) {
    for (const key of getAlarmKeys(person)) {
      currentKeys.push(key);

      const isNew = knownSosKeys !== null && !knownSosKeys.includes(key);
      if (!isNew) {
        continue;
      }
      if (key.endsWith(':sos')) {
        showToast(`Nové SOS: ${person.name}, ${person.age} rokov`, 'danger');
      } else {
        showToast(`Povodeň: ${person.name} potrebuje pomoc`, 'danger');
      }
    }
  }

  knownSosKeys = currentKeys;
}

async function loadPeople() {
  try {
    people = await getJson('/api/people');
  } catch (error) {
    if (!goToLoginIfLoggedOut(error)) {
      showToast(error.message, 'danger');
    }
    return;
  }
  announceNewAlarms();
  renderAll();
  fitMapToPeopleOnce();
}

async function loadFlood() {
  let flood;
  try {
    flood = await getJson('/api/flood');
  } catch (error) {
    goToLoginIfLoggedOut(error);
    return;
  }

  floodIsActive = flood.active;

  if (floodLayer) {
    floodLayer.remove();
    floodLayer = null;
  }

  if (floodIsActive) {
    floodLayer = L.polygon(flood.area, {
      color: '#2f5bea',
      weight: 2,
      dashArray: '6 6',
      fillColor: '#2f5bea',
      fillOpacity: 0.18,
    }).addTo(map);
    floodLayer.bindTooltip(escapeHtml(flood.name), { sticky: true });
  }

  floodButton.classList.toggle('active', floodIsActive);
  floodButtonText.textContent = floodIsActive ? 'Ukončiť povodeň' : 'Simulovať povodeň';
  floodButton.setAttribute('aria-label', floodButtonText.textContent);
}

floodButton.addEventListener('click', async () => {
  floodButton.disabled = true;

  try {
    if (floodIsActive) {
      await postJson('/api/flood/stop');
      showToast('Simulácia povodne bola ukončená.');
    } else {
      const result = await postJson('/api/flood/start');
      showToast(`Povodeň v Žiline: v ohrození je ${result.peopleInDanger} registrovaných osôb.`);
    }
    await loadFlood();
    await loadPeople();

    if (floodLayer) {
      map.flyToBounds(floodLayer.getBounds(), { padding: [40, 40], duration: 0.8 });
    }
  } catch (error) {
    if (!goToLoginIfLoggedOut(error)) {
      showToast(error.message, 'danger');
    }
  }

  floodButton.disabled = false;
});

// ---------- Live updates ----------

function listenForLiveUpdates() {
  const liveUpdates = new EventSource('/api/events');
  liveUpdates.addEventListener('update', loadPeople);
  liveUpdates.addEventListener('flood', loadFlood);
}

// ---------- My location ----------

function watchMyLocation() {
  renderOriginText();

  if (!navigator.geolocation) {
    return;
  }

  navigator.geolocation.watchPosition(
    (position) => {
      const isFirstPosition = myPosition === null;
      myPosition = [position.coords.latitude, position.coords.longitude];
      drawMyLocation();
      renderOriginText();
      renderList();
      renderNearestCard();
      if (isFirstPosition && selectedDeviceId !== null) {
        renderPanel();
      }
    },
    () => {
      renderOriginText();
    },
    { enableHighAccuracy: true, maximumAge: 10000 }
  );
}

// ---------- Logout ----------

document.getElementById('logout-button').addEventListener('click', async () => {
  try {
    await postJson('/api/logout');
  } finally {
    window.location.href = '/';
  }
});

// ---------- Start ----------

async function start() {
  try {
    me = await getJson('/api/me');
  } catch (error) {
    window.location.href = '/';
    return;
  }

  document.getElementById('kraj-name').textContent = `${me.kraj} kraj`;
  document.getElementById('user-name').textContent = me.displayName;
  document.getElementById('user-initials').textContent = getInitials(me.displayName);

  map.setView(KRAJ_CENTERS[me.kraj] || SLOVAKIA_CENTER, 11);

  await loadFlood();
  await loadPeople();
  watchMyLocation();
  listenForLiveUpdates();

  // Reload once a minute, so rescued people move back home on time
  // even when nothing else happens.
  setInterval(loadPeople, 60 * 1000);
}

start();
