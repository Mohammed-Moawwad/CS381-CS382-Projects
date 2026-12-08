/* Feedback pages: my feedback list, submit form, and admin review */
class FeedbackUi {
  static starInput(value = 0) {
    return `<div class="star-input" role="radiogroup" aria-label="Rating">${[5, 4, 3, 2, 1].map((n) => `
      <input type="radio" id="rating-${n}" name="rating" value="${n}" ${Number(value) === n ? 'checked' : ''}>
      <label for="rating-${n}" title="${n} star${n > 1 ? 's' : ''}">\u2605<span class="sr-only">${n} stars</span></label>`).join('')}</div>`;
  }

  static serviceOptions(lookups, selected) {
    return lookups.services.map((s) => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${YIC.util.escapeHtml(s.name)}</option>`).join('');
  }

  static rules() {
    return {
      service_id: { label: 'Service', required: true },
      rating: { label: 'Rating', required: true },
      comment: { label: 'Comment', required: true, min: 10, max: 1000 }
    };
  }

  static card(f, user) {
    return `<article class="card item-card" data-id="${f.id}">
      <div class="item-card__top">
        <span class="item-card__title">${YIC.util.escapeHtml(f.target)}</span>
        <span>${YIC.util.badge(f.status)} ${YIC.util.badge(f.sentiment)}</span>
      </div>
      <div>${YIC.util.stars(f.rating)}</div>
      <p>${YIC.util.escapeHtml(f.comment)}</p>
      <div class="item-card__meta">${f.mine ? '' : `By ${YIC.util.escapeHtml(f.author)} &middot; `}${YIC.util.formatDate(f.created_at)}${f.is_anonymous && f.mine ? ' &middot; submitted anonymously' : ''}</div>
      ${f.response ? `<div class="response-box"><strong>Response from ${YIC.util.escapeHtml(f.response.admin)}:</strong> ${YIC.util.escapeHtml(f.response.text)}</div>` : ''}
      ${f.canEdit(user) ? `<div class="page-header__actions">
        <button type="button" class="btn btn--secondary btn--sm" data-edit="${f.id}">Edit</button>
        <button type="button" class="btn btn--danger btn--sm" data-delete="${f.id}">Delete</button></div>` : ''}
    </article>`;
  }
}

class FeedbackListView extends YIC.BaseView {
  async load() {
    this.lookups = await this.app.loadLookups();
    this.items = YIC.FeedbackItem.fromList(await this.api.get('feedback'));
  }

  template() {
    return `${this.header('My feedback', '<a class="btn" href="#/feedback/new">+ New feedback</a>')}
      <div class="list" id="feedback-list">${this.items.length ? this.items.map((f) => FeedbackUi.card(f, this.user)).join('') : '<div class="empty card">You have not given any feedback yet.</div>'}</div>`;
  }

  bindEvents() {
    this.on('click', '[data-delete]', async (e) => {
      if (!await YIC.Modal.confirm('Delete this feedback?', 'Delete')) return;
      if (await this.attempt(() => this.api.delete(`feedback/${$(e.currentTarget).data('delete')}`), 'Feedback deleted.')) await this.refresh();
    });
    this.on('click', '[data-edit]', (e) => this.openEdit(this.items.find((f) => f.id === Number($(e.currentTarget).data('edit')))));
  }

  openEdit(item) {
    const modal = new YIC.Modal({
      title: `Edit feedback: ${item.target}`,
      body: `<form class="form" id="edit-form">
        <div class="field"><label>Rating</label>${FeedbackUi.starInput(item.rating)}</div>
        <div class="field"><label for="comment">Comment</label><textarea id="comment" name="comment">${YIC.util.escapeHtml(item.comment)}</textarea></div>
        <label class="field--inline"><input type="checkbox" name="is_anonymous" ${item.is_anonymous ? 'checked' : ''}> Submit anonymously</label>
        <div class="text-right"><button class="btn" type="submit">Save</button></div></form>`
    }).open();
    const $form = modal.$el.find('#edit-form');
    const validator = new YIC.FormValidator($form, { rating: FeedbackUi.rules().rating, comment: FeedbackUi.rules().comment });
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!validator.validate()) return;
      const d = validator.data();
      const ok = await this.attempt(() => this.api.put(`feedback/${item.id}`, d), 'Feedback updated.');
      if (ok) { modal.close(); await this.refresh(); }
    });
  }
}

class FeedbackFormView extends YIC.BaseView {
  async load() { this.lookups = await this.app.loadLookups(); }

  template() {
    return `
      ${this.header('New feedback', '<a class="btn btn--secondary" href="#/feedback">Back</a>')}
      <section class="card">
        <form class="form" id="feedback-form">
          <div class="field"><label for="service_id">Campus service</label><select id="service_id" name="service_id">${FeedbackUi.serviceOptions(this.lookups)}</select></div>
          <div class="field"><label>Rating</label>${FeedbackUi.starInput(0)}</div>
          <div class="field"><label for="comment">Your comment</label><textarea id="comment" name="comment" maxlength="1000" placeholder="Tell us what went well and what could be improved"></textarea>
            <span class="field__hint">10 to 1000 characters.</span></div>
          <label class="field--inline"><input type="checkbox" name="is_anonymous"> Submit anonymously</label>
          <div><button class="btn" type="submit">Submit feedback</button></div>
        </form>
      </section>`;
  }

  bindEvents() {
    const $form = this.$container.find('#feedback-form');
    const validator = new YIC.FormValidator($form, FeedbackUi.rules());
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!validator.validate()) return;
      try {
        await this.api.post('feedback', validator.data());
        YIC.Toast.success('Thank you! Your feedback was submitted.');
        this.app.router.navigate('#/feedback');
      } catch (err) {
        if (err.fields) validator.showServerErrors(err.fields); else this.handleError(err);
      }
    });
  }
}

class AdminFeedbackView extends YIC.BaseView {
  async load() {
    this.lookups = await this.app.loadLookups();
    this.items = YIC.FeedbackItem.fromList(await this.api.get('feedback'));
  }

  template() {
    return `
      ${this.header('Review feedback', '<button type="button" class="btn btn--secondary" id="export-csv">Export CSV</button>')}
      <form class="filter-bar mb-4" id="filters" role="search">
        <div class="field"><label for="q">Search</label><input type="search" id="q" name="q" placeholder="Service or comment"></div>
        <div class="field"><label for="service_id">Service</label><select id="service_id" name="service_id">${this.options(this.lookups.services, 'id', (s) => s.name, '', 'All services')}</select></div>
        <div class="field"><label for="rating">Rating</label><select id="rating" name="rating"><option value="">All</option>${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n} star</option>`).join('')}</select></div>
        <div class="field"><label for="status">Status</label><select id="status" name="status"><option value="">All</option><option value="new">New</option><option value="reviewed">Reviewed</option><option value="responded">Responded</option></select></div>
        <div class="field"><label for="sentiment">Sentiment</label><select id="sentiment" name="sentiment"><option value="">All</option><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option></select></div>
        <div class="field"><label for="from">From</label><input type="date" id="from" name="from"></div>
        <div class="field"><label for="to">To</label><input type="date" id="to" name="to"></div>
      </form>
      <div id="feedback-table"></div>`;
  }

  afterRender() {
    this.table = new YIC.DataTable(this.$container.find('#feedback-table'), {
      pageSize: 10, emptyText: 'No feedback matches the filters.',
      columns: [
        { key: 'created_at', label: 'Date', render: (r) => YIC.util.formatDate(r.created_at) },
        { key: 'target', label: 'Service' },
        { key: 'rating', label: 'Rating', render: (r) => YIC.util.stars(r.rating) },
        { key: 'sentiment', label: 'Sentiment', render: (r) => YIC.util.badge(r.sentiment) },
        { key: 'author', label: 'From' },
        { key: 'status', label: 'Status', render: (r) => YIC.util.badge(r.status) },
        { key: null, label: 'Action', sortable: false, render: (r) => `<button type="button" class="btn btn--secondary btn--sm" data-review="${r.id}">Review</button>` }
      ],
      rows: this.items
    });
    this.table.render();
  }

  bindEvents() {
    const reload = YIC.util.debounce(async () => {
      const params = Object.fromEntries(new FormData(this.$container.find('#filters')[0]).entries());
      try {
        this.items = YIC.FeedbackItem.fromList(await this.api.get('feedback', params));
        this.table.setRows(this.items);
      } catch (e) { this.handleError(e); }
    }, 250);
    this.on('input change', '#filters', reload);
    this.on('submit', '#filters', (e) => e.preventDefault());
    this.on('click', '#export-csv', () => YIC.util.downloadCsv('feedback.csv', this.items.map((f) => ({
      Date: f.created_at, Target: f.target, Rating: f.rating, Sentiment: f.sentiment, Author: f.author, Status: f.status, Comment: f.comment
    }))));
    this.on('click', '[data-review]', (e) => this.openReview(this.items.find((f) => f.id === Number($(e.currentTarget).data('review')))));
  }

  openReview(item) {
    const modal = new YIC.Modal({
      title: 'Review feedback', wide: true,
      body: `<div class="item-card mb-4">
          <div class="item-card__top"><span class="item-card__title">${YIC.util.escapeHtml(item.target)}</span>${YIC.util.badge(item.sentiment)}</div>
          <div>${YIC.util.stars(item.rating)}</div><p>${YIC.util.escapeHtml(item.comment)}</p>
          <div class="item-card__meta">By ${YIC.util.escapeHtml(item.author)} &middot; ${YIC.util.formatDateTime(item.created_at)}</div></div>
        <form class="form" id="review-form">
          <div class="form-row">
            <div class="field"><label for="review-status">Status</label><select id="review-status" name="status">
              ${['new', 'reviewed', 'responded'].map((s) => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label for="response_text">Response to the student</label>
            <textarea id="response_text" name="response_text" placeholder="Write a response (marks the feedback as responded)">${item.response ? YIC.util.escapeHtml(item.response.text) : ''}</textarea></div>
          <div class="page-header__actions">
            <button type="button" class="btn btn--secondary" data-act="save-status">Save status only</button>
            <button type="submit" class="btn">Send response</button>
            <button type="button" class="btn btn--danger" data-act="delete">Delete</button>
          </div>
        </form>`
    }).open();
    const $form = modal.$el.find('#review-form');
    const validator = new YIC.FormValidator($form, { response_text: { label: 'Response', required: true, min: 5, max: 1000 } });
    modal.$el.on('click', '[data-act="save-status"]', async () => {
      if (await this.attempt(() => this.api.put(`feedback/${item.id}/status`, { status: $form.find('[name="status"]').val() }), 'Status updated.')) { modal.close(); await this.refresh(); }
    });
    modal.$el.on('click', '[data-act="delete"]', async () => {
      if (!await YIC.Modal.confirm('Permanently delete this feedback?', 'Delete')) return;
      if (await this.attempt(() => this.api.delete(`feedback/${item.id}`), 'Feedback deleted.')) { modal.close(); await this.refresh(); }
    });
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!validator.validate()) return;
      if (await this.attempt(() => this.api.post(`feedback/${item.id}/response`, { response_text: validator.data().response_text }), 'Response sent.')) { modal.close(); await this.refresh(); }
    });
  }
}

YIC.FeedbackListView = FeedbackListView;
YIC.FeedbackFormView = FeedbackFormView;
YIC.AdminFeedbackView = AdminFeedbackView;
