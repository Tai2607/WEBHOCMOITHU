/* Cửa ngõ xác thực: giữ phiên phía máy chủ (cookie HttpOnly), phát sự kiện cho toàn ứng dụng.
   Frontend không bao giờ nắm mật khẩu hay token phiên — chỉ hồ sơ công khai và CSRF token trong bộ nhớ. */
(function () {
  const api = IA.api;
  const subs = new Set();
  const state = {
    ready: false,
    session: null,
    profile: null,
    error: null,
    serverDown: false
  };

  function emit(reason) {
    subs.forEach(fn => { try { fn(state, reason); } catch (e) { console.error(e); } });
  }

  function adopt(sess) {
    state.session = sess;
    state.profile = sess ? sess.profile : null;
    api.setCsrf(sess ? sess.csrfToken : null);
  }

  function setProfile(p) {
    if (state.session) state.session.profile = p;
    state.profile = p;
  }

  function normalize(payload) {
    if (!payload || !payload.profile) return null;
    return {
      user: payload.user,
      profile: payload.profile,
      csrfToken: payload.csrfToken,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt).getTime() : null
    };
  }

  async function loadCatalog() {
    try {
      const [courses, list] = await Promise.all([
        api.get('/courses').catch(() => null),
        api.get('/lessons').catch(() => null)
      ]);
      if (Array.isArray(courses)) IA.domain.COURSES.splice(0, IA.domain.COURSES.length, ...courses);
      if (Array.isArray(list)) IA.domain.LESSONS.splice(0, IA.domain.LESSONS.length, ...list);
    } catch (e) { /* giữ danh mục dự phòng đã nạp sẵn */ }
  }

  const auth = {
    state,

    get profile() { return state.profile; },
    get user() { return state.session ? state.session.user : null; },
    get isAuthed() { return !!(state.session && state.profile); },
    get isAdmin() { return !!(state.profile && state.profile.role === 'administrator'); },

    on(fn) { subs.add(fn); return () => subs.delete(fn); },

    async boot() {
      api.onUnauthorized(() => {
        if (!state.session) return;
        adopt(null);
        emit('expired');
      });
      try {
        adopt(normalize(await api.get('/auth/me')));
        state.serverDown = false;
        state.error = null;
        if (state.session) await loadCatalog();
      } catch (e) {
        adopt(null);
        if (e.code === 'network' || e.code === 'timeout') {
          state.serverDown = true;
          state.error = e;
          IA.ui.toast({ type: 'err', title: 'Máy chủ học viện chưa đáp lời', text: e.message, timeout: 9000 });
        } else if (e.code === 'suspended') {
          IA.ui.toast({ type: 'err', title: 'Tài khoản bị phong ấn', text: e.message });
        }
      }
      state.ready = true;
      emit('boot');
      return state;
    },

    async refresh() {
      try { adopt(normalize(await api.get('/auth/me'))); state.serverDown = false; }
      catch (e) { if (e.code !== 'network' && e.code !== 'timeout') adopt(null); }
      emit('refresh');
      return state;
    },

    async signUp({ fullName, username, email, password, confirmPassword, acceptTerms, remember }) {
      const data = await api.post('/auth/register', {
        fullName, username, email, password,
        confirmPassword: confirmPassword === undefined ? password : confirmPassword,
        acceptTerms: acceptTerms === undefined ? true : acceptTerms,
        remember: remember !== false
      });
      adopt(normalize(data));
      state.serverDown = false;
      await loadCatalog();
      emit('signup');
      return { user: data.user, profile: data.profile, needsConfirmation: false };
    },

    async signIn({ identifier, password, remember }) {
      const data = await api.post('/auth/login', { identifier, password, remember: !!remember });
      adopt(normalize(data));
      state.serverDown = false;
      await loadCatalog();
      emit('signin');
      return { user: data.user, profile: data.profile };
    },

    async signOut() {
      try { await api.post('/auth/logout', {}); }
      catch (e) { if (e.status !== 401) throw e; }
      adopt(null);
      emit('signout');
      return true;
    },

    async requestReset(email) { return api.post('/auth/forgot-password', { email }); },
    async verifyResetToken(token) {
      const r = await api.post('/auth/reset-token/verify', { token });
      if (!r || !r.valid) {
        const e = new Error('Liên kết hồi phục không hợp lệ, đã hết hạn hoặc đã được dùng. Hãy xin thư mới.');
        e.code = 'invalid_token'; throw e;
      }
      return true;
    },
    async resetWithToken(token, password) {
      return api.post('/auth/reset-password', { token, password, confirmPassword: password });
    },
    async updatePassword(currentPassword, newPassword) {
      return api.post('/auth/change-password', { currentPassword, newPassword });
    },

    async updateProfile(patch) {
      const p = await api.put('/users/profile', patch);
      setProfile(p);
      emit('profile');
      return p;
    },

    async usernameAvailable(username) {
      return api.get('/auth/username-available', { query: { username: String(username || '').trim().toLowerCase() } });
    },

    async recordStudy(minutes) {
      const r = await api.post('/progress/study', { minutes: Math.max(1, Math.round(minutes)) });
      setProfile(r.profile);
      emit('study');
      return r;
    },

    async completeLesson(lessonId) {
      const already = !!(state.profile && (state.profile.lessons || []).includes(lessonId));
      const r = await api.post('/progress', { lessonId, completionStatus: !already });
      setProfile(r.profile);
      emit('lesson');
      return r;
    },

    async getEvents() { return api.get('/users/events'); },

    async publicStats() {
      try { return await api.get('/public/stats'); }
      catch (e) { return { disciples: 0, studyMinutes: 0, lessons: IA.domain.LESSONS.length }; }
    },

    async checkServer() { return api.health(); },
    reloadCatalog: loadCatalog,

    admin: {
      list: () => api.get('/admin/users'),
      setRole: (id, role) => api.put('/admin/users/' + encodeURIComponent(id) + '/role', { role }),
      setStatus: (ids, status) => api.put('/admin/users/status', { ids: [].concat(ids), status }),
      remove: (ids) => api.post('/admin/users/delete', { ids: [].concat(ids) }),
      restore: (ids) => api.post('/admin/users/restore', { ids: [].concat(ids) }),
      stats: () => api.get('/admin/statistics'),
      courses: {
        list: () => api.get('/courses'),
        get: (id) => api.get('/courses/' + encodeURIComponent(id)),
        create: (data) => api.post('/courses', data),
        update: (id, data) => api.put('/courses/' + encodeURIComponent(id), data),
        remove: (id) => api.del('/courses/' + encodeURIComponent(id))
      },
      lessons: {
        list: () => api.get('/lessons'),
        get: (id) => api.get('/lessons/' + encodeURIComponent(id)),
        create: (data) => api.post('/lessons', data),
        update: (id, data) => api.put('/lessons/' + encodeURIComponent(id), data),
        remove: (id) => api.del('/lessons/' + encodeURIComponent(id))
      }
    }
  };

  IA.auth = auth;
})();
