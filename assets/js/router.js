const routes = [];

function normalize(path = '/') {
  let clean = path || '/';
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1);
  return clean;
}

function segments(path) {
  return normalize(path).split('/').filter(Boolean);
}

export function route(pattern, view, meta = {}) {
  routes.push({ pattern: normalize(pattern), segments: segments(pattern), view, meta });
}

export function currentLocation() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const path = normalize(pathPart);
  const query = {};
  new URLSearchParams(queryPart || '').forEach((value, key) => {
    query[key] = value;
  });
  return { path, query, fullPath: pathPart + (queryPart ? `?${queryPart}` : '') };
}

export function resolveRoute() {
  const { path, query, fullPath } = currentLocation();
  for (const entry of routes) {
    if (entry.segments.length !== segments(path).length) continue;
    const pathSegments = segments(path);
    const params = {};
    let matched = true;
    for (let i = 0; i < entry.segments.length; i += 1) {
      const expected = entry.segments[i];
      const actual = pathSegments[i];
      if (expected.startsWith(':')) {
        params[expected.slice(1)] = decodeURIComponent(actual);
      } else if (expected !== actual) {
        matched = false;
        break;
      }
    }
    if (matched) return { route: entry, params, query, path, fullPath };
  }
  return { route: null, params: {}, query, path, fullPath };
}

export function navigate(path, { replace = false } = {}) {
  const target = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  if (replace) {
    history.replaceState(null, '', target);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = target;
  }
}

export function startRouter(onRoute) {
  const handler = () => onRoute(resolveRoute());
  window.addEventListener('hashchange', handler);
  if (!location.hash) history.replaceState(null, '', '#/');
  handler();
  return () => window.removeEventListener('hashchange', handler);
}
