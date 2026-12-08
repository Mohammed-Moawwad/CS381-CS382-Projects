/* Small utility helpers (escaping, dates, formatting) */
YIC.util = {
  escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  formatDate(value) {
    if (!value) return '-';
    const d = new Date(String(value).replace(' ', 'T'));
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  formatDateTime(value) {
    if (!value) return '-';
    const d = new Date(String(value).replace(' ', 'T'));
    return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  },

  timeAgo(value) {
    const diff = (Date.now() - new Date(String(value).replace(' ', 'T')).getTime()) / 1000;
    if (diff < 3600) return Math.max(1, Math.round(diff / 60)) + ' min ago';
    if (diff < 86400) return Math.round(diff / 3600) + ' h ago';
    return Math.round(diff / 86400) + ' d ago';
  },

  stars(rating) {
    const full = '\u2605'.repeat(rating);
    const empty = '\u2605'.repeat(5 - rating);
    return `<span class="stars" aria-label="${rating} out of 5">${full}<span class="stars--empty">${empty}</span></span>`;
  },

  badge(value) {
    const label = String(value).replace('_', ' ');
    return `<span class="badge badge--${YIC.util.escapeHtml(value)}">${YIC.util.escapeHtml(label)}</span>`;
  },

  initials(name) {
    return String(name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  },

  debounce(fn, wait = 250) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  },

  toQuery(params) {
    const clean = Object.entries(params || {}).filter(([, v]) => v !== '' && v != null);
    return clean.length ? '?' + new URLSearchParams(clean).toString() : '';
  },

  downloadCsv(filename, rows) {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(cell).join(',')]
      .concat(rows.map((r) => headers.map((h) => cell(r[h])).join(',')))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
};
