const form = document.getElementById('register-form');
const fields = form.elements;
const formError = document.getElementById('form-error');
const submitButton = document.getElementById('submit-button');
const liftRow = document.getElementById('lift-row');
const locationButton = document.getElementById('location-button');
const locationButtonText = document.getElementById('location-button-text');
const locationStatus = document.getElementById('location-status');

let homeLocation = null;

if (loadSavedDevice()) {
  document.getElementById('already-registered').classList.remove('hidden');
}

// The lift question only makes sense for apartments.
function updateLiftVisibility() {
  const livesInApartment = fields.housing.value === 'byt';
  liftRow.classList.toggle('hidden', !livesInApartment);
  if (!livesInApartment) {
    fields.lift.checked = false;
  }
}

form.querySelectorAll('input[name="housing"]').forEach((radio) => {
  radio.addEventListener('change', updateLiftVisibility);
});
updateLiftVisibility();

function showLocationStatus(text, kind) {
  const iconName = { success: 'check', error: 'alert', waiting: 'locate' }[kind];
  locationStatus.className = `location-status ${kind}`;
  locationStatus.innerHTML = `${icon(iconName)}<span>${escapeHtml(text)}</span>`;
}

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showLocationStatus('Váš prehliadač nevie zistiť polohu.', 'error');
    return;
  }

  showLocationStatus('Zisťujem polohu…', 'waiting');
  locationButton.disabled = true;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      homeLocation = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
      };
      showLocationStatus(`Poloha uložená (${homeLocation.lat.toFixed(5)}, ${homeLocation.lon.toFixed(5)})`, 'success');
      locationButtonText.textContent = 'Zistiť znova';
      locationButton.disabled = false;
    },
    () => {
      showLocationStatus('Polohu sa nepodarilo zistiť. Povoľte prístup k polohe v prehliadači.', 'error');
      locationButton.disabled = false;
    },
    { enableHighAccuracy: true, timeout: 15000 }
  );
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.textContent = '';

  if (!homeLocation) {
    formError.textContent = 'Najprv zdieľajte svoju polohu (krok 4).';
    return;
  }

  const registration = {
    name: fields.fullName.value,
    age: fields.age.value,
    disability: fields.disability.value,
    needs: fields.needs.value,
    housing: fields.housing.value,
    houseAddress: fields.houseAddress.value,
    floor: fields.floor.value,
    lift: fields.lift.checked,
    stairs: fields.stairs.checked,
    kraj: fields.kraj.value,
    contactName: fields.contactName.value,
    contactPhone: fields.contactPhone.value,
    lat: homeLocation.lat,
    lon: homeLocation.lon,
  };

  submitButton.disabled = true;

  try {
    const result = await postJson('/api/register', registration);
    saveDevice({
      deviceId: result.deviceId,
      deviceToken: result.deviceToken,
      name: result.name,
    });
    window.location.href = '/sos';
  } catch (error) {
    formError.textContent = error.message;
    submitButton.disabled = false;
  }
});
