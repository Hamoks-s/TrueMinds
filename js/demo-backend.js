// Static demo "backend".
//
// The real dyaz prototype had a Node/Express server with a MySQL database.
// This public demo has no server at all. This file answers the same requests
// (/api/login, /api/people, /api/sos ...) with the same data shapes, and keeps
// all changes in this browser only (localStorage). Nothing is sent anywhere.

// Everything is wrapped in this function, so its helper names (sendSos, register, ...)
// can't clash with the page scripts. Only "demoBackend" is visible outside.
const demoBackend = (() => {
  const DEMO_STATE_KEY = 'dyazDemoState';
  const DEMO_RESPONDER_KEY = 'dyazDemoResponder';
  const DEMO_STATE_VERSION = 1;
  const DEMO_RESPONDER_NAME = 'Vy (demo záchranár)';

  // How long a rescued person stays green on the map, like on the real server.
  const SHOW_RESCUED_FOR_MINUTES = 10;

  const KRAJE = ['Bratislavský', 'Trnavský', 'Trenčiansky', 'Nitriansky', 'Žilinský', 'Banskobystrický', 'Prešovský', 'Košický'];
  const DISABILITIES = ['Vozíčkar', 'Obmedzená pohyblivosť', 'Zrakové postihnutie', 'Sluchové postihnutie', 'Kognitívne postihnutie', 'Ležiaci pacient', 'Iné'];
  const HOUSING_TYPES = ['dom', 'byt'];
  const FLOOD_ANSWERS = ['safe', 'need_help'];

  // ---------- Small helpers ----------

  function demoError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
  }

  function waitMs(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  function timeMinutesAgo(minutes) {
    return new Date(Date.now() - minutes * 60 * 1000).toISOString();
  }

  function nowAsText() {
    return new Date().toISOString();
  }

  // Callers get a copy, so they can never change the saved data by accident.
  function copyOf(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function createRandomToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  // Same "is this point inside the flood area?" check as the real server.
  function isPointInPolygon(lat, lon, polygon) {
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i++) {
      const [latA, lonA] = polygon[i];
      const [latB, lonB] = polygon[j];

      const edgeCrossesOurLatitude = (latA > lat) !== (latB > lat);
      if (!edgeCrossesOurLatitude) {
        continue;
      }

      const lonWhereEdgeCrosses = lonA + ((lat - latA) * (lonB - lonA)) / (latB - latA);
      if (lon < lonWhereEdgeCrosses) {
        inside = !inside;
      }
    }

    return inside;
  }

  function isInFloodArea(lat, lon) {
    return isPointInPolygon(lat, lon, DEMO_FLOOD_AREA);
  }

  // ---------- Saved demo data ----------

  function createStartingState() {
    const alerts = DEMO_ALERTS.map((demoAlert, index) => {
      const person = DEMO_PEOPLE.find((candidate) => candidate.deviceId === demoAlert.deviceId);
      return {
        id: index + 1,
        deviceId: demoAlert.deviceId,
        type: demoAlert.type,
        status: demoAlert.status,
        channel: demoAlert.channel,
        answer: null,
        lat: person.homeLat,
        lon: person.homeLon,
        calledTime: timeMinutesAgo(demoAlert.minutesAgo),
        helpedTime: null,
        helpers: demoAlert.helpers.slice(),
      };
    });

    return {
      version: DEMO_STATE_VERSION,
      people: copyOf(DEMO_PEOPLE),
      alerts,
      nextAlertId: alerts.length + 1,
      floodActive: false,
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_STATE_KEY));
      if (saved && saved.version === DEMO_STATE_VERSION) {
        return saved;
      }
    } catch (brokenData) {
      localStorage.removeItem(DEMO_STATE_KEY);
    }

    const startingState = createStartingState();
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(startingState));
    return startingState;
  }

  function saveState(state, eventNames) {
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
    notifyOpenMaps(eventNames);
  }

  function loadResponder() {
    try {
      return JSON.parse(localStorage.getItem(DEMO_RESPONDER_KEY));
    } catch (brokenData) {
      return null;
    }
  }

  function requireResponder() {
    const responder = loadResponder();
    if (!responder || !KRAJE.includes(responder.kraj)) {
      throw demoError(401, 'Nie ste prihlásený.');
    }
    return responder;
  }

  function resetDemo() {
    localStorage.removeItem(DEMO_STATE_KEY);
    localStorage.removeItem('dyazDevice');
    window.location.reload();
  }

  // ---------- Live updates (replaces the server's EventSource) ----------
  // The map opens new EventSource('/api/events'). In the demo, that object is this
  // small stand-in, and we "send" it events whenever the demo data changes.

  const openDemoEventSources = [];

  class DemoEventSource {
    constructor() {
      this.listeners = {};
      openDemoEventSources.push(this);
    }

    addEventListener(eventName, callback) {
      if (!this.listeners[eventName]) {
        this.listeners[eventName] = [];
      }
      this.listeners[eventName].push(callback);
    }

    send(eventName) {
      const callbacks = this.listeners[eventName] || [];
      for (const callback of callbacks) {
        callback({ data: '{}' });
      }
    }

    close() {}
  }

  window.EventSource = DemoEventSource;

  function notifyOpenMaps(eventNames) {
    setTimeout(() => {
      for (const source of openDemoEventSources) {
        for (const eventName of eventNames) {
          source.send(eventName);
        }
      }
    }, 0);
  }

  // When another tab changes the demo data (for example the SOS page),
  // the map in this tab updates too.
  window.addEventListener('storage', (event) => {
    if (event.key === DEMO_STATE_KEY) {
      notifyOpenMaps(['flood', 'update']);
    }
  });

  // ---------- People and alerts ----------

  function findLatestAlert(state, deviceId) {
    let latest = null;
    for (const alert of state.alerts) {
      if (alert.deviceId === deviceId && (latest === null || alert.id > latest.id)) {
        latest = alert;
      }
    }
    return latest;
  }

  function findActiveAlert(state, deviceId) {
    const latest = findLatestAlert(state, deviceId);
    if (latest && latest.status === 'active') {
      return latest;
    }
    return null;
  }

  function wasRescuedLongAgo(alert) {
    if (alert.status !== 'helped' || !alert.helpedTime) {
      return false;
    }
    const minutesSinceRescue = (Date.now() - new Date(alert.helpedTime).getTime()) / 60000;
    return minutesSinceRescue > SHOW_RESCUED_FOR_MINUTES;
  }

  // Builds a person exactly like GET /api/people on the real server.
  function buildPerson(state, person, responder) {
    const result = {
      deviceId: person.deviceId,
      name: person.name,
      age: person.age,
      disability: person.disability,
      needs: person.needs,
      housing: person.housing,
      houseAddress: person.houseAddress,
      floor: person.floor,
      lift: person.lift,
      stairs: person.stairs,
      contactName: person.contactName,
      contactPhone: person.contactPhone,
      homeLat: person.homeLat,
      homeLon: person.homeLon,
      alert: null,
    };

    const alert = findLatestAlert(state, person.deviceId);
    if (alert && !wasRescuedLongAgo(alert)) {
      result.alert = {
        id: alert.id,
        type: alert.type,
        status: alert.status,
        channel: alert.channel,
        answer: alert.answer,
        lat: alert.lat,
        lon: alert.lon,
        calledTime: alert.calledTime,
        helpedTime: alert.helpedTime,
        helpers: alert.helpers.map((name) => ({ name })),
        iAmHelping: alert.helpers.includes(responder.displayName),
      };
    }

    return result;
  }

  function findAlertInMyKraj(state, alertId, kraj) {
    const alert = state.alerts.find((candidate) => candidate.id === Number(alertId));
    if (!alert) {
      return null;
    }
    const person = state.people.find((candidate) => candidate.deviceId === alert.deviceId);
    if (!person || person.kraj !== kraj) {
      return null;
    }
    return alert;
  }

  function addAlert(state, deviceId, type, channel, lat, lon) {
    state.alerts.push({
      id: state.nextAlertId,
      deviceId,
      type,
      status: 'active',
      channel,
      answer: null,
      lat,
      lon,
      calledTime: nowAsText(),
      helpedTime: null,
      helpers: [],
    });
    state.nextAlertId += 1;
  }

  function findDevice(state, deviceId, deviceToken) {
    const person = state.people.find((candidate) => candidate.deviceId === Number(deviceId));
    if (!person || !person.deviceToken || person.deviceToken !== deviceToken) {
      return null;
    }
    return person;
  }

  // ---------- Registration check (same rules as the real server) ----------

  function cleanText(value, maxLength) {
    if (typeof value !== 'string') {
      return '';
    }
    return value.trim().slice(0, maxLength);
  }

  function toWholeNumber(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const number = Number(value);
    if (!Number.isInteger(number)) {
      return null;
    }
    return number;
  }

  function validateRegistration(body) {
    const errors = [];

    const name = cleanText(body.name, 100);
    if (name.length < 2) {
      errors.push('Zadajte meno a priezvisko.');
    }

    const age = toWholeNumber(body.age);
    if (age === null || age < 0 || age > 120) {
      errors.push('Zadajte platný vek.');
    }

    const disability = cleanText(body.disability, 100);
    if (!DISABILITIES.includes(disability)) {
      errors.push('Vyberte typ postihnutia.');
    }

    const housing = cleanText(body.housing, 10);
    if (!HOUSING_TYPES.includes(housing)) {
      errors.push('Vyberte, či bývate v dome alebo v byte.');
    }

    const houseAddress = cleanText(body.houseAddress, 255);
    if (houseAddress.length < 3) {
      errors.push('Zadajte adresu.');
    }

    const floor = toWholeNumber(body.floor);
    if (floor === null || floor < -2 || floor > 60) {
      errors.push('Zadajte platné poschodie.');
    }

    const kraj = cleanText(body.kraj, 50);
    if (!KRAJE.includes(kraj)) {
      errors.push('Vyberte kraj.');
    }

    const contactName = cleanText(body.contactName, 100);
    if (contactName.length < 2) {
      errors.push('Zadajte meno kontaktnej osoby.');
    }

    const contactPhone = cleanText(body.contactPhone, 25).replaceAll(' ', '');
    if (!/^\+?[0-9]{6,15}$/.test(contactPhone)) {
      errors.push('Zadajte platné telefónne číslo kontaktnej osoby.');
    }

    const lat = Number(body.lat);
    const lon = Number(body.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      errors.push('Zdieľajte svoju polohu.');
    }

    return {
      errors,
      data: {
        name,
        age,
        disability,
        needs: cleanText(body.needs, 500),
        housing,
        houseAddress,
        floor,
        lift: body.lift === true,
        stairs: body.stairs === true,
        kraj,
        contactName,
        contactPhone,
        lat,
        lon,
      },
    };
  }

  // ---------- The routes ----------

  function login(body) {
    const kraj = typeof body.kraj === 'string' ? body.kraj : '';
    if (!KRAJE.includes(kraj)) {
      throw demoError(400, 'Vyberte kraj.');
    }
    localStorage.setItem(DEMO_RESPONDER_KEY, JSON.stringify({ kraj, displayName: DEMO_RESPONDER_NAME }));
    return { ok: true };
  }

  function logout() {
    localStorage.removeItem(DEMO_RESPONDER_KEY);
    return { ok: true };
  }

  function getMe() {
    const responder = requireResponder();
    return { username: 'demo', displayName: responder.displayName, kraj: responder.kraj };
  }

  function getPeople() {
    const responder = requireResponder();
    const state = loadState();
    const peopleInMyKraj = state.people.filter((person) => person.kraj === responder.kraj);
    return peopleInMyKraj.map((person) => buildPerson(state, person, responder));
  }

  function startHelping(alertId) {
    const responder = requireResponder();
    const state = loadState();

    const alert = findAlertInMyKraj(state, alertId, responder.kraj);
    if (!alert) {
      throw demoError(404, 'Volanie sa nenašlo.');
    }
    if (alert.status !== 'active') {
      throw demoError(400, 'Táto osoba už bola zachránená.');
    }

    if (!alert.helpers.includes(responder.displayName)) {
      alert.helpers.push(responder.displayName);
    }
    saveState(state, ['update']);
    return { ok: true };
  }

  function markAsRescued(alertId) {
    const responder = requireResponder();
    const state = loadState();

    const alert = findAlertInMyKraj(state, alertId, responder.kraj);
    if (!alert) {
      throw demoError(404, 'Volanie sa nenašlo.');
    }
    if (!alert.helpers.includes(responder.displayName)) {
      throw demoError(403, 'Najprv kliknite na „Idem pomôcť“.');
    }

    alert.status = 'helped';
    alert.helpedTime = nowAsText();
    saveState(state, ['update']);
    return { ok: true };
  }

  function getFlood() {
    requireResponder();
    const state = loadState();
    return { active: state.floodActive, name: DEMO_FLOOD_NAME, area: DEMO_FLOOD_AREA };
  }

  function startFlood() {
    requireResponder();
    const state = loadState();
    state.floodActive = true;

    let peopleInDanger = 0;
    for (const person of state.people) {
      if (!isInFloodArea(person.homeLat, person.homeLon)) {
        continue;
      }
      peopleInDanger++;

      if (findActiveAlert(state, person.deviceId)) {
        continue;
      }
      addAlert(state, person.deviceId, 'preventive', 'flood', person.homeLat, person.homeLon);
    }

    saveState(state, ['flood', 'update']);
    return { ok: true, peopleInDanger };
  }

  function stopFlood() {
    requireResponder();
    const state = loadState();
    state.floodActive = false;
    state.alerts = state.alerts.filter((alert) => !(alert.type === 'preventive' && alert.status === 'active'));
    saveState(state, ['flood', 'update']);
    return { ok: true };
  }

  function register(body) {
    const { errors, data } = validateRegistration(body);
    if (errors.length > 0) {
      throw demoError(400, errors[0]);
    }

    const state = loadState();

    let deviceId = 0;
    do {
      deviceId = 300000 + Math.floor(Math.random() * 600000);
    } while (state.people.some((person) => person.deviceId === deviceId));

    const deviceToken = createRandomToken();

    state.people.push({
      kraj: data.kraj,
      deviceId,
      deviceToken,
      name: data.name,
      age: data.age,
      disability: data.disability,
      needs: data.needs,
      housing: data.housing,
      houseAddress: data.houseAddress,
      floor: data.floor,
      lift: data.lift,
      stairs: data.stairs,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      homeLat: data.lat,
      homeLon: data.lon,
    });

    if (state.floodActive && isInFloodArea(data.lat, data.lon)) {
      addAlert(state, deviceId, 'preventive', 'flood', data.lat, data.lon);
    }

    saveState(state, ['update']);
    return { deviceId, deviceToken, name: data.name };
  }

  function sendSos(body) {
    const state = loadState();
    const person = findDevice(state, body.deviceId, body.deviceToken);
    if (!person) {
      throw demoError(401, 'Neznáme zariadenie. Zaregistrujte sa znova.');
    }

    // Like the prototype: the SOS always uses the registered home position.
    const activeAlert = findActiveAlert(state, person.deviceId);

    if (!activeAlert) {
      addAlert(state, person.deviceId, 'sos', 'wifi', person.homeLat, person.homeLon);
    } else if (activeAlert.type === 'preventive') {
      activeAlert.type = 'sos';
      activeAlert.channel = 'wifi';
      activeAlert.calledTime = nowAsText();
    }

    saveState(state, ['update']);
    return { ok: true, receivedAt: nowAsText() };
  }

  function getSosStatus(body) {
    const state = loadState();
    const person = findDevice(state, body.deviceId, body.deviceToken);
    if (!person) {
      throw demoError(401, 'Neznáme zariadenie. Zaregistrujte sa znova.');
    }

    const alert = findLatestAlert(state, person.deviceId);
    if (!alert) {
      return { state: 'none' };
    }

    const helperCount = alert.helpers.length;

    let statusName = 'sent';
    if (alert.status === 'helped') {
      statusName = 'helped';
    } else if (alert.type === 'preventive') {
      statusName = 'flood';
    } else if (helperCount > 0) {
      statusName = 'helping';
    }

    return {
      state: statusName,
      alertId: alert.id,
      answer: alert.answer,
      helperCount,
      calledTime: alert.calledTime,
    };
  }

  function answerFloodWarning(body) {
    const state = loadState();
    const person = findDevice(state, body.deviceId, body.deviceToken);
    if (!person) {
      throw demoError(401, 'Neznáme zariadenie. Zaregistrujte sa znova.');
    }
    if (!FLOOD_ANSWERS.includes(body.answer)) {
      throw demoError(400, 'Neplatná odpoveď.');
    }

    const alert = findActiveAlert(state, person.deviceId);
    if (!alert || alert.type !== 'preventive') {
      throw demoError(404, 'Upozornenie na povodeň už neplatí.');
    }

    alert.answer = body.answer;
    saveState(state, ['update']);
    return { ok: true };
  }

  // ---------- One entry point, called by sendRequest() in shared.js ----------

  function answerRequest(method, path, body) {
    if (method === 'POST' && path === '/api/login') return login(body);
    if (method === 'POST' && path === '/api/logout') return logout();
    if (method === 'GET' && path === '/api/me') return getMe();
    if (method === 'GET' && path === '/api/people') return getPeople();
    if (method === 'GET' && path === '/api/flood') return getFlood();
    if (method === 'POST' && path === '/api/flood/start') return startFlood();
    if (method === 'POST' && path === '/api/flood/stop') return stopFlood();
    if (method === 'POST' && path === '/api/register') return register(body);
    if (method === 'POST' && path === '/api/sos') return sendSos(body);
    if (method === 'POST' && path === '/api/sos/status') return getSosStatus(body);
    if (method === 'POST' && path === '/api/sos/answer') return answerFloodWarning(body);

    const alertAction = path.match(/^\/api\/alerts\/(\d+)\/(help|helped)$/);
    if (method === 'POST' && alertAction) {
      const alertId = Number(alertAction[1]);
      return alertAction[2] === 'help' ? startHelping(alertId) : markAsRescued(alertId);
    }

    throw demoError(404, 'Not found');
  }

  // ---------- "Reset demo" button in the banner ----------

  const demoResetButton = document.getElementById('demo-reset');
  if (demoResetButton) {
    demoResetButton.addEventListener('click', resetDemo);
  }

  return {
    async handle(method, url, body) {
      // A tiny pause, so buttons and spinners behave like with a real server.
      await waitMs(150);
      const path = url.split('?')[0];
      return copyOf(answerRequest(method, path, body || {}));
    },
  };
})();
