/* Sortable, paginated table. Rows are rendered with escaped text unless a column's render() returns HTML. */
class DataTable {
  /**
   * options: { columns: [{ key, label, sortable, render(row) -> html }], rows, pageSize, emptyText }
   */
  constructor($container, options) {
    this.$container = $container;
    this.columns = options.columns;
    this.rows = options.rows || [];
    this.pageSize = options.pageSize || 10;
    this.emptyText = options.emptyText || 'Nothing to show.';
    this.page = 1;
    this.sortKey = null;
    this.sortDir = 1;
    this.$container.on('click', 'th[data-sort]', (e) => this.sortBy($(e.currentTarget).data('sort')));
    this.$container.on('click', '[data-page]', (e) => { this.page = Number($(e.currentTarget).data('page')); this.render(); });
  }

  setRows(rows) {
    this.rows = rows;
    this.page = 1;
    this.render();
  }

  sortBy(key) {
    this.sortDir = this.sortKey === key ? -this.sortDir : 1;
    this.sortKey = key;
    this.render();
  }

  sorted() {
    if (!this.sortKey) return this.rows;
    const k = this.sortKey;
    return [...this.rows].sort((a, b) => {
      const x = a[k]; const y = b[k];
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * this.sortDir;
      return String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }) * this.sortDir;
    });
  }

  cell(col, row) {
    return col.render ? col.render(row) : YIC.util.escapeHtml(row[col.key]);
  }

  render() {
    if (!this.rows.length) {
      this.$container.html(`<div class="empty">${YIC.util.escapeHtml(this.emptyText)}</div>`);
      return;
    }
    const all = this.sorted();
    const pages = Math.max(1, Math.ceil(all.length / this.pageSize));
    this.page = Math.min(this.page, pages);
    const slice = all.slice((this.page - 1) * this.pageSize, this.page * this.pageSize);
    const head = this.columns.map((c) => {
      const arrow = c.key && this.sortKey === c.key ? (this.sortDir > 0 ? ' \u25B2' : ' \u25BC') : '';
      return `<th scope="col" ${c.sortable !== false && c.key ? `data-sort="${c.key}"` : ''}>${YIC.util.escapeHtml(c.label)}${arrow}</th>`;
    }).join('');
    const body = slice.map((row) => `<tr>${this.columns.map((c) =>
      `<td data-label="${YIC.util.escapeHtml(c.label)}">${this.cell(c, row)}</td>`).join('')}</tr>`).join('');
    const pager = pages > 1 ? `
      <div class="pagination">
        <button type="button" class="btn btn--secondary btn--sm" data-page="${this.page - 1}" ${this.page === 1 ? 'disabled' : ''}>Previous</button>
        <span>Page ${this.page} of ${pages} (${all.length} rows)</span>
        <button type="button" class="btn btn--secondary btn--sm" data-page="${this.page + 1}" ${this.page === pages ? 'disabled' : ''}>Next</button>
      </div>` : '';
    this.$container.html(`<div class="table-wrap"><table class="table table--stack"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${pager}`);
  }
}
YIC.DataTable = DataTable;
