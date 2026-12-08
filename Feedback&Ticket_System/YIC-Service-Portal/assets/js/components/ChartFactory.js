/* Chart.js wrappers using the YIC palette, plus a chart panel with table toggle and CSV export */
class ChartFactory {
  static PALETTE = ['#6a3fd0', '#27b5ea', '#2fc58a', '#1e4fb5', '#f5a524', '#e5484d', '#7c55e0', '#12306e', '#8fd3f4', '#a58cf0'];

  static base(type, labels, datasets, extra = {}) {
    return {
      type,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: datasets.length > 1 || ['doughnut', 'pie'].includes(type), position: 'bottom' } },
        ...extra
      }
    };
  }

  static color(i) { return ChartFactory.PALETTE[i % ChartFactory.PALETTE.length]; }

  static bar(ctx, labels, data, label, color) {
    return new Chart(ctx, ChartFactory.base('bar', labels, [{ label, data, backgroundColor: color || ChartFactory.color(0), borderRadius: 6 }],
      { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }));
  }

  static horizontalBar(ctx, labels, data, label) {
    return new Chart(ctx, ChartFactory.base('bar', labels, [{ label, data, backgroundColor: labels.map((_, i) => ChartFactory.color(i)), borderRadius: 6 }],
      { indexAxis: 'y', scales: { x: { beginAtZero: true } } }));
  }

  static stackedBar(ctx, labels, series) {
    const datasets = series.map((s, i) => ({ label: s.label, data: s.data, backgroundColor: ChartFactory.color(i), borderRadius: 4 }));
    return new Chart(ctx, ChartFactory.base('bar', labels, datasets,
      { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } }));
  }

  static line(ctx, labels, series) {
    const datasets = series.map((s, i) => ({
      label: s.label, data: s.data, borderColor: ChartFactory.color(i), backgroundColor: ChartFactory.color(i) + '33',
      fill: i === 0, tension: 0.35, yAxisID: s.axis || 'y', pointRadius: 3
    }));
    const scales = { y: { beginAtZero: true, position: 'left' } };
    if (series.some((s) => s.axis === 'y1')) scales.y1 = { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false } };
    return new Chart(ctx, ChartFactory.base('line', labels, datasets, { scales }));
  }

  static doughnut(ctx, labels, data, colors) {
    return new Chart(ctx, ChartFactory.base('doughnut', labels, [{
      data, backgroundColor: colors || labels.map((_, i) => ChartFactory.color(i)), borderWidth: 2
    }]));
  }

  // Bars on the left axis plus one line (e.g. average rating) on the right axis
  static combo(ctx, labels, bars, line) {
    const datasets = bars.map((b, i) => ({ type: 'bar', label: b.label, data: b.data, backgroundColor: ChartFactory.color(i + 1), borderRadius: 4, yAxisID: 'y' }));
    datasets.push({ type: 'line', label: line.label, data: line.data, borderColor: ChartFactory.color(4), backgroundColor: ChartFactory.color(4), yAxisID: 'y1', tension: 0.3 });
    return new Chart(ctx, ChartFactory.base('bar', labels, datasets, {
      scales: { y: { beginAtZero: true, position: 'left' }, y1: { min: 0, max: 5, position: 'right', grid: { drawOnChartArea: false } } }
    }));
  }

  // Heat map rendered as an HTML table (Chart.js has no built-in heat map)
  static heatmapHtml(days, bands, values) {
    const max = Math.max(1, ...values.flat());
    const head = bands.map((b) => `<th scope="col">${b}h</th>`).join('');
    const rows = days.map((d, i) => `<tr><th scope="row">${d}</th>${values[i].map((v) =>
      `<td style="background:rgba(106,63,208,${(0.08 + (v / max) * 0.85).toFixed(2)});color:${v / max > 0.5 ? '#fff' : '#1c2340'};text-align:center">${v}</td>`).join('')}</tr>`).join('');
    return `<div class="table-wrap"><table class="table"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  /**
   * Renders a card containing a chart, a table alternative and a CSV button.
   * config: { title, build(canvasCtx) -> Chart, columns: [{ key, label }], rows, csvName, html }
   * When config.html is given (e.g. heat map) the chart canvas is replaced by it.
   */
  static panel($container, config) {
    const $panel = $(`
      <section class="card chart-panel">
        <div class="card__header">
          <h3></h3>
          <div class="page-header__actions">
            <button type="button" class="btn btn--secondary btn--sm" data-act="toggle">Table</button>
            <button type="button" class="btn btn--secondary btn--sm" data-act="csv">CSV</button>
          </div>
        </div>
        <div class="chart-panel__canvas"></div>
        <div class="chart-panel__table" hidden></div>
      </section>`);
    $panel.find('h3').text(config.title);
    const $canvasBox = $panel.find('.chart-panel__canvas');
    const $tableBox = $panel.find('.chart-panel__table');
    let chart = null;
    if (config.html) {
      $canvasBox.css('height', 'auto').html(config.html);
    } else {
      const canvas = $('<canvas></canvas>').attr({ role: 'img', 'aria-label': config.title });
      $canvasBox.append(canvas);
      chart = config.build(canvas[0].getContext('2d'));
    }
    const head = config.columns.map((c) => `<th scope="col">${YIC.util.escapeHtml(c.label)}</th>`).join('');
    const body = config.rows.map((r) => `<tr>${config.columns.map((c) => `<td>${YIC.util.escapeHtml(r[c.key])}</td>`).join('')}</tr>`).join('');
    $tableBox.html(`<div class="table-wrap"><table class="table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);

    $panel.on('click', '[data-act="toggle"]', function toggle() {
      const showTable = $tableBox.prop('hidden');
      $tableBox.prop('hidden', !showTable);
      $canvasBox.prop('hidden', showTable);
      $(this).text(showTable ? 'Chart' : 'Table');
    });
    $panel.on('click', '[data-act="csv"]', () => {
      YIC.util.downloadCsv(`${config.csvName || 'data'}.csv`, config.rows.map((r) => {
        const out = {};
        config.columns.forEach((c) => { out[c.label] = r[c.key]; });
        return out;
      }));
    });
    $container.append($panel);
    return { chart, destroy: () => { if (chart) chart.destroy(); } };
  }
}
YIC.ChartFactory = ChartFactory;
