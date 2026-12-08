/* Admin pages: ticket management, users, activity log */
class AdminTicketsView extends YIC.BaseView {
  async load() {
    this.lookups = await this.app.loadLookups();
    this.items = YIC.TicketItem.fromList(await this.api.get('tickets'));
  }

  template() {
    const l = this.lookups;
    return `
      ${this.header('Manage tickets', `<span class="badge badge--overdue">${this.items.filter((t) => t.overdue).length} overdue</span>`)}
      <form class="filter-bar mb-4" id="filters" role="search">
        <div class="field"><label for="q">Search</label><input type="search" id="q" name="q" placeholder="Title, description, reporter"></div>
        <div class="field"><label for="status">Status</label><select id="status" name="status"><option value="">All</option>
          ${['open', 'in_progress', 'resolved', 'closed'].map((s) => `<option value="${s}">${s.replace('_', ' ')}</option>`).join('')}</select></div>
        <div class="field"><label for="priority">Priority</label><select id="priority" name="priority"><option value="">All</option>
          ${['low', 'medium', 'high', 'critical'].map((s) => `<option value="${s}">${s}</option>`).join('')}</select></div>
        <div class="field"><label for="category_id">Category</label><select id="category_id" name="category_id">${this.options(l.categories, 'id', (c) => c.name, '', 'All')}</select></div>
        <div class="field"><label for="assigned_to">Technician</label><select id="assigned_to" name="assigned_to">${this.options(l.technicians, 'id', (c) => c.full_name, '', 'All')}</select></div>
      </form>
      <div id="ticket-table"></div>`;
  }

  afterRender() {
    const cols = YIC.TicketUi.columns(true);
    cols.push({ key: 'technician', label: 'Technician', render: (r) => YIC.util.escapeHtml(r.technician || 'Unassigned') });
    cols.push({ key: null, label: 'Action', sortable: false, render: (r) => `<button type="button" class="btn btn--secondary btn--sm" data-assign="${r.id}">${r.assigned_to ? 'Reassign' : 'Assign'}</button>` });
    this.table = new YIC.DataTable(this.$container.find('#ticket-table'), { columns: cols, rows: this.items, emptyText: 'No tickets match the filters.' });
    this.table.render();
  }

