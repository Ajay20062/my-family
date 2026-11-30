const KEY = 'family-token';
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

export async function api(path, { method = 'GET', body, form, blob } = {}) {
  const headers = {};
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: form || (body && JSON.stringify(body)),
  });
  if (res.status === 401 && !path.startsWith('/auth/')) {
    setToken(null);
    window.location.assign('/');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not reach the server');
  }
  if (res.status === 204) return null;
  return blob ? res.blob() : res.json();
}
