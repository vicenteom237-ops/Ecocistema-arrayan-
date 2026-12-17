// Cliente de la API
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

// En la versión de prueba (GitHub Pages) no hay servidor: la API corre dentro del navegador.
export const demo = typeof window !== 'undefined' ? window.ArrayanDemo || null : null;

// Las rutas se escriben como '/api/...'; se piden relativas a la página para funcionar en subcarpetas.
const url = (path) => (path.startsWith('/') ? path.slice(1) : path);

async function demoApi(method, path, body) {
  const { status, data } = await demo.handle(method, path, body);
  if (status >= 400) {
    if (status === 401 && path !== '/api/login' && path !== '/api/me/password') onUnauthorized();
    throw new ApiError(status, (data && data.error) || 'Ocurrió un error.');
  }
  return data;
}

export async function api(method, path, body) {
  if (demo) return demoApi(method, path, body);
  const opts = { method, headers: { 'X-Requested-With': 'arrayan' }, credentials: 'same-origin' };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url(path), opts);
  } catch {
    throw new ApiError(0, 'Sin conexión. Revisa tu internet e inténtalo nuevamente.');
  }
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && path !== '/api/login' && path !== '/api/me/password') onUnauthorized();
    throw new ApiError(res.status, (data && data.error) || 'Ocurrió un error.');
  }
  return data;
}

export const get = (p) => api('GET', p);
export const post = (p, b = {}) => api('POST', p, b);
export const put = (p, b = {}) => api('PUT', p, b);
export const del = (p) => api('DELETE', p);

// Descarga un archivo que entrega la API (p. ej. el respaldo)
export async function download(path) {
  let blob, name = 'descarga';
  if (demo) {
    const d = (await demoApi('GET', path)).__download;
    blob = new Blob([d.body], { type: d.type });
    name = d.name;
  } else {
    let res;
    try { res = await fetch(url(path), { credentials: 'same-origin' }); } catch { throw new ApiError(0, 'Sin conexión. Revisa tu internet e inténtalo nuevamente.'); }
    if (!res.ok) {
      const data = (res.headers.get('content-type') || '').includes('application/json') ? await res.json() : null;
      if (res.status === 401) onUnauthorized();
      throw new ApiError(res.status, (data && data.error) || 'No se pudo descargar.');
    }
    const m = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '');
    if (m) name = m[1];
    blob = await res.blob();
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
