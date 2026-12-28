import api from './api.js';

// Ends the login on every device, then clears this browser. This browser is
// always logged out, even when the server cannot be reached.
export async function logoutEverywhere() {
  try {
    await api.post('auth/logout', null, { timeout: 8000 });
  } catch (error) {
    // 401 means this login was already ended.
    if (error.response?.status !== 401) {
      window.alert('You are logged out here, but the server could not be reached to log out your other devices. Log in and log out again to retry.');
    }
  }
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}
