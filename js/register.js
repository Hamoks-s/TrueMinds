const form = document.getElementById('register-form');
const fields = form.elements;
const formError = document.getElementById('form-error');
const submitButton = document.getElementById('submit-button');
const liftRow = document.getElementById('lift-row');
const locationButton = document.getElementById('location-button');
const locationButtonText = document.getElementById('location-button-text');
const locationStatus = document.getElementById('location-status');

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

let homeLocation = null;
let homeMarker = null;

if (loadSavedDevice()) {
  document.getElementById('already-registered').classList.remove('hidden');
}

// ---------- Lift question (only for apartments) ----------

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

// ---------- Location picker map ----------

const pickerMap = L.map('location-picker').setView(SLOVAKIA_CENTER, 7);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19,
}).addTo(pickerMap);

const homeIcon = L.divIcon({
  className: 'pin-wrapper',
  html: '<div class="home-pin"></div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function showLocationStatus(text, kind) {
  const iconName = { success: 'check', error: 'alert', waiting: 'locate' }[kind];
  locationStatus.className = `location-status ${kind}`;
  locationStatus.innerHTML = `${icon(iconName)}<span>${escapeHtml(text)}</span>`;
}

function setHomeLocation(lat, lon) {
  homeLocation = { lat, lon };

  if (homeMarker) {
    homeMarker.setLatLng([lat, lon]);
  } else {
    homeMarker = L.marker([lat, lon], { icon: homeIcon, draggable: true }).addTo(pickerMap);
    homeMarker.on('dragend', () => {
      const position = homeMarker.getLatLng();
      setHomeLocation(position.lat, position.lng);
    });
  }

  showLocationStatus(`Poloha vybraná (${lat.toFixed(5)}, ${lon.toFixed(5)})`, 'success');
}

pickerMap.on('click', (event) => {
  setHomeLocation(event.latlng.lat, event.latlng.lng);
});

// Choosing a kraj moves the map there, so it's easier to find your home.
fields.kraj.addEventListener('change', () => {
  const center = KRAJ_CENTERS[fields.kraj.value];
  if (center && !homeLocation) {
    pickerMap.flyTo(center, 11, { duration: 0.8 });
  }
});

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showLocationStatus('Váš prehliadač nevie zistiť polohu. Vyberte ju na mape.', 'error');
    return;
  }

  showLocationStatus('Zisťujem polohu…', 'waiting');
  locationButton.disabled = true;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      setHomeLocation(lat, lon);
      pickerMap.flyTo([lat, lon], 16, { duration: 0.8 });
      locationButtonText.textContent = 'Zistiť znova';
      locationButton.disabled = false;
    },
    () => {
      showLocationStatus('Polohu sa nepodarilo zistiť. Vyberte ju kliknutím na mapu.', 'error');
      locationButton.disabled = false;
    },
    { enableHighAccuracy: true, timeout: 15000 }
  );
});

// ---------- Sending the form ----------

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.textContent = '';

  if (!homeLocation) {
    formError.textContent = 'Vyberte polohu domova na mape (krok 4).';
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
    window.location.href = '/sos.html';
  } catch (error) {
    formError.textContent = error.message;
    submitButton.disabled = false;
  }
});
