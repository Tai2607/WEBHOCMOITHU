/* Cầu nối duy nhất từ tiền sảnh tới REST API Node.js.
   Không có khoá bí mật nào ở đây: xác thực đi bằng cookie HttpOnly do máy chủ đặt.
   Mọi thao tác dữ liệu nhạy cảm đều do máy chủ kiểm tra lại quyền. */
(function () {
  function strip(u) { return String(u || '').trim().replace(/\/+$/, ''); }

  /* Địa chỉ API: runtime-config.js (sinh từ VITE_API_BASE_URL khi build) > localhost dev > cùng nguồn gốc /api */
  function resolveBase() {
    const injected = typeof window.IA_API_BASE === 'string' ? strip(window.IA_API_BASE) : '';
    if (injected) return injected;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:') return 'http://localhost:4000/api';
    return location.origin + '/api';
  }

  let csrf = null;
  const inflight = new Map();
  const unauthorizedHandlers = new Set();

  function apiError(code, message, fields) {
    const e = new Error(message || 'Có lỗi xảy ra khi gọi máy chủ.');
    e.code = code || 'unknown';
    if (fields) e.fields = fields;
    return e;
  }

  const NET_ERROR = 'Không liên lạc được với máy chủ học viện. Kiểm tra kết nối hoặc trạng thái máy chủ.';

  function buildUrl(path, query) {
    let url = api.base + path;
    if (query) {
      const qs = Object.keys(query)
        .filter(k => query[k] !== undefined && query[k] !== null && query[k] !== '')
        .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(String(query[k])))
        .join('&');
      if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }
    return url;
  }

  async function raw(method, path, opts) {
    const o = opts || {};
    const key = o.dedupe ? method + ' ' + path + ' ' + (o.body ? JSON.stringify(o.body) : '') : null;
    if (key && inflight.has(key)) return inflight.get(key);

    const run = (async () => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), o.timeout || 20000);
      const headers = { Accept: 'application/json' };
      if (o.body !== undefined) headers['Content-Type'] = 'application/json';
      if (csrf && method !== 'GET') headers['X-CSRF-Token'] = csrf;

      let res;
      try {
        res = await fetch(buildUrl(path, o.query), {
          method,
          credentials: 'include',
          cache: 'no-store',
          headers,
          body: o.body === undefined ? undefined : JSON.stringify(o.body),
          signal: ctl.signal
        });
      } catch (e) {
        throw apiError(e && e.name === 'AbortError' ? 'timeout' : 'network',
          e && e.name === 'AbortError' ? 'Máy chủ phản hồi quá lâu. Hãy thử lại.' : NET_ERROR);
      } finally {
        clearTimeout(timer);
      }

      let payload = null;
      const ctype = res.headers.get('content-type') || '';
      if (ctype.includes('application/json')) {
        try { payload = await res.json(); } catch (e) { payload = null; }
      }

      if (!res.ok) {
        const info = (payload && payload.error) || {};
        const err = apiError(info.code || (res.status === 401 ? 'unauthenticated' : 'http_' + res.status),
          info.message || ('Máy chủ trả lời mã ' + res.status + '.'), info.fields);
        err.status = res.status;
        if (res.status === 401 && !/^\/auth\/(login|me|register)/.test(path)) {
          unauthorizedHandlers.forEach(fn => { try { fn(err); } catch (e) { } });
        }
        throw err;
      }
      if (ctype.includes('text/csv')) return res.text();
      return payload && Object.prototype.hasOwnProperty.call(payload, 'data') ? payload.data : payload;
    })();

    if (key) {
      inflight.set(key, run);
      const clear = () => inflight.delete(key);
      run.then(clear, clear);
    }
    return run;
  }

  const api = {
    get base() { return resolveBase(); },

    get csrfToken() { return csrf; },
    setCsrf(token) { csrf = token || null; },

    onUnauthorized(fn) { unauthorizedHandlers.add(fn); return () => unauthorizedHandlers.delete(fn); },

    get: (p, o) => raw('GET', p, o),
    post: (p, body, o) => raw('POST', p, Object.assign({}, o, { body: body === undefined ? {} : body })),
    put: (p, body, o) => raw('PUT', p, Object.assign({}, o, { body: body === undefined ? {} : body })),
    del: (p, body, o) => raw('DELETE', p, Object.assign({}, o, { body })),

    health() { return raw('GET', '/health', { timeout: 6000 }); }
  };

  IA.api = api;
})();
