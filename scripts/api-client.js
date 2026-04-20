(function () {
  const API_BASE = location.pathname.includes('/admin/') ? '../backend/api.php' : 'backend/api.php';
  const listeners = [];

  function backendLaunchMessage() {
    return 'Backend API недоступен. Запустите проект через PHP/Apache с MySQL, иначе авторизация и работа с БД не будут работать.';
  }

  function transportErrorMessage(status, fallbackMessage) {
    if (status === 405 || status === 501) {
      return 'Сайт открыт через статический сервер, который не исполняет PHP-запросы. Для БД используйте PHP/Apache.';
    }
    return fallbackMessage || backendLaunchMessage();
  }

  async function parseResponse(res) {
    const raw = await res.text();
    if (!raw) {
      return { data: null, error: res.ok ? null : { message: 'Пустой ответ сервера' }, invalid: !res.ok, rawSnippet: '' };
    }
    try {
      return { ...JSON.parse(raw), invalid: false, rawSnippet: '' };
    } catch (_error) {
      const snippet = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
      return {
        data: null,
        error: { message: snippet ? `Некорректный ответ сервера: ${snippet}` : 'Некорректный ответ сервера' },
        invalid: true,
        rawSnippet: snippet,
      };
    }
  }

  async function request(action, payload) {
    const safePayload = payload || {};
    const isRead =
      action === 'session'
      || (action === 'cart' && String(safePayload.op || 'get') === 'get')
      || (action === 'table' && String(safePayload.op || 'select') === 'select');
    const params = new URLSearchParams({ action: String(action) });
    if (isRead) {
      params.set('_ts', String(Date.now()));
    }
    if (isRead && Object.keys(safePayload).length) {
      params.set('payload', JSON.stringify(safePayload));
    }

    try {
      const res = await fetch(`${API_BASE}?${params.toString()}`, isRead ? {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      } : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        cache: 'no-store',
        body: JSON.stringify(safePayload),
      });
      const data = await parseResponse(res);

      if (data.invalid || [404, 405, 501].includes(res.status) || (!res.ok && res.status >= 500)) {
        return { data: null, error: { message: transportErrorMessage(res.status, data.error?.message || data.rawSnippet || '') }, status: res.status };
      }

      if (!res.ok && !data.error) {
        data.error = { message: 'Ошибка сервера' };
      }
      return data;
    } catch (_error) {
      return { data: null, error: { message: backendLaunchMessage() }, status: 0 };
    }
  }

  function makeBuilder(tableName) {
    const state = {
      tableName,
      op: 'select',
      filters: [],
      orderBy: null,
      payload: null,
      options: {},
      wantsSingle: false,
    };

    const api = {
      select(_columns = '*', options = {}) {
        state.op = 'select';
        state.options = options || {};
        return api;
      },
      insert(payload) {
        state.op = 'insert';
        state.payload = payload;
        return api;
      },
      update(payload) {
        state.op = 'update';
        state.payload = payload;
        return api;
      },
      delete() {
        state.op = 'delete';
        state.payload = null;
        return api;
      },
      eq(field, value) {
        state.filters.push({ field, value });
        return api;
      },
      order(field, options = {}) {
        state.orderBy = { field, ascending: options?.ascending !== false };
        return api;
      },
      single() {
        state.wantsSingle = true;
        return api;
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
      catch(reject) {
        return execute().catch(reject);
      },
      finally(fn) {
        return execute().finally(fn);
      },
    };

    async function execute() {
      const response = await request('table', {
        table: state.tableName,
        op: state.op,
        filters: state.filters,
        orderBy: state.orderBy,
        payload: state.payload,
        options: state.options,
        single: state.wantsSingle,
      });
      return {
        data: response.data ?? null,
        error: response.error ?? null,
        count: response.count ?? null,
      };
    }

    return api;
  }

  async function notify(eventName) {
    const { data } = await phpClient.auth.getSession();
    listeners.forEach((cb) => {
      try {
        cb(eventName, data?.session || null);
      } catch (error) {
        console.warn(error);
      }
    });
  }

  async function uploadImage(file) {
    const form = new FormData();
    form.append('image', file);

    try {
      const res = await fetch(`${API_BASE}?action=upload_image`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        body: form,
      });
      const data = await parseResponse(res);
      if (data.invalid || [404, 405, 501].includes(res.status) || (!res.ok && res.status >= 500)) {
        return { data: null, error: { message: transportErrorMessage(res.status, data.error?.message || data.rawSnippet || '') } };
      }
      if (!res.ok && !data.error) {
        data.error = { message: 'Ошибка сервера' };
      }
      return { data: data.data ?? null, error: data.error ?? null };
    } catch (_error) {
      return { data: null, error: { message: backendLaunchMessage() } };
    }
  }

  async function cartRequest(op, payload = {}) {
    const response = await request('cart', { op, ...payload });
    return {
      data: response.data ?? null,
      error: response.error ?? null,
      count: response.count ?? null,
    };
  }

  const phpClient = {
    from(tableName) {
      return makeBuilder(tableName);
    },
    rpc: async (fn, params = {}) => {
      const response = await request('rpc', { fn, params });
      return { data: response.data ?? null, error: response.error ?? null };
    },
    auth: {
      getSession: async () => {
        const payload = await request('session');
        return { data: payload.data || { session: null }, error: payload.error || null };
      },
      onAuthStateChange: (callback) => {
        if (typeof callback === 'function') {
          listeners.push(callback);
        }
        return {
          data: {
            subscription: {
              unsubscribe() {
                const index = listeners.indexOf(callback);
                if (index >= 0) {
                  listeners.splice(index, 1);
                }
              },
            },
          },
        };
      },
      signInWithPassword: async ({ email, password }) => {
        const response = await request('sign_in', { email, password });
        if (!response.error) {
          await notify('SIGNED_IN');
        }
        return { data: response.data ?? null, error: response.error ?? null };
      },
      signUp: async ({ email, password, options = {} }) => {
        const response = await request('sign_up', {
          email,
          password,
          display_name: options?.data?.display_name || '',
        });
        if (!response.error) {
          await notify('SIGNED_IN');
        }
        return { data: response.data ?? null, error: response.error ?? null };
      },
      signOut: async () => {
        const response = await request('sign_out', {});
        if (!response.error) {
          await notify('SIGNED_OUT');
        }
        return { error: response.error ?? null };
      },
    },
  };

  window.supabaseClient = phpClient;
  window.phpApi = {
    uploadImage,
    cart: {
      get: () => cartRequest('get'),
      add: (productId, quantity = 1) => cartRequest('add', { product_id: productId, quantity }),
      setQuantity: (productId, quantity) => cartRequest('set', { product_id: productId, quantity }),
      remove: (productId) => cartRequest('remove', { product_id: productId }),
      clear: () => cartRequest('clear'),
    },
  };
})();
