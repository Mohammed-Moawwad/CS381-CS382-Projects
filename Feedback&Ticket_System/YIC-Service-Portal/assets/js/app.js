/* Application bootstrap: wires the API, auth, router, layout chrome and routes */
class App {
  constructor() {
    this.api = new YIC.ApiClient(YIC.config);
    this.auth = new YIC.AuthManager(this.api);
    this.router = new YIC.Router(this);
    this.state = {};
    this.lookups = null;
  }

  async loadLookups(force = false) {
    if (!this.lookups || force) this.lookups = await this.api.get('lookups');
    return this.lookups;
  }

  registerRoutes() {
    const r = this.router;
    const any = {};
    const student = { roles: ['student'] };
    const staff = { roles: ['staff'] };
    const admin = { roles: ['admin'] };
    r.register('/login', YIC.LoginView, { public: true, title: 'Login' });
    r.register('/register', YIC.RegisterView, { public: true, title: 'Register' });
    r.register('/dashboard', YIC.DashboardView, { ...any, title: 'Dashboard' });
    r.register('/profile', YIC.ProfileView, { ...any, title: 'Profile' });
    r.register('/feedback', YIC.FeedbackListView, { ...student, title: 'My feedback' });
    r.register('/feedback/new', YIC.FeedbackFormView, { ...student, title: 'New feedback' });
    r.register('/tickets', YIC.TicketListView, { roles: ['student', 'staff'], title: 'IT tickets' });
    r.register('/tickets/new', YIC.TicketFormView, { roles: ['student', 'staff'], title: 'New ticket' });
    r.register('/tickets/:id', YIC.TicketDetailView, { ...any, title: 'Ticket' });
    r.register('/my-work', YIC.MyWorkView, { ...staff, title: 'My work' });
    r.register('/analytics', YIC.AnalyticsView, { ...admin, title: 'Analytics Hub' });
    r.register('/analytics/:module', YIC.AnalyticsView, { ...admin, title: 'Analytics Hub' });
    r.register('/admin/feedback', YIC.AdminFeedbackView, { ...admin, title: 'Review feedback' });
    r.register('/admin/tickets', YIC.AdminTicketsView, { ...admin, title: 'Manage tickets' });
    r.register('/admin/users', YIC.AdminUsersView, { ...admin, title: 'Users' });
    r.register('/admin/activity', YIC.ActivityView, { ...admin, title: 'Activity log' });
  }

  showLayout(authenticated, title) {
    $('#auth-layout').prop('hidden', authenticated);
    $('#app-layout').prop('hidden', !authenticated);
    document.title = `${title ? title + ' | ' : ''}${YIC.config.appName}`;
    if (!authenticated) return;
    this.renderChrome();
    $('#topbar-title').text(title);
    this.closeMenu();
    const hash = location.hash || '#/dashboard';
    $('#nav .nav__link').each((_, a) => {
      const href = $(a).attr('href');
      const active = hash === href || (href !== '#/dashboard' && hash.startsWith(href + '/'));
      $(a).toggleClass('is-active', active);
      if (active) $(a).attr('aria-current', 'page'); else $(a).removeAttr('aria-current');
    });
  }

  renderChrome() {
    const u = this.auth.user;
    if (!u) return;
    $('#nav').html(this.auth.menu().map(([href, label, icon]) =>
      `<li><a class="nav__link" href="${href}"><span class="nav__icon" aria-hidden="true">${icon}</span>${YIC.util.escapeHtml(label)}</a></li>`).join(''));
    $('#user-avatar').text(u.initials);
    $('#user-name').text(u.full_name);
    $('#user-role').text(u.roleLabel);
  }

  openMenu() {
    $('#sidebar').addClass('is-open');
    $('#menu-toggle').attr('aria-expanded', 'true');
    if (!$('.nav-backdrop').length) $('<div class="nav-backdrop"></div>').on('click', () => this.closeMenu()).appendTo('body');
  }

  closeMenu() {
    $('#sidebar').removeClass('is-open');
    $('#menu-toggle').attr('aria-expanded', 'false');
    $('.nav-backdrop').remove();
  }

  bindGlobalEvents() {
    // The skip link must not change the route hash, so it moves focus with JavaScript
    $('#skip-link').on('click', (e) => {
      e.preventDefault();
      $('#view, #auth-view').filter(':visible').first().trigger('focus');
    });
    $('#menu-toggle').on('click', () => ($('#sidebar').hasClass('is-open') ? this.closeMenu() : this.openMenu()));
    $('#logout-btn').on('click', async () => {
      await this.auth.logout();
      await this.api.loadCsrf();
      this.lookups = null;
      this.state = {};
      this.router.navigate('#/login');
    });
    $(document).on('keydown', (e) => { if (e.key === 'Escape') this.closeMenu(); });
  }

  async init() {
    this.registerRoutes();
    this.bindGlobalEvents();
    try {
      await this.api.loadCsrf();
      await this.auth.restore();
      if (this.auth.isLoggedIn()) await this.loadLookups();
    } catch (e) {
      YIC.Toast.error(e.message);
    }
    this.router.start();
  }
}

$(() => {
  YIC.app = new App();
  YIC.app.init();
});
