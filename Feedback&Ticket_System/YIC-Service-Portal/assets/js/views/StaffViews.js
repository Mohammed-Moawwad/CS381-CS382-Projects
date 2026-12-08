/* Staff page: the IT technician work queue */
class MyWorkView extends YIC.BaseView {
  async load() {
    this.items = YIC.TicketItem.fromList(await this.api.get('tickets', { scope: 'work' }));
    this.filter = 'active';
  }

  template() {
    const active = this.items.filter((t) => t.isActive);
    return `
      ${this.header('My work queue')}
      <div class="grid grid--kpi mb-4">
        <div class="card kpi"><div class="kpi__icon" aria-hidden="true">\u{1F9F0}</div><div><div class="kpi__value">${active.length}</div><div class="kpi__label">Active tickets</div></div></div>
        <div class="card kpi"><div class="kpi__icon kpi__icon--amber" aria-hidden="true">\u23F0</div><div><div class="kpi__value">${active.filter((t) => t.overdue).length}</div><div class="kpi__label">Overdue</div></div></div>
        <div class="card kpi"><div class="kpi__icon kpi__icon--green" aria-hidden="true">\u2705</div><div><div class="kpi__value">${this.items.filter((t) => t.isResolved).length}</div><div class="kpi__label">Resolved</div></div></div>
      </div>
      <div class="tabs" role="tablist">
        <button type="button" class="tab is-active" data-filter="active">Active</button>
        <button type="button" class="tab" data-filter="done">Resolved / closed</button>
        <button type="button" class="tab" data-filter="all">All</button>
      </div>
      <div id="work-table"></div>`;
  }

  subset() {
    if (this.filter === 'active') return this.items.filter((t) => t.isActive);
    if (this.filter === 'done') return this.items.filter((t) => t.isResolved);
    return this.items;
  }

  afterRender() {
    this.table = new YIC.DataTable(this.$container.find('#work-table'), { columns: YIC.TicketUi.columns(true), rows: this.subset(), emptyText: 'No tickets in this view.' });
    this.table.render();
  }

  bindEvents() {
    this.on('click', '[data-filter]', (e) => {
      this.filter = $(e.currentTarget).data('filter');
      this.$container.find('.tab').removeClass('is-active');
      $(e.currentTarget).addClass('is-active');
      this.table.setRows(this.subset());
    });
  }
}

YIC.MyWorkView = MyWorkView;
