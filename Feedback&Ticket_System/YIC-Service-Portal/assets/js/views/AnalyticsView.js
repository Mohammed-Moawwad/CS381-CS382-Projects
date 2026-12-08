/* Analytics Hub: overview and per-module dashboards with shared date filters */
class AnalyticsView extends YIC.BaseView {
  static MODULES = [['overview', 'Overview'], ['feedback', 'Feedback'], ['tickets', 'IT Tickets'], ['compare', 'Compare departments']];

  get module() { return this.params.module || 'overview'; }

  async load() {
    this.app.state.analyticsFilters = this.app.state.analyticsFilters || { from: '', to: '' };
    this.filters = this.app.state.analyticsFilters;
    if (!AnalyticsView.MODULES.some(([m]) => m === this.module)) throw new YIC.ApiError('not_found', 'Unknown analytics module.', 404);
    this.data = await this.api.get(`analytics/${this.module}`, this.filters);
  }

  template() {
    return `
      ${this.header('Analytics Hub')}
      <nav class="tabs" aria-label="Analytics modules">${AnalyticsView.MODULES.map(([m, l]) =>
        `<a class="tab ${m === this.module ? 'is-active' : ''}" href="#/analytics/${m}">${l}</a>`).join('')}</nav>
      <form class="filter-bar mb-4" id="range-form">
        <div class="field"><label for="from">From</label><input type="date" id="from" name="from" value="${this.filters.from}"></div>
        <div class="field"><label for="to">To</label><input type="date" id="to" name="to" value="${this.filters.to}"></div>
        <button class="btn" type="submit">Apply</button>
        <button class="btn btn--secondary" type="button" id="reset">Reset</button>
      </form>
      <div id="kpis" class="grid grid--kpi mb-4"></div>
      <div id="panels" class="grid grid--2"></div>`;
  }

  bindEvents() {
    this.on('submit', '#range-form', async (e) => {
      e.preventDefault();
      const f = this.$container.find('#range-form');
      const from = f.find('[name="from"]').val();
      const to = f.find('[name="to"]').val();
      if (from && to && from > to) { YIC.Toast.error('The start date must be before the end date.'); return; }
      Object.assign(this.filters, { from, to });
      await this.refresh();
    });
    this.on('click', '#reset', async () => { Object.assign(this.filters, { from: '', to: '' }); await this.refresh(); });
  }

  kpi(icon, color, value, label) {
    return `<div class="card kpi"><div class="kpi__icon kpi__icon--${color}" aria-hidden="true">${icon}</div><div><div class="kpi__value">${value}</div><div class="kpi__label">${label}</div></div></div>`;
  }

