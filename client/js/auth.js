(function () {
  const { Store, api } = window.GS;

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email, password }, auth: false });
    Store.accessToken = data.accessToken;
    Store.refreshToken = data.refreshToken;
    Store.user = data.user;
    return data.user;
  }

  async function register(fullName, email, password) {
    const data = await api('/auth/register', { method: 'POST', body: { fullName, email, password }, auth: false });
    Store.accessToken = data.accessToken;
    Store.refreshToken = data.refreshToken;
    Store.user = data.user;
    return data.user;
  }

  async function logout() {
    const refreshToken = Store.refreshToken;
    Store.clear();
    try {
      await api('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false });
    } catch (_) { /* best-effort */ }
  }

  function isLoggedIn() {
    return Boolean(Store.accessToken && Store.user);
  }

  function isAdmin() {
    return Boolean(Store.user && Store.user.role === 'admin');
  }

  window.GS.Auth = { login, register, logout, isLoggedIn, isAdmin };
})();
