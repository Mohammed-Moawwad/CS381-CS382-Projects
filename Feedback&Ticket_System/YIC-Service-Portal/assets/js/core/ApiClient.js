/* Error carrying the API's error code, HTTP status and per-field messages */
class ApiError extends Error {
  constructor(code, message, status = 400, fields = null) {
    super(message);
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}
YIC.ApiError = ApiError;

/* HTTP client: talks to the PHP API and unwraps the JSON envelope */
class ApiClient {
  constructor(config) {
    this.base = config.apiBase;
    this.csrfToken = null;
  }

  async loadCsrf() {
    const data = await this.get('auth/csrf');
    this.csrfToken = data.token;
  }

  get(path, params) { return this.send('GET', path + YIC.util.toQuery(params)); }
  post(path, body) { return this.send('POST', path, body); }
  put(path, body) { return this.send('PUT', path, body); }
  delete(path) { return this.send('DELETE', path); }

  send(method, path, body) {
    return this.ajax(method, path, body).then((res) => res.data, async (err) => {
      // The session (and its CSRF token) may have expired: fetch a fresh token and retry once
      if (err.code !== 'csrf' || path === 'auth/csrf') throw err;
      await this.loadCsrf();
      return (await this.ajax(method, path, body)).data;
    });
  }

  ajax(method, path, body) {
    return new Promise((resolve, reject) => {
      $.ajax({
        url: `${this.base}/${path}`,
        method,
        data: method === 'GET' || body === undefined ? undefined : JSON.stringify(body),
        contentType: 'application/json',
        dataType: 'json',
        headers: this.csrfToken ? { 'X-CSRF-Token': this.csrfToken } : {}
      }).done(resolve).fail((xhr) => {
        const err = (xhr.responseJSON && xhr.responseJSON.error) || {};
        reject(new YIC.ApiError(err.code || 'network_error', err.message || 'Could not reach the server.', xhr.status, err.fields || null));
      });
    });
  }
}
YIC.ApiClient = ApiClient;
