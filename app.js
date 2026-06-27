const branches = [
  { name: 'Хабаровск', plan: 8.4, fact: 8.1 },
  { name: 'Владивосток', plan: 7.6, fact: 7.9 },
  { name: 'Иркутск', plan: 6.8, fact: 6.4 },
  { name: 'Новосибирск', plan: 9.2, fact: 9.8 },
  { name: 'Красноярск', plan: 7.1, fact: 6.9 }
];

const costs = [
  { name: 'Склад', value: 24, color: '#2563eb' },
  { name: 'Транспорт', value: 38, color: '#16a34a' },
  { name: 'Аренда', value: 14, color: '#f59e0b' },
  { name: 'Персонал', value: 18, color: '#8b5cf6' },
  { name: 'Прочее', value: 6, color: '#64748b' }
];

const previousMonthFact = 33.7;
const moneyFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const percentFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

const elements = {
  planKpi: document.querySelector('#planKpi'),
  factKpi: document.querySelector('#factKpi'),
  completionKpi: document.querySelector('#completionKpi'),
  savingsKpi: document.querySelector('#savingsKpi'),
  branchesTable: document.querySelector('#branchesTable'),
  barChart: document.querySelector('#barChart'),
  pieChart: document.querySelector('#pieChart'),
  costLegend: document.querySelector('#costLegend'),
  refreshButton: document.querySelector('#refreshButton')
};

function formatMoney(value) {
  return `${moneyFormatter.format(value)} млн ₽`;
}

function formatPercent(value) {
  return `${percentFormatter.format(value)}%`;
}

function getTotals() {
  const plan = branches.reduce((sum, branch) => sum + branch.plan, 0);
  const fact = branches.reduce((sum, branch) => sum + branch.fact, 0);
  return {
    plan,
    fact,
    completion: (fact / plan) * 100,
    savings: fact - previousMonthFact
  };
}

function renderKpis() {
  const totals = getTotals();
  elements.planKpi.textContent = formatMoney(totals.plan);
  elements.factKpi.textContent = formatMoney(totals.fact);
  elements.completionKpi.textContent = formatPercent(totals.completion);
  elements.savingsKpi.textContent = `${totals.savings >= 0 ? '+' : ''}${formatMoney(totals.savings)}`;
}

function renderTable() {
  elements.branchesTable.innerHTML = branches.map((branch) => {
    const completion = (branch.fact / branch.plan) * 100;
    const statusClass = completion >= 100 ? 'status--good' : completion >= 95 ? 'status--warn' : 'status--bad';
    const statusText = completion >= 100 ? 'План выполнен' : completion >= 95 ? 'Зона внимания' : 'Отставание';

    return `
      <tr>
        <td><strong>${branch.name}</strong></td>
        <td>${formatMoney(branch.plan)}</td>
        <td>${formatMoney(branch.fact)}</td>
        <td>${formatPercent(completion)}</td>
        <td class="status ${statusClass}">${statusText}</td>
      </tr>
    `;
  }).join('');
}

function setupCanvas(canvas) {
  const context = canvas.getContext('2d');
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, width: rect.width, height: rect.height };
}

function drawBarChart() {
  const { context, width, height } = setupCanvas(elements.barChart);
  const padding = { top: 24, right: 24, bottom: 76, left: 54 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.ceil(Math.max(...branches.flatMap((branch) => [branch.plan, branch.fact])) + 1);
  const groupWidth = chartWidth / branches.length;
  const barWidth = Math.min(34, groupWidth / 4);

  context.clearRect(0, 0, width, height);
  context.strokeStyle = '#dbe4ef';
  context.fillStyle = '#637083';
  context.font = '12px Segoe UI, Arial';

  for (let i = 0; i <= 4; i += 1) {
    const y = padding.top + chartHeight - (chartHeight / 4) * i;
    const value = (maxValue / 4) * i;
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    context.fillText(value.toFixed(0), 16, y + 4);
  }

  branches.forEach((branch, index) => {
    const x = padding.left + groupWidth * index + groupWidth / 2;
    const planHeight = (branch.plan / maxValue) * chartHeight;
    const factHeight = (branch.fact / maxValue) * chartHeight;
    const baseY = padding.top + chartHeight;

    context.fillStyle = '#93c5fd';
    context.fillRect(x - barWidth - 4, baseY - planHeight, barWidth, planHeight);
    context.fillStyle = '#2563eb';
    context.fillRect(x + 4, baseY - factHeight, barWidth, factHeight);

    context.fillStyle = '#14213d';
    context.font = '700 12px Segoe UI, Arial';
    context.fillText(branch.fact.toFixed(1), x + 3, baseY - factHeight - 8);

    context.save();
    context.translate(x - 38, height - 26);
    context.rotate(-Math.PI / 8);
    context.fillStyle = '#637083';
    context.font = '12px Segoe UI, Arial';
    context.fillText(branch.name, 0, 0);
    context.restore();
  });

  drawChartLegend(context, width - 210, 22, '#93c5fd', 'План');
  drawChartLegend(context, width - 116, 22, '#2563eb', 'Факт');
}

function drawChartLegend(context, x, y, color, label) {
  context.fillStyle = color;
  context.fillRect(x, y, 14, 14);
  context.fillStyle = '#637083';
  context.font = '13px Segoe UI, Arial';
  context.fillText(label, x + 22, y + 12);
}

function drawPieChart() {
  const { context, width, height } = setupCanvas(elements.pieChart);
  const total = costs.reduce((sum, item) => sum + item.value, 0);
  const radius = Math.min(width, height) / 2 - 18;
  const centerX = width / 2;
  const centerY = height / 2;
  let startAngle = -Math.PI / 2;

  context.clearRect(0, 0, width, height);

  costs.forEach((item) => {
    const angle = (item.value / total) * Math.PI * 2;
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(centerX, centerY, radius, startAngle, startAngle + angle);
    context.closePath();
    context.fillStyle = item.color;
    context.fill();
    startAngle += angle;
  });

  context.beginPath();
  context.arc(centerX, centerY, radius * 0.52, 0, Math.PI * 2);
  context.fillStyle = '#ffffff';
  context.fill();
  context.fillStyle = '#14213d';
  context.font = '800 28px Segoe UI, Arial';
  context.textAlign = 'center';
  context.fillText('100%', centerX, centerY + 8);
  context.textAlign = 'left';
}

function renderLegend() {
  elements.costLegend.innerHTML = costs.map((item) => `
    <div class="legend__item">
      <span class="legend__name"><span class="legend__dot" style="background:${item.color}"></span>${item.name}</span>
      <strong>${item.value}%</strong>
    </div>
  `).join('');
}

function refreshData() {
  branches.forEach((branch) => {
    const min = branch.plan * 0.88;
    const max = branch.plan * 1.14;
    branch.fact = Number((min + Math.random() * (max - min)).toFixed(1));
  });
  renderDashboard();
}

function renderDashboard() {
  renderKpis();
  renderTable();
  drawBarChart();
  drawPieChart();
  renderLegend();
}

elements.refreshButton.addEventListener('click', refreshData);
window.addEventListener('resize', renderDashboard);

renderDashboard();
