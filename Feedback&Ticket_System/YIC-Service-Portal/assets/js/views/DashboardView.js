/* Role-based dashboard */
class DashboardView extends YIC.BaseView {
  async load() {
    const role = this.user.role;
    if (role === 'student') {
      const [feedback, tickets] = await Promise.all([this.api.get('feedback'), this.api.get('tickets', { scope: 'mine' })]);
      this.data = { feedback, tickets: YIC.TicketItem.fromList(tickets) };
    } else if (role === 'staff') {
      const [work, mine] = await Promise.all([this.api.get('tickets', { scope: 'work' }), this.api.get('tickets', { scope: 'mine' })]);
      this.data = { work: YIC.TicketItem.fromList(work), mine: YIC.TicketItem.fromList(mine) };
    } else {
      const [overview, activity] = await Promise.all([this.api.get('analytics/overview'), this.api.get('activity')]);
      this.data = { overview, activity: activity.slice(0, 8) };
    }
  }

  kpi(icon, color, value, label) {
    return `<div class="card kpi"><div class="kpi__icon kpi__icon--${color}" aria-hidden="true">${icon}</div>
      <div><div class="kpi__value">${value}</div><div class="kpi__label">${label}</div></div></div>`;
  }

  template() {
    const u = this.user;
    const body = u.role === 'student' ? this.studentBody() : u.role === 'admin' ? this.adminBody() : this.technicianBody();
    return `${this.header(`Hello, ${u.full_name.split(' ')[0]}`)}<p class="muted">Signed in as ${YIC.util.escapeHtml(u.roleLabel)}.</p>${body}`;
  }

  ticketList(tickets, empty) {
    if (!tickets.length) return `<div class="empty">${empty}</div>`;
    return `<div class="list">${tickets.slice(0, 5).map((t) => `
      <a class="card card--hover item-card" href="#/tickets/${t.id}">
        <div class="item-card__top"><span class="item-card__title">${YIC.util.escapeHtml(t.title)}</span>${YIC.util.badge(t.status)}</div>
        <div class="item-card__meta">${YIC.util.escapeHtml(t.category)} &middot; ${YIC.util.badge(t.priority)} &middot; ${YIC.util.timeAgo(t.created_at)}</div>
      </a>`).join('')}</div>`;
  }

  studentBody() {
    const { feedback, tickets } = this.data;
    const open = tickets.filter((t) => t.isActive).length;
    return `
      <div class="grid grid--kpi mb-4">
        ${this.kpi('\u{1F6E0}', 'cyan', open, 'Open tickets')}
        ${this.kpi('\u2705', 'green', tickets.filter((t) => t.isResolved).length, 'Resolved tickets')}
        ${this.kpi('\u{1F4AC}', 'purple', feedback.length, 'Feedback submitted')}
        ${this.kpi('\u{1F4E8}', 'blue', feedback.filter((f) => f.response).length, 'Responses received')}
      </div>
      <div class="grid grid--2">
        <section class="card">
          <div class="card__header"><h2>My recent tickets</h2><a class="btn btn--secondary btn--sm" href="#/tickets/new">New ticket</a></div>
          ${this.ticketList(tickets, 'You have no tickets yet.')}
        </section>
        <section class="card">
          <div class="card__header"><h2>Quick actions</h2></div>
          <div class="list">
            <a class="btn" href="#/tickets/new">Report an IT problem</a>
            <a class="btn btn--secondary" href="#/feedback/new">Give feedback on a service</a>
            <a class="btn btn--secondary" href="#/tickets">Track my tickets</a>
            <a class="btn btn--secondary" href="#/feedback">See responses to my feedback</a>
          </div>
        </section>
      </div>`;
  }

  technicianBody() {
    const { work, mine } = this.data;
    const open = work.filter((t) => t.isActive);
    return `
      <div class="grid grid--kpi mb-4">
        ${this.kpi('\u{1F9F0}', 'purple', open.length, 'Assigned and active')}
        ${this.kpi('\u23F0', 'amber', open.filter((t) => t.overdue).length, 'Overdue')}
        ${this.kpi('\u2705', 'green', work.filter((t) => t.isResolved).length, 'Resolved by me')}
        ${this.kpi('\u{1F6E0}', 'cyan', mine.length, 'Tickets I reported')}
      </div>
      <section class="card">
        <div class="card__header"><h2>My queue</h2><a class="btn btn--secondary btn--sm" href="#/my-work">Open queue</a></div>
        ${this.ticketList(open, 'No active tickets assigned to you.')}
      </section>`;
  }

  adminBody() {
    const k = this.data.overview.kpis;
    return `
      <div class="grid grid--kpi mb-4">
        ${this.kpi('\u2B50', 'amber', k.avg_rating, `Average rating (${k.total_feedback} reviews)`)}
        ${this.kpi('\u{1F6E0}', 'cyan', k.open_tickets, `Open tickets of ${k.total_tickets}`)}
        ${this.kpi('\u{1F44D}', 'purple', k.avg_satisfaction || '-', 'Support satisfaction (of 5)')}
        ${this.kpi('\u{1F465}', 'green', k.active_students, 'Active students')}
      </div>
      <div class="grid grid--2 mb-4" id="dash-charts"></div>
      <section class="card">
        <div class="card__header"><h2>Recent activity</h2><a class="btn btn--secondary btn--sm" href="#/admin/activity">Full log</a></div>
        <div class="table-wrap"><table class="table table--stack"><thead><tr><th>When</th><th>User</th><th>Action</th></tr></thead><tbody>
          ${this.data.activity.map((a) => `<tr><td data-label="When">${YIC.util.formatDateTime(a.created_at)}</td>
            <td data-label="User">${YIC.util.escapeHtml(a.user)}</td><td data-label="Action">${YIC.util.escapeHtml(a.action)} ${YIC.util.escapeHtml(a.entity)} #${a.entity_id}</td></tr>`).join('')}
        </tbody></table></div>
      </section>`;
  }

  async afterRender() {
    if (this.user.role !== 'admin') return;
    const o = this.data.overview;
    const $box = this.$container.find('#dash-charts');
    this.addChart(YIC.ChartFactory.panel($box, {
      title: 'Feedback rating trend', csvName: 'feedback-trend', columns: [{ key: 'label', label: 'Month' }, { key: 'avg', label: 'Average rating' }, { key: 'count', label: 'Reviews' }],
      rows: o.feedback_trend,
      build: (ctx) => YIC.ChartFactory.line(ctx, o.feedback_trend.map((r) => r.label), [{ label: 'Average rating', data: o.feedback_trend.map((r) => r.avg) }])
    }));
    this.addChart(YIC.ChartFactory.panel($box, {
      title: 'Tickets by category', csvName: 'tickets-by-category', columns: [{ key: 'label', label: 'Category' }, { key: 'count', label: 'Tickets' }],
      rows: o.tickets_by_category,
      build: (ctx) => YIC.ChartFactory.bar(ctx, o.tickets_by_category.map((r) => r.label), o.tickets_by_category.map((r) => r.count), 'Tickets', YIC.ChartFactory.color(1))
    }));
  }
}
YIC.DashboardView = DashboardView;
