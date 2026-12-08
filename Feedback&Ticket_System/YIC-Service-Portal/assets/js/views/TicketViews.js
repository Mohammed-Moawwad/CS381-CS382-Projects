/* IT ticket pages: my tickets, new ticket, ticket detail with workflow */
class TicketUi {
  static rules() {
    return {
      title: { label: 'Title', required: true, min: 5, max: 120 },
      category_id: { label: 'Category', required: true },
      priority: { label: 'Priority', required: true },
      description: { label: 'Description', required: true, min: 10, max: 2000 }
    };
  }

  static fields(lookups, t = {}) {
    const prio = ['low', 'medium', 'high', 'critical'].map((p) => `<option value="${p}" ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('');
    const cats = lookups.categories.map((c) => `<option value="${c.id}" ${t.category_id === c.id ? 'selected' : ''}>${YIC.util.escapeHtml(c.name)}</option>`).join('');
    return `
      <div class="field"><label for="title">Title</label><input type="text" id="title" name="title" maxlength="120" value="${YIC.util.escapeHtml(t.title || '')}"></div>
      <div class="form-row">
        <div class="field"><label for="category_id">Category</label><select id="category_id" name="category_id">${cats}</select></div>
        <div class="field"><label for="priority">Priority</label><select id="priority" name="priority">${prio}</select></div>
      </div>
      <div class="field"><label for="description">Description</label><textarea id="description" name="description" maxlength="2000">${YIC.util.escapeHtml(t.description || '')}</textarea></div>`;
  }

  static columns(showReporter) {
    const cols = [
      { key: 'id', label: '#', render: (r) => `<a href="#/tickets/${r.id}">#${r.id}</a>` },
      { key: 'title', label: 'Title', render: (r) => `<a href="#/tickets/${r.id}">${YIC.util.escapeHtml(r.title)}</a>` },
      { key: 'category', label: 'Category' },
      { key: 'priority', label: 'Priority', render: (r) => YIC.util.badge(r.priority) },
      { key: 'status', label: 'Status', render: (r) => YIC.util.badge(r.status) + (r.overdue ? ' <span class="badge badge--overdue">overdue</span>' : '') },
      { key: 'created_at', label: 'Opened', render: (r) => YIC.util.timeAgo(r.created_at) }
    ];
    if (showReporter) cols.splice(2, 0, { key: 'reporter', label: 'Reporter' });
    return cols;
  }
}

class TicketListView extends YIC.BaseView {
  static TABS = [['', 'All'], ['open', 'Open'], ['in_progress', 'In progress'], ['resolved', 'Resolved'], ['closed', 'Closed']];

  async load() {
    this.items = YIC.TicketItem.fromList(await this.api.get('tickets', { scope: 'mine' }));
    this.tab = '';
  }

  template() {
    return `
      ${this.header('IT tickets', '<a class="btn" href="#/tickets/new">+ New ticket</a>')}
      <div class="tabs" role="tablist">${TicketListView.TABS.map(([v, l]) =>
        `<button type="button" class="tab ${v === this.tab ? 'is-active' : ''}" role="tab" data-tab="${v}">${l} (${v ? this.items.filter((t) => t.status === v).length : this.items.length})</button>`).join('')}</div>
      <div id="ticket-table"></div>`;
  }

  afterRender() {
    this.table = new YIC.DataTable(this.$container.find('#ticket-table'), {
      columns: TicketUi.columns(false), rows: this.items.filter((t) => !this.tab || t.status === this.tab),
      emptyText: 'No tickets here. Use "New ticket" to report a problem.'
    });
    this.table.render();
  }

  bindEvents() {
    this.on('click', '[data-tab]', (e) => {
      this.tab = String($(e.currentTarget).data('tab'));
      this.$container.find('.tab').removeClass('is-active');
      $(e.currentTarget).addClass('is-active');
      this.table.setRows(this.items.filter((t) => !this.tab || t.status === this.tab));
    });
  }
}

class TicketFormView extends YIC.BaseView {
  async load() { this.lookups = await this.app.loadLookups(); }

  template() {
    return `
      ${this.header('New ticket', '<a class="btn btn--secondary" href="#/tickets">Back</a>')}
      <section class="card"><form class="form" id="ticket-form">${TicketUi.fields(this.lookups, { priority: 'medium' })}
        <div><button class="btn" type="submit">Submit ticket</button></div></form></section>`;
  }

