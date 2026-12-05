const device = loadSavedDevice();

const readySection = document.getElementById('sos-ready');
const floodSection = document.getElementById('sos-flood');
const statusSection = document.getElementById('sos-status');
const confirmModal = document.getElementById('confirm-modal');

const CHECK_EVERY_MS = 4000;

let lastShownKey = null;
let lastState = null;
let dismissedAlertId = null;
let askFloodQuestionAgain = false;
let pauseUpdates = false;

// ---------- Showing one section at a time ----------

function showOnly(sectionToShow) {
  for (const section of [readySection, floodSection, statusSection]) {
    section.classList.toggle('hidden', section !== sectionToShow);
  }
}

function showReady() {
  showOnly(readySection);
}

function showCard(html) {
  statusSection.innerHTML = html;
  showOnly(statusSection);
}

function currentTime() {
  return new Date().toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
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

// ---------- SOS progress cards ----------

function showSending() {
  showCard(`
    <div class="status-icon waiting"><div class="spinner"></div></div>
    <h2>Odosielam SOS…</h2>
    <p>Posielam vašu polohu záchranárom.</p>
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

function showSosProgress(status) {
  const calledAt = formatTime(status.calledTime);

  if (status.state === 'helped') {
    showCard(`
      <div class="status-icon success">${icon('shield')}</div>
      <h2>Ste v bezpečí</h2>
      <p>Záchranári vás označili ako zachráneného.</p>
      <div class="status-steps">
        ${stepHtml(`Upozornenie prijaté o ${calledAt}`, true)}
        ${stepHtml('Záchranár prevzal volanie', true)}
        ${stepHtml('Ste v bezpečí', true)}
      </div>
      <button class="button button-secondary button-block" type="button" id="back-button">Späť</button>
    `);
    document.getElementById('back-button').addEventListener('click', () => {
      dismissedAlertId = status.alertId;
      lastShownKey = null;
      refresh();
    });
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

// ---------- Flood warning on the band ----------

function bandScreenHtml(status) {
  if (status.answer === 'need_help' && !askFloodQuestionAgain) {
    let text = 'Záchranári vedia, že potrebujete pomoc.';
    if (status.helperCount > 0) {
      text = rescuerCountText(status.helperCount);
    }
    return `
      <span class="band-icon orange">${icon('users')}</span>
      <p class="band-title">Pomoc je informovaná</p>
      <p class="band-text">${text}</p>
      <button class="band-button red" type="button" data-answer="sos">SOS - ohrozenie</button>`;
  }

  if (status.answer === 'safe' && !askFloodQuestionAgain) {
    return `
      <span class="band-icon green">${icon('check')}</span>
      <p class="band-title">Ďakujeme</p>
      <p class="band-text">Záchranári vedia, že ste v bezpečí.</p>
      <button class="band-button outline" type="button" data-answer="ask-again">Predsa potrebujem pomoc</button>`;
  }

  return `
    <span class="band-icon orange">${icon('alert')}</span>
    <p class="band-title">Hrozí povodeň!</p>
    <p class="band-text">Potrebujete pomoc?</p>
    <button class="band-button green" type="button" data-answer="safe">Som v bezpečí</button>
    <button class="band-button orange" type="button" data-answer="need_help">Potrebujem pomoc</button>
    <button class="band-button red" type="button" data-answer="sos">SOS - ohrozenie</button>`;
}

function showFloodWarning(status) {
  floodSection.innerHTML = `
    <div class="band">
      <div class="band-screen">
        <div class="band-top"><span id="band-clock">${currentTime()}</span><span class="band-battery"></span></div>
        ${bandScreenHtml(status)}
      </div>
    </div>
    <div class="flood-caption">
      <h2>Upozornenie na povodeň</h2>
      <p>Vaša adresa je v oblasti, ktorú ohrozuje povodeň. Takto by sa otázka zobrazila na displeji náramku.</p>
    </div>`;
  showOnly(floodSection);
}

floodSection.addEventListener('click', (event) => {
  const button = event.target.closest('[data-answer]');
  if (button) {
    answerFloodWarning(button.dataset.answer, button);
  }
});

async function answerFloodWarning(answer, button) {
  if (answer === 'sos') {
    openConfirm();
    return;
  }

  if (answer === 'ask-again') {
    askFloodQuestionAgain = true;
    lastShownKey = null;
    refresh();
    return;
  }

  button.disabled = true;
  try {
    await postJson('/api/sos/answer', {
      deviceId: device.deviceId,
      deviceToken: device.deviceToken,
      answer,
    });
    askFloodQuestionAgain = false;
    lastShownKey = null;
    refresh();
  } catch (error) {
    showToast(error.message, 'danger');
    button.disabled = false;
  }
}

// ---------- Talking to the server ----------

async function checkStatus() {
  try {
    return await postJson('/api/sos/status', {
      deviceId: device.deviceId,
      deviceToken: device.deviceToken,
    });
  } catch (error) {
    if (error.status === 401) {
      forgetDevice();
      window.location.replace('/register');
    }
    return null;
  }
}

function showStatus(status) {
  if (status.state === 'flood') {
    const floodJustStarted = lastState !== 'flood';
    if (floodJustStarted && navigator.vibrate) {
      navigator.vibrate([300, 150, 300]);
    }
    showFloodWarning(status);
  } else if (status.state === 'sent' || status.state === 'helping') {
    showSosProgress(status);
  } else if (status.state === 'helped' && status.alertId !== dismissedAlertId) {
    showSosProgress(status);
  } else {
    showReady();
  }

  if (status.state !== 'flood') {
    askFloodQuestionAgain = false;
  }
  lastState = status.state;
}

// Asks the server every few seconds and redraws only when something changed,
// so animations don't restart all the time.
async function refresh() {
  if (pauseUpdates) {
    return;
  }

  const status = await checkStatus();
  if (!status) {
    return;
  }

  const key = [status.state, status.alertId, status.answer, status.helperCount, askFloodQuestionAgain, dismissedAlertId].join('|');
  if (key === lastShownKey) {
    return;
  }
  lastShownKey = key;
  showStatus(status);
}

async function sendSos() {
  pauseUpdates = true;
  showSending();

  try {
    // Prototype: the server uses the registered home position.
    await postJson('/api/sos', {
      deviceId: device.deviceId,
      deviceToken: device.deviceToken,
    });
    pauseUpdates = false;
    lastShownKey = null;
    refresh();
  } catch (error) {
    showError(error.message);
  }
}

// ---------- Confirm dialog ----------

function openConfirm() {
  confirmModal.classList.add('visible');
}

function closeConfirm() {
  confirmModal.classList.remove('visible');
}

// ---------- Start ----------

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

  // An old "you are safe" message should not show up again after a page refresh.
  const firstStatus = await checkStatus();
  if (firstStatus && firstStatus.state === 'helped') {
    dismissedAlertId = firstStatus.alertId;
  }

  await refresh();
  setInterval(refresh, CHECK_EVERY_MS);

  setInterval(() => {
    const clock = document.getElementById('band-clock');
    if (clock) {
      clock.textContent = currentTime();
    }
  }, 10000);
}

start();
