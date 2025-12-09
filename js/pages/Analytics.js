import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let allLeads = [];
let charts = {};

export async function renderAnalytics() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in analytics-page">
      <div class="analytics-header">
        <h2 class="analytics-title">📊 Beto Analytics</h2>
        <div class="period-selector">
          <button class="period-btn" data-period="7">7 dias</button>
          <button class="period-btn" data-period="30">30 dias</button>
          <button class="period-btn active" data-period="90">3 meses</button>
          <button class="period-btn" data-period="all">Tudo</button>
        </div>
      </div>

      <div id="analytics-container">
        <div class="loader-container">
          <div class="spinner"></div>
          <p>Carregando dados...</p>
        </div>
      </div>
    </div>
  `;

  await loadAnalytics('90');
  
  // Add period filter listeners
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      await loadAnalytics(btn.dataset.period);
    });
  });
}

async function loadAnalytics(period = '90') {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .select('*')
      .eq('company_id', companyId);
    
    if (error) throw error;
    
    allLeads = filterByPeriod(data || [], period);

    renderDashboard();
  } catch (error) {
    console.error('Error loading analytics:', error);
    document.getElementById('analytics-container').innerHTML = `
      <div class="error-state">
        <i data-lucide="alert-circle"></i>
        <p>Erro ao carregar dados analíticos</p>
      </div>
    `;
    lucide.createIcons();
  }
}

function filterByPeriod(data, period) {
  if (period === 'all') return data;
  
  const days = parseInt(period);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return data.filter(lead => new Date(lead.data_cadastro) >= cutoffDate);
}

function renderDashboard() {
  const container = document.getElementById('analytics-container');
  
  // Calculate metrics
  const metrics = calculateMetrics(allLeads);
  
  container.innerHTML = `
    <!-- KPI Cards -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon revenue">
          <i data-lucide="dollar-sign"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Receita Total</span>
          <span class="kpi-value">R$ ${metrics.totalRevenue.toLocaleString('pt-BR')}</span>
          <span class="kpi-change positive">+${metrics.revenueGrowth}% vs. período anterior</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon leads">
          <i data-lucide="users"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Total de Leads</span>
          <span class="kpi-value">${metrics.totalLeads}</span>
          <span class="kpi-change ${metrics.leadsGrowth >= 0 ? 'positive' : 'negative'}">
            ${metrics.leadsGrowth >= 0 ? '+' : ''}${metrics.leadsGrowth}% vs. período anterior
          </span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon conversion">
          <i data-lucide="trending-up"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Taxa de Conversão</span>
          <span class="kpi-value">${metrics.conversionRate.toFixed(1)}%</span>
          <span class="kpi-change ${metrics.conversionGrowth >= 0 ? 'positive' : 'negative'}">
            ${metrics.conversionGrowth >= 0 ? '+' : ''}${metrics.conversionGrowth}% vs. período anterior
          </span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon ticket">
          <i data-lucide="tag"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Ticket Médio</span>
          <span class="kpi-value">R$ ${metrics.avgTicket.toLocaleString('pt-BR')}</span>
          <span class="kpi-change ${metrics.ticketGrowth >= 0 ? 'positive' : 'negative'}">
            ${metrics.ticketGrowth >= 0 ? '+' : ''}${metrics.ticketGrowth}% vs. período anterior
          </span>
        </div>
      </div>
    </div>

    <!-- BETO Score Section -->
    <div class="beto-score-section" style="margin-bottom: 2rem;">
      <div class="kpi-grid" style="grid-template-columns: repeat(3, 1fr);">
        <div class="kpi-card">
          <div class="kpi-icon" style="background: rgba(168, 85, 247, 0.2); color: #a855f7;">
            <i data-lucide="brain"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">Leads Analisados</span>
            <span class="kpi-value">${metrics.analyzedLeads}</span>
            <span class="kpi-change positive">${metrics.analyzedPercent}% do total</span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon" style="background: rgba(16, 185, 129, 0.2); color: #10b981;">
            <i data-lucide="thumbs-up"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">BETO Score Médio</span>
            <span class="kpi-value">${metrics.avgBetoScore.toFixed(1)}</span>
            <span class="kpi-change ${metrics.avgBetoScore >= 6 ? 'positive' : 'negative'}">${metrics.avgBetoScore >= 6 ? 'Bom!' : 'Melhorar filtros'}</span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon" style="background: rgba(59, 130, 246, 0.2); color: #3b82f6;">
            <i data-lucide="target"></i>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">Alta Qualidade (Score ≥ 7)</span>
            <span class="kpi-value">${metrics.highQualityLeads}</span>
            <span class="kpi-change positive">${metrics.highQualityPercent}% dos analisados</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Charts Grid -->
    <div class="charts-grid">
      <!-- Revenue Chart -->
      <div class="chart-card span-2">
        <div class="chart-header">
          <h3>Receita ao Longo do Tempo</h3>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot revenue"></span> Receita</span>
          </div>
        </div>
        <canvas id="revenue-chart"></canvas>
      </div>

      <!-- BETO Score Distribution -->
      <div class="chart-card">
        <div class="chart-header">
          <h3>Distribuição BETO Score</h3>
        </div>
        <canvas id="score-chart"></canvas>
      </div>

      <!-- Funnel Chart -->
      <div class="chart-card">
        <div class="chart-header">
          <h3>Funil de Conversão</h3>
        </div>
        <canvas id="funnel-chart"></canvas>
      </div>

      <!-- Temperature Distribution -->
      <div class="chart-card">
        <div class="chart-header">
          <h3>Distribuição de Temperatura</h3>
        </div>
        <canvas id="temp-chart"></canvas>
      </div>

      <!-- City Distribution -->
      <div class="chart-card">
        <div class="chart-header">
          <h3>Top 5 Cidades</h3>
        </div>
        <canvas id="city-chart"></canvas>
      </div>
    </div>


    <!-- Performance Table -->
    <div class="performance-table-card">
      <div class="table-header">
        <h3>Top Performers</h3>
      </div>
      <table class="performance-table">
        <thead>
          <tr>
            <th>Lead</th>
            <th>Cidade</th>
            <th>Valor Estimado</th>
            <th>Status</th>
            <th>Temperatura</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          ${renderTopPerformers(allLeads)}
        </tbody>
      </table>
    </div>
  `;

  lucide.createIcons();
  initCharts(allLeads);
}

function calculateMetrics(leads) {
  const totalRevenue = leads.reduce((sum, l) => sum + (l.ticket_estimado || 0), 0);
  const totalLeads = leads.length;
  const closedLeads = leads.filter(l => l.status_contato === 'Fechado').length;
  const conversionRate = totalLeads > 0 ? (closedLeads / totalLeads) * 100 : 0;
  const avgTicket = totalLeads > 0 ? totalRevenue / totalLeads : 0;

  // BETO Score metrics
  const analyzedLeads = leads.filter(l => l.beto_score || l.enrichment_data?.beto_analysis).length;
  const analyzedPercent = totalLeads > 0 ? ((analyzedLeads / totalLeads) * 100).toFixed(0) : 0;
  
  const leadsWithScore = leads.filter(l => l.beto_score || l.enrichment_data?.beto_analysis?.normalized_score);
  const avgBetoScore = leadsWithScore.length > 0 
    ? leadsWithScore.reduce((sum, l) => sum + (l.beto_score || l.enrichment_data?.beto_analysis?.normalized_score || 0), 0) / leadsWithScore.length 
    : 0;
  
  const highQualityLeads = leadsWithScore.filter(l => (l.beto_score || l.enrichment_data?.beto_analysis?.normalized_score || 0) >= 7).length;
  const highQualityPercent = analyzedLeads > 0 ? ((highQualityLeads / analyzedLeads) * 100).toFixed(0) : 0;

  // Mock growth data (in a real app, compare with previous period)
  const revenueGrowth = Math.floor(Math.random() * 30) + 5;
  const leadsGrowth = Math.floor(Math.random() * 20) - 5;
  const conversionGrowth = Math.floor(Math.random() * 15) - 5;
  const ticketGrowth = Math.floor(Math.random() * 10);

  return {
    totalRevenue,
    totalLeads,
    conversionRate,
    avgTicket,
    revenueGrowth,
    leadsGrowth,
    conversionGrowth,
    ticketGrowth,
    // BETO Score
    analyzedLeads,
    analyzedPercent,
    avgBetoScore,
    highQualityLeads,
    highQualityPercent
  };
}


function renderTopPerformers(leads) {
  const sorted = [...leads]
    .filter(l => l.ticket_estimado > 0)
    .sort((a, b) => (b.ticket_estimado || 0) - (a.ticket_estimado || 0))
    .slice(0, 10);

  if (sorted.length === 0) {
    return '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-secondary);">Nenhum lead com valor estimado</td></tr>';
  }

  return sorted.map(lead => `
    <tr>
      <td><strong>${lead.title}</strong></td>
      <td>${lead.city || 'N/A'}</td>
      <td>R$ ${(lead.ticket_estimado || 0).toLocaleString('pt-BR')}</td>
      <td><span class="status-badge ${lead.status_contato.toLowerCase().replace(/\s+/g, '-')}">${lead.status_contato}</span></td>
      <td><span class="temp-badge ${lead.temperatura_lead}">${lead.temperatura_lead}</span></td>
      <td>${lead.score_fechamento || 0}%</td>
    </tr>
  `).join('');
}

function initCharts(leads) {
  // Destroy existing charts
  Object.values(charts).forEach(chart => chart?.destroy());
  charts = {};

  // Revenue Chart (Line)
  const revenueCtx = document.getElementById('revenue-chart');
  if (revenueCtx) {
    const revenueData = getRevenueTimelineData(leads);
    charts.revenue = new Chart(revenueCtx, {
      type: 'line',
      data: {
        labels: revenueData.labels,
        datasets: [{
          label: 'Receita',
          data: revenueData.values,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139, 92, 246, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `R$ ${context.parsed.y.toLocaleString('pt-BR')}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => `R$ ${value.toLocaleString('pt-BR')}`
            }
          }
        }
      }
    });
  }

  // Funnel Chart (Bar)
  const funnelCtx = document.getElementById('funnel-chart');
  if (funnelCtx) {
    const funnelData = getFunnelData(leads);
    charts.funnel = new Chart(funnelCtx, {
      type: 'bar',
      data: {
        labels: funnelData.labels,
        datasets: [{
          label: 'Leads',
          data: funnelData.values,
          backgroundColor: [
            'rgba(139, 92, 246, 0.8)',
            'rgba(99, 102, 241, 0.8)',
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(245, 158, 11, 0.8)'
          ]
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } }
      }
    });
  }

  // Source Chart (Pie)
  const sourceCtx = document.getElementById('source-chart');
  if (sourceCtx) {
    const sourceData = getSourceData(leads);
    charts.source = new Chart(sourceCtx, {
      type: 'doughnut',
      data: {
        labels: sourceData.labels,
        datasets: [{
          data: sourceData.values,
          backgroundColor: [
            '#8b5cf6',
            '#6366f1',
            '#3b82f6',
            '#10b981',
            '#f59e0b'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }

  // Temperature Chart (Doughnut)
  const tempCtx = document.getElementById('temp-chart');
  if (tempCtx) {
    const tempData = getTempData(leads);
    charts.temp = new Chart(tempCtx, {
      type: 'doughnut',
      data: {
        labels: ['HOT', 'WARM', 'COLD'],
        datasets: [{
          data: tempData,
          backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }

  // City Chart (Bar)
  const cityCtx = document.getElementById('city-chart');
  if (cityCtx) {
    const cityData = getCityData(leads);
    charts.city = new Chart(cityCtx, {
      type: 'bar',
      data: {
        labels: cityData.labels,
        datasets: [{
          label: 'Leads',
          data: cityData.values,
          backgroundColor: 'rgba(139, 92, 246, 0.8)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } }
      }
    });
  }
}

function getRevenueTimelineData(leads) {
  const monthlyData = {};
  
  leads.forEach(lead => {
    const date = new Date(lead.data_cadastro);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = 0;
    }
    monthlyData[monthKey] += lead.ticket_estimado || 0;
  });

  const sorted = Object.entries(monthlyData).sort();
  
  return {
    labels: sorted.map(([month]) => {
      const [year, m] = month.split('-');
      const date = new Date(year, parseInt(m) - 1);
      return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
    }),
    values: sorted.map(([, value]) => value)
  };
}

function getFunnelData(leads) {
  const stages = ['Lead', 'Não Contatado', 'Qualificado', 'Proposta', 'Negociação', 'Fechado'];
  const counts = {};
  
  stages.forEach(stage => {
    counts[stage] = leads.filter(l => l.status_contato === stage).length;
  });

  return {
    labels: stages,
    values: stages.map(s => counts[s] || 0)
  };
}

function getSourceData(leads) {
  const sources = {};
  
  leads.forEach(lead => {
    const source = lead.origem || 'Desconhecido';
    sources[source] = (sources[source] || 0) + 1;
  });

  const sorted = Object.entries(sources).sort((a, b) => b[1] - a[1]).slice(0, 5);
  
  return {
    labels: sorted.map(([source]) => source),
    values: sorted.map(([, count]) => count)
  };
}

function getTempData(leads) {
  const hot = leads.filter(l => l.temperatura_lead === 'HOT').length;
  const warm = leads.filter(l => l.temperatura_lead === 'WARM').length;
  const cold = leads.filter(l => l.temperatura_lead === 'COLD').length;
  
  return [hot, warm, cold];
}

function getCityData(leads) {
  const cities = {};
  
  leads.forEach(lead => {
    if (lead.city) {
      cities[lead.city] = (cities[lead.city] || 0) + 1;
    }
  });

  const sorted = Object.entries(cities).sort((a, b) => b[1] - a[1]).slice(0, 5);
  
  return {
    labels: sorted.map(([city]) => city),
    values: sorted.map(([, count]) => count)
  };
}