  bindEvents() {
    const $form = this.$container.find('#ticket-form');
    const validator = new YIC.FormValidator($form, TicketUi.rules());
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!validator.validate()) return;
      try {
        const t = await this.api.post('tickets', validator.data());
        YIC.Toast.success(`Ticket #${t.id} created.`);
        this.app.router.navigate(`#/tickets/${t.id}`);
      } catch (err) {
        if (err.fields) validator.showServerErrors(err.fields); else this.handleError(err);
      }
    });
  }
}

class TicketDetailView extends YIC.BaseView {
  async load() {
    this.lookups = await this.app.loadLookups();
    const data = await this.api.get(`tickets/${this.params.id}`);
    this.ticket = new YIC.TicketItem(data);
  }

  template() {
    const t = this.ticket;
    const u = this.user;
    const next = t.nextStatuses(u);
    const labels = { in_progress: 'Start work', resolved: 'Mark resolved', closed: 'Confirm and close', open: 'Reopen' };
    return `
      ${this.header(`Ticket #${t.id}: ${t.title}`, '<button type="button" class="btn btn--secondary" id="back">Back</button>')}
      <div class="detail-grid">
        <div>
          <section class="card mb-4">
            <div class="item-card__top mb-4"><span>${YIC.util.badge(t.status)} ${YIC.util.badge(t.priority)} ${t.overdue ? '<span class="badge badge--overdue">overdue</span>' : ''}</span></div>
            <p>${YIC.util.escapeHtml(t.description)}</p>
            ${t.resolution_note ? `<div class="response-box"><strong>Resolution:</strong> ${YIC.util.escapeHtml(t.resolution_note)}</div>` : ''}
          </section>
          <section class="card mb-4">
            <h2>Comments</h2>
            ${t.comments.map((c) => `<div class="comment"><div class="comment__meta"><strong>${YIC.util.escapeHtml(c.user)}</strong> (${YIC.util.escapeHtml(c.role)}) &middot; ${YIC.util.formatDateTime(c.created_at)}</div>${YIC.util.escapeHtml(c.body)}</div>`).join('') || '<div class="empty">No comments yet.</div>'}
            <form class="form mt-4" id="comment-form"><div class="field"><label for="body">Add a comment</label><textarea id="body" name="body"></textarea></div>
              <div><button class="btn" type="submit">Post comment</button></div></form>
          </section>
          ${t.canRate(u) ? `<section class="card"><h2>How was the support?</h2><form class="form" id="rating-form">
            <div class="field">${FeedbackUi.starInput(0)}</div><div><button class="btn" type="submit">Send rating</button></div></form></section>`
            : t.satisfaction_rating ? `<section class="card"><h2>Satisfaction</h2>${YIC.util.stars(t.satisfaction_rating)}</section>` : ''}
        </div>
        <aside>
          <section class="card mb-4">
            <h2>Details</h2>
            <dl class="kv">
              <dt>Category</dt><dd>${YIC.util.escapeHtml(t.category)}</dd>
              <dt>Reporter</dt><dd>${YIC.util.escapeHtml(t.reporter)}</dd>
              <dt>Technician</dt><dd>${YIC.util.escapeHtml(t.technician || 'Not assigned')}</dd>
              <dt>Opened</dt><dd>${YIC.util.formatDateTime(t.created_at)}</dd>
              <dt>Updated</dt><dd>${YIC.util.formatDateTime(t.updated_at)}</dd>
            </dl>
          </section>
          ${(next.length || t.canEdit(u) || t.canAssign(u) || u.role === 'admin') ? `<section class="card"><h2>Actions</h2><div class="list">
            ${next.map((s) => `<button type="button" class="btn ${s === 'open' ? 'btn--secondary' : ''}" data-status="${s}">${labels[s]}</button>`).join('')}
            ${t.canAssign(u) ? '<button type="button" class="btn btn--secondary" id="assign">Assign / change priority</button>' : ''}
            ${t.canEdit(u) ? '<button type="button" class="btn btn--secondary" id="edit">Edit ticket</button>' : ''}
            ${t.canEdit(u) || u.role === 'admin' ? '<button type="button" class="btn btn--danger" id="delete">Delete ticket</button>' : ''}
          </div></section>` : ''}
        </aside>
      </div>`;
  }

  bindEvents() {
    this.on('click', '#back', () => history.back());
    const commentForm = this.$container.find('#comment-form');
    const cv = new YIC.FormValidator(commentForm, { body: { label: 'Comment', required: true, min: 2, max: 1000 } });
    commentForm.on('submit', async (e) => {
      e.preventDefault();
      if (!cv.validate()) return;
      if (await this.attempt(() => this.api.post(`tickets/${this.ticket.id}/comments`, cv.data()), 'Comment added.')) await this.refresh();
    });
    const $rating = this.$container.find('#rating-form');
    $rating.on('submit', async (e) => {
      e.preventDefault();
      const rating = $rating.find('[name="rating"]:checked').val();
      if (!rating) { YIC.Toast.error('Select a rating first.'); return; }
      if (await this.attempt(() => this.api.post(`tickets/${this.ticket.id}/rating`, { rating }), 'Thanks for your rating.')) await this.refresh();
    });
    this.on('click', '[data-status]', (e) => this.changeStatus($(e.currentTarget).data('status')));
    this.on('click', '#assign', () => this.openAssign());
    this.on('click', '#edit', () => this.openEdit());
    this.on('click', '#delete', async () => {
      if (!await YIC.Modal.confirm('Delete this ticket and its comments?', 'Delete')) return;
      if (await this.attempt(() => this.api.delete(`tickets/${this.ticket.id}`), 'Ticket deleted.')) this.app.router.navigate(this.user.role === 'admin' ? '#/admin/tickets' : '#/tickets');
    });
  }

  async changeStatus(status) {
    if (status === 'resolved') {
      const modal = new YIC.Modal({
        title: 'Resolve ticket',
        body: `<form class="form" id="resolve-form"><div class="field"><label for="resolution_note">Resolution note</label>
          <textarea id="resolution_note" name="resolution_note" placeholder="What was done to fix it?"></textarea></div>
          <div class="text-right"><button class="btn btn--success" type="submit">Mark resolved</button></div></form>`
      }).open();
      const $form = modal.$el.find('#resolve-form');
      const v = new YIC.FormValidator($form, { resolution_note: { label: 'Resolution note', required: true, min: 5, max: 1000 } });
      $form.on('submit', async (e) => {
        e.preventDefault();
        if (!v.validate()) return;
        if (await this.attempt(() => this.api.post(`tickets/${this.ticket.id}/status`, { status, ...v.data() }), 'Ticket resolved.')) { modal.close(); await this.refresh(); }
      });
      return;
    }
    if (await this.attempt(() => this.api.post(`tickets/${this.ticket.id}/status`, { status }), 'Status updated.')) await this.refresh();
  }

  openAssign() {
    const t = this.ticket;
    const modal = new YIC.Modal({
      title: 'Assign ticket',
      body: `<form class="form" id="assign-form">
        <div class="field"><label for="assigned_to">Technician</label><select id="assigned_to" name="assigned_to">${this.options(this.lookups.technicians, 'id', (x) => x.full_name, t.assigned_to, 'Choose technician')}</select></div>
        <div class="field"><label for="priority">Priority</label><select id="priority" name="priority">${['low', 'medium', 'high', 'critical'].map((p) => `<option ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <div class="text-right"><button class="btn" type="submit">Save</button></div></form>`
    }).open();
    const $form = modal.$el.find('#assign-form');
    const v = new YIC.FormValidator($form, { assigned_to: { label: 'Technician', required: true } });
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!v.validate()) return;
      const d = v.data();
      if (await this.attempt(() => this.api.post(`tickets/${t.id}/assign`, { assigned_to: Number(d.assigned_to), priority: d.priority }), 'Ticket assigned.')) { modal.close(); await this.refresh(); }
    });
  }

  openEdit() {
    const t = this.ticket;
    const modal = new YIC.Modal({ title: 'Edit ticket', body: `<form class="form" id="edit-form">${TicketUi.fields(this.lookups, t)}<div class="text-right"><button class="btn" type="submit">Save</button></div></form>` }).open();
    const $form = modal.$el.find('#edit-form');
    const v = new YIC.FormValidator($form, TicketUi.rules());
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!v.validate()) return;
      if (await this.attempt(() => this.api.put(`tickets/${t.id}`, v.data()), 'Ticket updated.')) { modal.close(); await this.refresh(); }
    });
  }
}

YIC.TicketUi = TicketUi;
YIC.TicketListView = TicketListView;
YIC.TicketFormView = TicketFormView;
YIC.TicketDetailView = TicketDetailView;
