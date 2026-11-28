const device = loadSavedDevice();

const readySection = document.getElementById('sos-ready');
const statusSection = document.getElementById('sos-status');
const confirmModal = document.getElementById('confirm-modal');

const STATUS_CHECK_EVERY_MS = 5000;
let statusTimer = null;

function showReady() {
  stopCheckingStatus();
  statusSection.classList.add('hidden');
  readySection.classList.remove('hidden');
}

function showCard(html) {
  readySection.classList.add('hidden');
  statusSection.classList.remove('hidden');
  statusSection.innerHTML = html;
}

function stepHtml(text, isDone) {
  const doneClass = isDone ? 'done' : '';
  const checkIcon = isDone ? icon('check') : '';
  return `<div class="status-step ${doneClass}"><span class="status-step-dot">${checkIcon}</span>${text}</div>`;
}

function rescuerCountText(count) {
  if (count === 1) {
    return '1 záchranár prevzal vaše volanie.';
  }
  if (count >= 2 && count <= 4) {
    return `${count} záchranári prevzali vaše volanie.`;
  }
  return `${count} záchranárov prevzalo vaše volanie.`;
}

function showSending() {
  showCard(`
    <div class="status-icon waiting"><div class="spinner"></div></div>
    <h2>Odosielam SOS…</h2>
    <p>Zisťujem vašu polohu a posielam ju záchranárom.</p>
  `);
}

function showError(message) {
  showCard(`
    <div class="status-icon error">${icon('alert')}</div>
    <h2>SOS sa nepodarilo odoslať</h2>
    <p>${escapeHtml(message)}</p>
    <p>Skutočný náramok by to automaticky skúsil znova cez SMS alebo satelit.</p>
    <button class="button button-danger button-block" type="button" id="retry-button">Skúsiť znova</button>
  `);
  document.getElementById('retry-button').addEventListener('click', sendSos);
}

function showStatus(status) {
  const calledAt = formatTime(status.calledTime);

  if (status.state === 'helped') {
    showCard(`
      <div class="status-icon success">${icon('shield')}</div>
      <h2>Ste v bezpečí</h2>
      <p>Záchranári vás označili ako zachráneného.</p>
      <div class="status-steps">
        ${stepHtml(`SOS prijaté o ${calledAt}`, true)}
        ${stepHtml('Záchranár prevzal volanie', true)}
        ${stepHtml('Ste v bezpečí', true)}
      </div>
      <button class="button button-secondary button-block" type="button" id="back-button">Späť</button>
    `);
    document.getElementById('back-button').addEventListener('click', showReady);
    return;
  }

  if (status.state === 'helping') {
    showCard(`
      <div class="status-icon success">${icon('users')}</div>
      <h2>Záchranári idú k vám</h2>
      <p>${rescuerCountText(status.helperCount)} Ak je to možné, zostaňte na mieste.</p>
      <div class="status-steps">
        ${stepHtml(`SOS prijaté o ${calledAt}`, true)}
        ${stepHtml('Záchranár prevzal volanie', true)}
        ${stepHtml('Ste v bezpečí', false)}
      </div>
    `);
    return;
  }

  showCard(`
    <div class="status-icon success">${icon('check')}</div>
    <h2>Pomoc je na ceste</h2>
    <p>Vaše SOS sme prijali o ${calledAt}. Ak je to možné, zostaňte na mieste a šetrite batériu.</p>
    <div class="status-steps">
      ${stepHtml(`SOS prijaté o ${calledAt}`, true)}
      ${stepHtml('Záchranár prevzal volanie', false)}
      ${stepHtml('Ste v bezpečí', false)}
    </div>
  `);
}

function getCurrentPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lon: position.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}

async function sendSos() {
  showSending();

  // If there is no location, the server uses the registered home address.
  const position = await getCurrentPosition();

  try {
    const result = await postJson('/api/sos', {
      deviceId: device.deviceId,
      deviceToken: device.deviceToken,
      lat: position ? position.lat : null,
      lon: position ? position.lon : null,
    });
    showStatus({ state: 'sent', calledTime: result.receivedAt, helperCount: 0 });
    startCheckingStatus();
  } catch (error) {
    showError(error.message);
  }
}

async function checkStatus() {
  try {
    const status = await postJson('/api/sos/status', {
      deviceId: device.deviceId,
      deviceToken: device.deviceToken,
    });

    if (status.state === 'helped') {
      stopCheckingStatus();
    }
    return status;
  } catch (error) {
    if (error.status === 401) {
      forgetDevice();
      window.location.replace('/register');
    }
    return null;
  }
}

function startCheckingStatus() {
  stopCheckingStatus();
  statusTimer = setInterval(async () => {
    const status = await checkStatus();
    if (status && status.state !== 'none') {
      showStatus(status);
    }
  }, STATUS_CHECK_EVERY_MS);
}

function stopCheckingStatus() {
  if (statusTimer) {
    clearInterval(statusTimer);
    statusTimer = null;
  }
}

function openConfirm() {
  confirmModal.classList.add('visible');
}

function closeConfirm() {
  confirmModal.classList.remove('visible');
}

async function start() {
  if (!device) {
    window.location.replace('/register');
    return;
  }

  document.getElementById('person-name').textContent = device.name || 'Registrovaný používateľ';
  document.getElementById('device-id').textContent = device.deviceId;

  document.getElementById('sos-button').addEventListener('click', openConfirm);
  document.getElementById('confirm-cancel').addEventListener('click', closeConfirm);
  document.getElementById('confirm-send').addEventListener('click', () => {
    closeConfirm();
    sendSos();
  });

  confirmModal.addEventListener('click', (event) => {
    if (event.target === confirmModal) {
      closeConfirm();
    }
  });

  document.getElementById('forget-device').addEventListener('click', () => {
    const sure = window.confirm('Odhlásiť toto zariadenie? Na posielanie SOS sa budete musieť znova zaregistrovať.');
    if (sure) {
      forgetDevice();
      window.location.href = '/';
    }
  });

  // If an SOS is already running (for example after a page refresh), show its progress.
  const status = await checkStatus();
  if (status && (status.state === 'sent' || status.state === 'helping')) {
    showStatus(status);
    startCheckingStatus();
  }
}

start();
