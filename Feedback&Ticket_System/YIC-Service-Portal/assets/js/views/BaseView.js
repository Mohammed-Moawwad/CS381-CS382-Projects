/* Abstract parent of every page. Subclasses provide template() and optionally load(), bindEvents(), afterRender(). */
class BaseView {
  constructor(app, $container, params = {}) {
    this.app = app;
    this.$container = $container;
    this.params = params;
    this.charts = [];
  }

  get api() { return this.app.api; }
  get user() { return this.app.auth.user; }

  async mount() {
    this.$container.html('<div class="loading"><div class="spinner"></div>Loading...</div>');
    try {
      await this.load();
    } catch (e) {
      this.handleError(e);
      this.$container.html('<div class="empty">Something went wrong. Please try again.</div>');
      return;
    }
    this.$container.html(this.template());
    this.bindEvents();
    await this.afterRender();
  }

  async load() {}
  template() { throw new Error('template() must be implemented by the view.'); }
  bindEvents() {}
  async afterRender() {}

  // Re-run load() and redraw, keeping the same view instance
  async refresh() {
    this.destroyCharts();
    this.$container.off();
    await this.mount();
  }

  destroyCharts() {
    this.charts.forEach((c) => c.destroy());
    this.charts = [];
  }

  destroy() {
    this.destroyCharts();
    this.$container.off();
  }

  on(event, selector, handler) {
    this.$container.on(event, selector, handler);
  }

  header(title, actions = '') {
    return `<div class="page-header"><h1>${YIC.util.escapeHtml(title)}</h1><div class="page-header__actions">${actions}</div></div>`;
  }

  handleError(e) {
    if (e.code === 'unauthenticated') {
      this.app.auth.user = null;
      this.app.router.navigate('#/login');
      return;
    }
    YIC.Toast.error(e.message || 'Unexpected error.');
  }

  // Run an API action and report failures; resolves to the result or undefined
  async attempt(action, successMessage) {
    try {
      const result = await action();
      if (successMessage) YIC.Toast.success(successMessage);
      return result == null ? true : result;
    } catch (e) {
      this.handleError(e);
      return undefined;
    }
  }

  addChart(handle) {
    this.charts.push(handle);
    return handle;
  }

  options(list, valueKey, labelFn, selected, placeholder) {
    const first = placeholder !== undefined ? `<option value="">${YIC.util.escapeHtml(placeholder)}</option>` : '';
    return first + list.map((x) =>
      `<option value="${YIC.util.escapeHtml(x[valueKey])}" ${String(x[valueKey]) === String(selected) ? 'selected' : ''}>${YIC.util.escapeHtml(labelFn(x))}</option>`).join('');
  }
}
YIC.BaseView = BaseView;
