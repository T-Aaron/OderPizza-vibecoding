const LAST_ORDER_KEY = 'pizza:last-order';

export function rememberOrderToken(token) {
  try {
    localStorage.setItem(LAST_ORDER_KEY, token);
  } catch {
    // The private URL still works when browser storage is disabled.
  }
}

export function getLastOrderToken() {
  try {
    return localStorage.getItem(LAST_ORDER_KEY);
  } catch {
    return null;
  }
}