  afterRender() {
    const $kpis = this.$container.find('#kpis');
    const $panels = this.$container.find('#panels');
    const d = this.data;
    const F = YIC.ChartFactory;
    const add = (cfg) => this.addChart(F.panel($panels, cfg));
    const cols = (...pairs) => pairs.map(([key, label]) => ({ key, label }));
    const labels = (rows) => rows.map((r) => r.label);

    if (this.module === 'overview') {
      const k = d.kpis;
      $kpis.html([this.kpi('\u2B50', 'amber', k.avg_rating, 'Average rating'), this.kpi('\u{1F6E0}', 'cyan', k.open_tickets, 'Open tickets'),
        this.kpi('\u{1F44D}', 'purple', k.avg_satisfaction || '-', 'Support satisfaction'), this.kpi('\u{1F465}', 'green', k.active_students, 'Active students')].join(''));
      add({ title: 'Feedback trend', csvName: 'feedback-trend', columns: cols(['label', 'Month'], ['avg', 'Average rating'], ['count', 'Reviews']), rows: d.feedback_trend,
        build: (c) => F.combo(c, labels(d.feedback_trend), [{ label: 'Reviews', data: d.feedback_trend.map((r) => r.count) }], { label: 'Average rating', data: d.feedback_trend.map((r) => r.avg) }) });
      add({ title: 'Sentiment split', csvName: 'sentiment', columns: cols(['label', 'Sentiment'], ['count', 'Reviews']), rows: d.sentiment,
        build: (c) => F.doughnut(c, labels(d.sentiment), d.sentiment.map((r) => r.count), ['#2fc58a', '#9aa3c4', '#e5484d']) });
      add({ title: 'Tickets by category', csvName: 'tickets-by-category', columns: cols(['label', 'Category'], ['count', 'Tickets']), rows: d.tickets_by_category,
        build: (c) => F.bar(c, labels(d.tickets_by_category), d.tickets_by_category.map((r) => r.count), 'Tickets', F.color(1)) });
      add({ title: 'Average rating by service', csvName: 'rating-by-service', columns: cols(['label', 'Service'], ['avg', 'Average'], ['count', 'Reviews']), rows: d.service_ratings,
        build: (c) => F.horizontalBar(c, labels(d.service_ratings), d.service_ratings.map((r) => r.avg), 'Average rating') });
    }

    if (this.module === 'feedback') {
      $kpis.html([this.kpi('\u{1F4E8}', 'purple', `${d.response_rate}%`, 'Response rate'), this.kpi('\u23F1', 'cyan', `${d.avg_response_hours} h`, 'Average response time'),
        this.kpi('\u2B50', 'amber', d.top[0] ? d.top[0].avg : '-', 'Best rated average'), this.kpi('\u26A0', 'amber', d.bottom[0] ? d.bottom[0].avg : '-', 'Lowest rated average')].join(''));
      add({ title: 'Rating distribution', csvName: 'rating-distribution', columns: cols(['label', 'Rating'], ['count', 'Reviews']), rows: d.distribution,
        build: (c) => F.bar(c, labels(d.distribution), d.distribution.map((r) => r.count), 'Reviews') });
      add({ title: 'Monthly trend', csvName: 'monthly-trend', columns: cols(['label', 'Month'], ['avg', 'Average rating'], ['count', 'Reviews']), rows: d.trend,
        build: (c) => F.combo(c, labels(d.trend), [{ label: 'Reviews', data: d.trend.map((r) => r.count) }], { label: 'Average rating', data: d.trend.map((r) => r.avg) }) });
      add({ title: 'Sentiment', csvName: 'sentiment', columns: cols(['label', 'Sentiment'], ['count', 'Reviews']), rows: d.sentiment,
        build: (c) => F.doughnut(c, labels(d.sentiment), d.sentiment.map((r) => r.count), ['#2fc58a', '#9aa3c4', '#e5484d']) });
      add({ title: 'Top rated', csvName: 'top-rated', columns: cols(['label', 'Target'], ['avg', 'Average'], ['count', 'Reviews']), rows: d.top,
        build: (c) => F.horizontalBar(c, labels(d.top), d.top.map((r) => r.avg), 'Average rating') });
      add({ title: 'Lowest rated', csvName: 'lowest-rated', columns: cols(['label', 'Target'], ['avg', 'Average'], ['count', 'Reviews']), rows: d.bottom,
        build: (c) => F.horizontalBar(c, labels(d.bottom), d.bottom.map((r) => r.avg), 'Average rating') });
    }

    if (this.module === 'tickets') {
      $kpis.html([this.kpi('\u2B50', 'amber', d.avg_satisfaction || '-', 'Average satisfaction'), this.kpi('\u23F0', 'amber', d.overdue, 'Overdue tickets'),
        this.kpi('\u{1F6E0}', 'cyan', d.by_status.reduce((s, r) => s + r.count, 0), 'Tickets in range')].join(''));
      add({ title: 'Tickets by category', csvName: 'tickets-by-category', columns: cols(['label', 'Category'], ['count', 'Tickets']), rows: d.by_category,
        build: (c) => F.bar(c, labels(d.by_category), d.by_category.map((r) => r.count), 'Tickets', F.color(1)) });
      add({ title: 'Status funnel', csvName: 'ticket-status', columns: cols(['label', 'Status'], ['count', 'Tickets']), rows: d.by_status,
        build: (c) => F.doughnut(c, labels(d.by_status), d.by_status.map((r) => r.count)) });
      add({ title: 'Average resolution time (hours)', csvName: 'resolution-time', columns: cols(['label', 'Category'], ['hours', 'Hours']), rows: d.resolution_by_category,
        build: (c) => F.horizontalBar(c, labels(d.resolution_by_category), d.resolution_by_category.map((r) => r.hours), 'Hours') });
      add({ title: 'Technician workload', csvName: 'technician-workload', columns: cols(['label', 'Technician'], ['open', 'Active'], ['resolved', 'Resolved']), rows: d.technician_workload,
        build: (c) => F.stackedBar(c, labels(d.technician_workload), [{ label: 'Active', data: d.technician_workload.map((r) => r.open) }, { label: 'Resolved', data: d.technician_workload.map((r) => r.resolved) }]) });
      const heatRows = d.heatmap.days.map((day, i) => { const row = { day }; d.heatmap.bands.forEach((b, j) => { row[`h${b}`] = d.heatmap.values[i][j]; }); return row; });
      add({ title: 'When tickets are opened (day x hour band)', csvName: 'ticket-heatmap', columns: [{ key: 'day', label: 'Day' }].concat(d.heatmap.bands.map((b) => ({ key: `h${b}`, label: `${b}h` }))), rows: heatRows,
        html: F.heatmapHtml(d.heatmap.days, d.heatmap.bands, d.heatmap.values) });
    }

    if (this.module === 'compare') {
      add({ title: 'Departments: feedback, tickets and rating', csvName: 'department-comparison',
        columns: cols(['department', 'Department'], ['avg_rating', 'Avg rating'], ['feedback', 'Feedback'], ['tickets', 'Tickets']), rows: d,
        build: (c) => F.combo(c, labels(d), [{ label: 'Feedback', data: d.map((r) => r.feedback) }, { label: 'Tickets', data: d.map((r) => r.tickets) }], { label: 'Avg rating (right axis)', data: d.map((r) => r.avg_rating) }) });
      add({ title: 'Average feedback rating by department', csvName: 'rating-by-department', columns: cols(['department', 'Department'], ['avg_rating', 'Average rating']), rows: d,
        build: (c) => F.bar(c, labels(d), d.map((r) => r.avg_rating), 'Average rating', F.color(2)) });
    }
  }
}
YIC.AnalyticsView = AnalyticsView;
