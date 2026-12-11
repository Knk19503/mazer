// Change this one line to point at a real API that returns the same JSON shape.
const DATA_URL = 'assets/static/data.json';
const PAGE_SIZE = 8;
const state = { orders: [], category: '', search: '', page: 1 };

const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
// Escape data before putting it into HTML, to prevent script injection.
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sumBy = (rows, key) => rows.reduce((t, o) => ({ ...t, [key(o)]: (t[key(o)] || 0) + o.amount }), {});
const textColor = () => (document.documentElement.dataset.bsTheme === 'dark' ? '#c2c2d9' : '#25396f');
let chart;

function render() {
  const inCategory = state.orders.filter((o) => !state.category || o.category === state.category);
  const sold = inCategory.filter((o) => o.status !== 'Cancelled');
  const revenue = sold.reduce((t, o) => t + o.amount, 0);
  const kpis = [
    ['Revenue', money(revenue)],
    ['Orders', sold.length],
    ['Average order value', money(sold.length ? revenue / sold.length : 0)],
    ['Pending orders', inCategory.filter((o) => o.status === 'Pending').length],
  ];
  $('kpis').innerHTML = kpis.map(([label, value]) => `
    <div class="col-6 col-lg-3"><div class="card kpi"><div class="card-body">
      <h6 class="text-muted">${label}</h6><h4 class="mb-0">${value}</h4>
    </div></div></div>`).join('');

  const months = sumBy(sold, (o) => o.date.slice(0, 7));
  const keys = Object.keys(months).sort();
  chart.updateOptions({
    series: [{ name: 'Revenue', data: keys.map((k) => months[k]) }],
    xaxis: { categories: keys.map((k) => new Date(`${k}-01`).toLocaleString('en-IN', { month: 'short', year: '2-digit' })) },
    chart: { foreColor: textColor() },
  });

  $('categories').innerHTML = Object.entries(sumBy(sold, (o) => o.category))
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => `
      <div class="d-flex justify-content-between"><span>${esc(name)}</span><span>${money(value)}</span></div>
      <div class="progress mb-3" style="height:8px"><div class="progress-bar" style="width:${(value / revenue) * 100}%"></div></div>`)
    .join('');

  const q = state.search.toLowerCase();
  const rows = inCategory.filter((o) => `${o.customer} ${o.product}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const colors = { Delivered: 'success', Pending: 'warning', Cancelled: 'danger' };
  $('orders').innerHTML = rows.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE).map((o) => `
    <tr><td>${esc(o.id)}</td><td>${esc(o.date)}</td><td>${esc(o.customer)}</td><td>${esc(o.product)}</td>
    <td>${esc(o.quantity)}</td><td>${money(o.amount)}</td>
    <td><span class="badge bg-${colors[o.status] || 'secondary'}">${esc(o.status)}</span></td></tr>`).join('')
    || '<tr><td colspan="7">No orders match. Try a different search.</td></tr>';
  $('page-info').textContent = `Page ${state.page} of ${pages}`;
  $('prev').disabled = state.page === 1;
  $('next').disabled = state.page === pages;
}

async function init() {
  try {
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.orders = data.orders;
    $('store-name').textContent = `${data.store} sales`;
    [...new Set(data.orders.map((o) => o.category))].sort()
      .forEach((c) => $('category').add(new Option(c, c)));

    chart = new ApexCharts($('revenue-chart'), {
      chart: { type: 'bar', height: 300, toolbar: { show: false } },
      colors: ['#0f766e'], series: [], dataLabels: { enabled: false },
      yaxis: { labels: { formatter: money } },
    });
    await chart.render();

    $('category').onchange = (e) => { state.category = e.target.value; state.page = 1; render(); };
    $('search').oninput = (e) => { state.search = e.target.value; state.page = 1; render(); };
    $('prev').onclick = () => { state.page--; render(); };
    $('next').onclick = () => { state.page++; render(); };
    // Redraw when the light/dark switch changes.
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });
    render();
  } catch (err) {
    $('kpis').innerHTML = '';
    $('error').textContent = `Could not load data (${err.message}). Check ${DATA_URL} and run the app through the dev server.`;
    $('error').classList.remove('d-none');
  }
}
init();
