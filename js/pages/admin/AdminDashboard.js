// =====================================================
// BETO - ADMIN DASHBOARD
// Dashboard usando modal padrão do sistema
// =====================================================

import { supabase } from '../../lib/supabase.js';
import { renderAdminModal } from '../../components/AdminModal.js';

let companiesData = [];
let currentFilter = 'all';
let searchQuery = '';

export async function renderAdminDashboard() {
  const container = document.getElementById('page-container');
  
  const metrics = await getAdminMetrics();
  companiesData = await getAllCompanies();
  
  container.innerHTML = `
    <div class="finance-page">
      <div class="finance-header">
        <h1 class="finance-title">
          <i data-lucide="shield"></i>
          Painel Admin
        </h1>
        <button class="btn-primary" onclick="AdminDashboard.openModal('new')">
          <i data-lucide="plus-circle"></i>
          Nova Empresa
        </button>
      </div>
      
      <!-- KPIs -->
      <div class="finance-kpi-grid">
        <div class="finance-kpi-card success">
          <div class="kpi-icon"><i data-lucide="building-2"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Total de Empresas</div>
            <div class="kpi-value">${metrics.total_companies}</div>
            <div class="kpi-count">${metrics.active_companies} ativas</div>
          </div>
        </div>
        <div class="finance-kpi-card pending">
          <div class="kpi-icon"><i data-lucide="users"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Total de Usuários</div>
            <div class="kpi-value">${metrics.total_users}</div>
          </div>
        </div>
        <div class="finance-kpi-card overdue">
          <div class="kpi-icon"><i data-lucide="contact"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Total de Leads</div>
            <div class="kpi-value">${metrics.total_leads}</div>
          </div>
        </div>
        <div class="finance-kpi-card total">
          <div class="kpi-icon"><i data-lucide="trending-up"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">MRR</div>
            <div class="kpi-value">R$ ${metrics.mrr.toLocaleString('pt-BR')}</div>
          </div>
        </div>
      </div>
      
      <!-- Filtros -->
      <div class="charges-card" style="margin-bottom: 1.5rem;">
        <div class="charges-header">
          <input 
            type="text" 
            id="search-companies" 
            placeholder="🔍 Buscar empresa..."
            style="flex: 1; max-width: 400px; padding: 0.75rem 1rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;"
          >
          <div class="charges-filters">
            <button class="filter-btn active" data-filter="all">Todas (${companiesData.length})</button>
            <button class="filter-btn" data-filter="active">Ativas</button>
            <button class="filter-btn" data-filter="suspended">Suspensas</button>
          </div>
        </div>
      </div>
      
      <!-- Tabela -->
      <div class="charges-card">
        <div class="charges-table-wrapper">
          <table class="charges-table">
            <thead>
              <tr>
                <th>EMPRESA</th>
                <th>PLANO</th>
                <th>USUÁRIOS</th>
                <th>LEADS</th>
                <th>STATUS</th>
                <th>CRIADA EM</th>
                <th>AÇÕES</th>
              </tr>
            </thead>
            <tbody id="companies-tbody">
              ${renderCompaniesTable()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
  setupEventListeners();
}

async function getAdminMetrics() {
  const { data: companies, count: companiesCount } = await supabase.from('companies').select('*', { count: 'exact' }).eq('is_deleted', false);
  const activeCompanies = (companies || []).filter(c => c.is_active).length;
  const { count: usersCount } = await supabase.from('team_members').select('*', { count: 'exact', head: true });
  const { count: leadsCount } = await supabase.from('leads_pipeline').select('*', { count: 'exact', head: true });
  const prices = { basic: 47, growth: 147, pro: 297, enterprise: 597 };
  let mrr = 0;
  (companies || []).forEach(c => { if (c.is_active) mrr += prices[c.plan || 'basic'] || 0; });
  return { total_companies: companiesCount || 0, active_companies: activeCompanies, total_users: usersCount || 0, total_leads: leadsCount || 0, mrr };
}

async function getAllCompanies() {
  const { data } = await supabase.from('companies').select(`*, team_members:team_members(count), leads:leads_pipeline(count)`).eq('is_deleted', false).order('created_at', { ascending: false });
  return data || [];
}

function renderCompaniesTable() {
  let filtered = companiesData;
  if (currentFilter === 'active') filtered = filtered.filter(c => c.is_active);
  else if (currentFilter === 'suspended') filtered = filtered.filter(c => !c.is_active);
  if (searchQuery) filtered = filtered.filter(c => c.name.toLowerCase().includes(searchQuery) || c.slug.toLowerCase().includes(searchQuery));
  
  if (filtered.length === 0) {
    return `<tr><td colspan="7" class="empty-charges"><i data-lucide="inbox"></i><p>Nenhuma empresa</p></td></tr>`;
  }
  
  return filtered.map(c => {
    const usersCount = c.team_members?.[0]?.count || 0;
    const leadsCount = c.leads?.[0]?.count || 0;
    return `
      <tr>
        <td><div class="customer-info"><strong>${c.name}</strong><small>/${c.slug}</small></div></td>
        <td><span class="status-badge ${c.plan || 'basic'}">${(c.plan || 'basic').toUpperCase()}</span></td>
        <td>${usersCount}</td>
        <td>${leadsCount}</td>
        <td><span class="status-badge ${c.is_active ? 'paid' : 'overdue'}">${c.is_active ? 'ATIVO' : 'SUSPENSO'}</span></td>
        <td>${new Date(c.created_at).toLocaleDateString('pt-BR')}</td>
        <td>
          <div class="actions-cell">
            <button class="action-btn" onclick="AdminDashboard.openModal('view', '${c.id}')" title="Ver">
              <i data-lucide="eye"></i>
            </button>
            <button class="action-btn" onclick="AdminDashboard.openModal('edit', '${c.id}')" title="Editar">
              <i data-lucide="edit-2"></i>
            </button>
            ${!c.is_active ? 
              `<button class="action-btn" onclick="AdminDashboard.toggleStatus('${c.id}', true)" title="Reativar" style="color:#10b981;"><i data-lucide="check-circle"></i></button>` :
              `<button class="action-btn" onclick="AdminDashboard.toggleStatus('${c.id}', false)" title="Suspender" style="color:#ef4444;"><i data-lucide="x-circle"></i></button>`
            }
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function setupEventListeners() {
  document.getElementById('search-companies')?.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    updateTable();
  });
  
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentFilter = this.dataset.filter;
      updateTable();
    });
  });
}

function updateTable() {
  const tbody = document.getElementById('companies-tbody');
  if (tbody) {
    tbody.innerHTML = renderCompaniesTable();
    if (window.lucide) window.lucide.createIcons();
  }
}

window.AdminDashboard = {
  async openModal(type, companyId = null) {
    let data = null;
    
    if (type === 'view' || type === 'edit') {
      const { data: company } = await supabase.from('companies').select('*').eq('id', companyId).single();
      data = company;
    }
    
    document.body.insertAdjacentHTML('beforeend', renderAdminModal(type, data));
    if (window.lucide) window.lucide.createIcons();
  },
  
  async toggleStatus(id, activate) {
    if (!confirm(`${activate ? 'Reativar' : 'Suspender'}?`)) return;
    await supabase.from('companies').update({ is_active: activate }).eq('id', id);
    companiesData = await getAllCompanies();
    updateTable();
    alert('Status atualizado!');
  },
  
  async refresh() {
    companiesData = await getAllCompanies();
    updateTable();
  }
};