  bindEvents() {
    const reload = YIC.util.debounce(async () => {
      const params = Object.fromEntries(new FormData(this.$container.find('#filters')[0]).entries());
      try {
        this.items = YIC.TicketItem.fromList(await this.api.get('tickets', params));
        this.table.setRows(this.items);
      } catch (e) { this.handleError(e); }
    }, 250);
    this.on('input change', '#filters', reload);
    this.on('submit', '#filters', (e) => e.preventDefault());
    this.on('click', '[data-assign]', (e) => {
      const t = this.items.find((x) => x.id === Number($(e.currentTarget).data('assign')));
      const modal = new YIC.Modal({
        title: `Assign ticket #${t.id}`,
        body: `<form class="form" id="assign-form"><p>${YIC.util.escapeHtml(t.title)}</p>
          <div class="field"><label for="a-tech">Technician</label><select id="a-tech" name="assigned_to">${this.options(this.lookups.technicians, 'id', (x) => x.full_name, t.assigned_to, 'Choose technician')}</select></div>
          <div class="field"><label for="a-prio">Priority</label><select id="a-prio" name="priority">${['low', 'medium', 'high', 'critical'].map((p) => `<option ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
          <div class="text-right"><button class="btn" type="submit">Save</button></div></form>`
      }).open();
      const $form = modal.$el.find('#assign-form');
      const v = new YIC.FormValidator($form, { assigned_to: { label: 'Technician', required: true } });
      $form.on('submit', async (ev) => {
        ev.preventDefault();
        if (!v.validate()) return;
        const d = v.data();
        if (await this.attempt(() => this.api.post(`tickets/${t.id}/assign`, { assigned_to: Number(d.assigned_to), priority: d.priority }), 'Ticket assigned.')) { modal.close(); await this.refresh(); }
      });
    });
  }
}

class AdminUsersView extends YIC.BaseView {
  async load() {
    this.lookups = await this.app.loadLookups();
    this.users = await this.api.get('users');
  }

  template() {
    return `
      ${this.header('Users', '<button type="button" class="btn" id="add">+ Add user</button>')}
      <form class="filter-bar mb-4" id="filters" role="search">
        <div class="field"><label for="q">Search</label><input type="search" id="q" name="q" placeholder="Name or email"></div>
        <div class="field"><label for="role">Role</label><select id="role" name="role"><option value="">All</option><option value="student">Student</option><option value="staff">Staff</option><option value="admin">Admin</option></select></div>
      </form>
      <div id="user-table"></div>`;
  }

  afterRender() {
    this.table = new YIC.DataTable(this.$container.find('#user-table'), {
      columns: [
        { key: 'full_name', label: 'Name' }, { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role', render: (r) => YIC.util.badge(r.role) + (Number(r.is_technician) ? ' <span class="badge badge--in_progress">technician</span>' : '') },
        { key: 'department', label: 'Department' },
        { key: 'is_active', label: 'Active', render: (r) => (Number(r.is_active) ? '<span class="badge badge--registered">active</span>' : '<span class="badge badge--closed">disabled</span>') },
        { key: null, label: 'Actions', sortable: false, render: (r) => `<div class="actions"><button type="button" class="btn btn--secondary btn--sm" data-edit="${r.id}">Edit</button>
          <button type="button" class="btn btn--danger btn--sm" data-delete="${r.id}">Delete</button></div>` }
      ],
      rows: this.users, pageSize: 10
    });
    this.table.render();
  }

  bindEvents() {
    const reload = YIC.util.debounce(async () => {
      const params = Object.fromEntries(new FormData(this.$container.find('#filters')[0]).entries());
      try { this.users = await this.api.get('users', params); this.table.setRows(this.users); } catch (e) { this.handleError(e); }
    }, 250);
    this.on('input change', '#filters', reload);
    this.on('submit', '#filters', (e) => e.preventDefault());
    this.on('click', '#add', () => this.form());
    this.on('click', '[data-edit]', (e) => this.form(this.users.find((u) => u.id === Number($(e.currentTarget).data('edit')))));
    this.on('click', '[data-delete]', async (e) => {
      const u = this.users.find((x) => x.id === Number($(e.currentTarget).data('delete')));
      if (!await YIC.Modal.confirm(`Delete ${u.full_name}? This cannot be undone.`, 'Delete')) return;
      if (await this.attempt(() => this.api.delete(`users/${u.id}`), 'User deleted.')) await this.refresh();
    });
  }

  form(u) {
    const modal = new YIC.Modal({
      title: u ? `Edit ${u.full_name}` : 'Add user', wide: true,
      body: `<form class="form" id="user-form">
        <div class="form-row">
          <div class="field"><label for="full_name">Full name</label><input type="text" id="full_name" name="full_name" value="${u ? YIC.util.escapeHtml(u.full_name) : ''}"></div>
          <div class="field"><label for="email">Email</label><input type="email" id="email" name="email" value="${u ? YIC.util.escapeHtml(u.email) : ''}"></div>
        </div>
        <div class="form-row">
          <div class="field"><label for="role">Role</label><select id="role" name="role">${['student', 'staff', 'admin'].map((r) => `<option value="${r}" ${u && u.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
          <div class="field"><label for="department_id">Department</label><select id="department_id" name="department_id">${this.options(this.lookups.departments, 'id', (d) => d.name, u ? u.department_id : '')}</select></div>
        </div>
        ${u ? '' : `<div class="form-row">
          <div class="field"><label for="password">Password</label><input type="password" id="password" name="password" autocomplete="new-password"></div>
          <div class="field"><label for="student_no">Student no. (students)</label><input type="text" id="student_no" name="student_no" maxlength="9"></div></div>`}
        <label class="field--inline"><input type="checkbox" name="is_technician" ${u && Number(u.is_technician) ? 'checked' : ''}> IT technician (staff only)</label>
        ${u ? `<label class="field--inline"><input type="checkbox" name="is_active" ${Number(u.is_active) ? 'checked' : ''}> Account active</label>` : ''}
        <div class="text-right"><button class="btn" type="submit">Save</button></div></form>`
    }).open();
    const $form = modal.$el.find('#user-form');
    const rules = { full_name: { label: 'Full name', required: true, min: 3, max: 100 }, email: { label: 'Email', required: true, email: true }, role: { label: 'Role', required: true } };
    if (!u) rules.password = { label: 'Password', required: true, min: 8 };
    const v = new YIC.FormValidator($form, rules);
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!v.validate()) return;
      const d = v.data();
      if (u && d.is_active === undefined) d.is_active = true;
      try {
        if (u) await this.api.put(`users/${u.id}`, d); else await this.api.post('users', d);
        YIC.Toast.success('User saved.');
        modal.close();
        await this.refresh();
      } catch (err) { if (err.fields) v.showServerErrors(err.fields); else this.handleError(err); }
    });
  }
}

class ActivityView extends YIC.BaseView {
  async load() { this.rows = await this.api.get('activity'); }

  template() { return `${this.header('Activity log')}<div id="activity-table"></div>`; }

  afterRender() {
    new YIC.DataTable(this.$container.find('#activity-table'), {
      columns: [
        { key: 'created_at', label: 'When', render: (r) => YIC.util.formatDateTime(r.created_at) },
        { key: 'user', label: 'User' }, { key: 'action', label: 'Action' }, { key: 'entity', label: 'Entity' }, { key: 'entity_id', label: 'ID' }
      ],
      rows: this.rows, pageSize: 12
    }).render();
  }
}

YIC.AdminTicketsView = AdminTicketsView;
YIC.AdminUsersView = AdminUsersView;
YIC.ActivityView = ActivityView;
