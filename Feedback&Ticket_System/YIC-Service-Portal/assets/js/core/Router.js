/* Hash router: maps #/path to a view class and enforces login and roles */
class Router {
  constructor(app) {
    this.app = app;
    this.routes = [];
    this.current = null;
  }

  register(pattern, ViewClass, options = {}) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    this.routes.push({ re, keys, ViewClass, roles: options.roles || null, title: options.title || '', public: !!options.public });
  }

  start() {
    $(window).on('hashchange', () => this.resolve());
    this.resolve();
  }

  navigate(hash) {
    if (location.hash === hash) this.resolve();
    else location.hash = hash;
  }

  resolve() {
    const path = (location.hash || '').replace(/^#/, '').split('?')[0] || '/dashboard';
    const auth = this.app.auth;
    let match = null;
    let params = {};
    for (const route of this.routes) {
      const m = path.match(route.re);
      if (m) {
        match = route;
        route.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        break;
      }
    }
    if (!match) return this.render(this.notFound('404', 'Page not found'), {}, 'Not found', auth.isLoggedIn());
    if (!match.public && !auth.isLoggedIn()) return this.navigate('#/login');
    if (match.public && auth.isLoggedIn()) return this.navigate('#/dashboard');
    if (match.roles && !match.roles.some((r) => auth.hasRole(r))) {
      return this.render(this.notFound('403', 'You do not have access to this page'), {}, 'Access denied', true);
    }
    this.render(match.ViewClass, params, match.title, !match.public);
  }

  notFound(code, message) {
    return class extends YIC.BaseView {
      template() {
        return `<div class="empty"><h1>${code}</h1><p>${message}.</p><a class="btn" href="#/dashboard">Back to dashboard</a></div>`;
      }
    };
  }

  async render(ViewClass, params, title, authenticated) {
    if (this.current) this.current.destroy();
    this.app.showLayout(authenticated, title);
    const container = authenticated ? $('#view') : $('#auth-view');
    this.current = new ViewClass(this.app, container, params);
    await this.current.mount();
    if (authenticated) $('#view').trigger('focus');
    $(window).scrollTop(0);
  }
}
YIC.Router = Router;
