// =====================================================
// BETO - ADMIN COMPANY DETAILS
// Detalhes completos da empresa
// =====================================================

import { supabase } from '../../lib/supabase.js';

export async function renderAdminCompanyDetails(companyId) {
  const container = document.getElementById('page-container');
  
  const company = await getCompanyDetails(companyId);
  
  if (!company) {
    container.innerHTML = '<div class="finance-page"><p>Empresa não encontrada</p></div>';
    return;
  }
  
  const stats = await getCompanyStats(companyId);
  
  container.innerHTML = `
    <div class="finance-page">
      <div class="finance-header">
        <div>
          <h1 class="finance-title">
            <i data-lucide="building-2"></i>
            ${company.name}
          </h1>
          <p style="color: var(--text-secondary); margin-top: 0.5rem;">/${company.slug}</p>
        </div>
        <div style="display: flex; gap: 1rem;">
          <button class="btn-secondary" onclick="window.location.hash='#/admin/companies'">
            <i data-lucide="arrow-left"></i>
            Voltar
          </button>
          <button class="btn-secondary" onclick="AdminCompanyDetails.impersonate('${company.id}')">
            <i data-lucide="user-check"></i>
            Impersonar
          </button>
          <button class="btn-primary" onclick="window.location.hash='#/admin/companies/${company.id}/edit'">
            <i data-lucide="edit-2"></i>
            Editar
          </button>
        </div>
      </div>
      
      <!-- Stats -->
      <div class="finance-kpi-grid">
        <div class="finance-kpi-card success">
          <div class="kpi-icon"><i data-lucide="users"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Usuários</div>
            <div class="kpi-value">${stats.users}</div>
          </div>
        </div>
        <div class="finance-kpi-card pending">
          <div class="kpi-icon"><i data-lucide="contact"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Leads</div>
            <div class="kpi-value">${stats.leads}</div>
          </div>
        </div>
        <div class="finance-kpi-card overdue">
          <div class="kpi-icon"><i data-lucide="file-text"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Contratos</div>
            <div class="kpi-value">${stats.contracts}</div>
          </div>
        </div>
        <div class="finance-kpi-card total">
          <div class="kpi-icon"><i data-lucide="trending-up"></i></div>
          <div class="kpi-content">
            <div class="kpi-label">Receita</div>
            <div class="kpi-value">R$ ${stats.revenue.toLocaleString('pt-BR')}</div>
          </div>
        </div>
      </div>
      
      <!-- Informações -->
      <div class="charges-card">
        <h3 style="margin-bottom: 1.5rem;">Informações da Empresa</h3>
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.5rem;">
          <div>
            <label style="font-size: 0.875rem; color: var(--text-secondary); font-weight: 600;">PLANO</label>
            <p style="margin-top: 0.5rem;"><span class="status-badge ${company.plan}">${(company.plan || 'basic').toUpperCase()}</span></p>
          </div>
          <div>
            <label style="font-size: 0.875rem; color: var(--text-secondary); font-weight: 600;">STATUS</label>
            <p style="margin-top: 0.5rem;"><span class="status-badge ${company.is_active ? 'paid' : 'overdue'}">${company.is_active ? 'ATIVO' : 'SUSPENSO'}</span></p>
          </div>
          <div>
            <label style="font-size: 0.875rem; color: var(--text-secondary); font-weight: 600;">CRIADA EM</label>
            <p style="margin-top: 0.5rem; color: var(--text-primary);">${new Date(company.created_at).toLocaleDateString('pt-BR')}</p>
          </div>
          <div>
            <label style="font-size: 0.875rem; color: var(--text-secondary); font-weight: 600;">ÚLTIMA ATUALIZAÇÃO</label>
            <p style="margin-top: 0.5rem; color: var(--text-primary);">${new Date(company.updated_at).toLocaleDateString('pt-BR')}</p>
          </div>
        </div>
      </div>
      
      <!-- Usuários -->
      <div class="charges-card">
        <h3 style="margin-bottom: 1.5rem;">Usuários da Empresa</h3>
        <div class="charges-table-wrapper">
          <table class="charges-table">
            <thead>
              <tr><th>NOME</th><th>EMAIL</th><th>CARGO</th><th>STATUS</th></tr>
            </thead>
            <tbody>
              ${await renderUsers(companyId)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
}

async function getCompanyDetails(id) {
  try {
    const { data } = await supabase.from('companies').select('*').eq('id', id).single();
    return data;
  } catch (e) {
    return null;
  }
}

async function getCompanyStats(id) {
  const { count: users } = await supabase.from('team_members').select('*', { count: 'exact', head: true }).eq('company_id', id);
  const { count: leads } = await supabase.from('leads_pipeline').select('*', { count: 'exact', head: true }).eq('company_id', id);
  const { count: contracts } = await supabase.from('contracts').select('*', { count: 'exact', head: true }).eq('company_id', id);
  const { data: trans } = await supabase.from('transactions').select('amount').eq('company_id', id).eq('type', 'income');
  const revenue = (trans || []).reduce((sum, t) => sum + (t.amount || 0), 0);
  return { users: users || 0, leads: leads || 0, contracts: contracts || 0, revenue };
}

async function renderUsers(companyId) {
  const { data } = await supabase.from('team_members').select('*').eq('company_id', companyId).order('full_name');
  if (!data || data.length === 0) return '<tr><td colspan="4" class="empty-charges"><p>Sem usuários</p></td></tr>';
  return data.map(u => `
    <tr>
      <td><strong>${u.full_name || u.email}</strong></td>
      <td>${u.email}</td>
      <td><span class="status-badge ${u.is_owner ? 'enterprise' : u.role}">${u.is_owner ? 'OWNER' : (u.role || 'member').toUpperCase()}</span></td>
      <td><span class="status-badge ${u.is_active ? 'paid' : 'overdue'}">${u.is_active ? 'ATIVO' : 'INATIVO'}</span></td>
    </tr>
  `).join('');
}

window.AdminCompanyDetails = {
  async impersonate(companyId) {
    if (!confirm('Impersonar esta empresa?')) return;
    try {
      const { data: owners } = await supabase.from('team_members').select('*').eq('company_id', companyId).eq('is_owner', true).limit(1);
      if (!owners?.[0]) { alert('Sem owner!'); return; }
      const { data: company } = await supabase.from('companies').select('*').eq('id', companyId).single();
      sessionStorage.setItem('beto_super_admin', JSON.stringify({ email: 'social.queirozz@gmail.com', timestamp: Date.now() }));
      localStorage.setItem('beto_user', JSON.stringify({ ...owners[0], company, isImpersonating: true }));
      window.location.hash = '#/';
      window.location.reload();
    } catch (e) {
      alert('Erro');
    }
  }
};
