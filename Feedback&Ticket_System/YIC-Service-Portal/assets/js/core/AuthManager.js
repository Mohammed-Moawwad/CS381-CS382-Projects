/* Keeps the logged-in user and answers role questions */
class AuthManager {
  constructor(api) {
    this.api = api;
    this.user = null;
  }

  async restore() {
    this.user = this.wrap(await this.api.get('auth/me'));
    return this.user;
  }

  async login(email, password) {
    this.user = this.wrap(await this.api.post('auth/login', { email, password }));
    return this.user;
  }

  wrap(data) { return data ? new YIC.User(data) : null; }

  async logout() {
    await this.api.post('auth/logout');
    this.user = null;
  }

  isLoggedIn() { return !!this.user; }
  hasRole(...roles) { return !!this.user && roles.includes(this.user.role); }
  isTechnician() { return !!this.user && this.user.role === 'staff' && !!Number(this.user.is_technician); }

  // Menu entries per role: [route, label, icon, section]
  menu() {
    const u = this.user;
    if (!u) return [];
    const common = [['#/dashboard', 'Dashboard', '\u{1F3E0}']];
    if (u.role === 'student') {
      return common.concat([
        ['#/feedback', 'Feedback', '\u{1F4AC}'], ['#/tickets', 'IT Tickets', '\u{1F6E0}'], ['#/profile', 'Profile', '\u{1F464}']
      ]);
    }
    if (u.role === 'staff') {
      return common.concat([
        ['#/my-work', 'My Work', '\u{1F9F0}'], ['#/tickets', 'IT Tickets', '\u{1F6E0}'], ['#/profile', 'Profile', '\u{1F464}']
      ]);
    }
    return common.concat([
      ['#/analytics', 'Analytics Hub', '\u{1F4CA}'], ['#/admin/feedback', 'Feedback', '\u{1F4AC}'], ['#/admin/tickets', 'Tickets', '\u{1F6E0}'],
      ['#/admin/users', 'Users', '\u{1F465}'], ['#/admin/activity', 'Activity Log', '\u{1F4DC}'], ['#/profile', 'Profile', '\u{1F464}']
    ]);
  }
}
YIC.AuthManager = AuthManager;
