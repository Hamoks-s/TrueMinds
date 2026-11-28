const loginModal = document.getElementById('login-modal');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginError = document.getElementById('login-error');
const loginButton = document.getElementById('login-button');

function openLogin() {
  loginModal.classList.add('visible');
  usernameInput.focus();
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

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.textContent = '';
  loginButton.disabled = true;

  try {
    await postJson('/api/login', {
      username: usernameInput.value,
      password: passwordInput.value,
    });
    window.location.href = '/map';
  } catch (error) {
    loginError.textContent = error.message;
    passwordInput.value = '';
    loginButton.disabled = false;
  }
});
