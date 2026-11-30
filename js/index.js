const loginModal = document.getElementById('login-modal');
const loginForm = document.getElementById('login-form');
const krajSelect = document.getElementById('kraj');
const loginError = document.getElementById('login-error');
const loginButton = document.getElementById('login-button');

function openLogin() {
  loginModal.classList.add('visible');
  krajSelect.focus();
}

function closeLogin() {
  loginModal.classList.remove('visible');
  loginError.textContent = '';
}

document.getElementById('open-login').addEventListener('click', openLogin);
document.getElementById('close-login').addEventListener('click', closeLogin);

loginModal.addEventListener('click', (event) => {
  const clickedOutsideTheBox = event.target === loginModal;
  if (clickedOutsideTheBox) {
    closeLogin();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeLogin();
  }
});

// Demo login: no password, the visitor only picks a kraj.
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.textContent = '';
  loginButton.disabled = true;

  try {
    await postJson('/api/login', { kraj: krajSelect.value });
    window.location.href = '/map.html';
  } catch (error) {
    loginError.textContent = error.message;
    loginButton.disabled = false;
  }
});
