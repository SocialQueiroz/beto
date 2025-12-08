// =====================================================
// BETO - ADMIN COMPANIES LIST
// Listagem completa de empresas
// =====================================================

import { supabase } from '../../lib/supabase.js';

let companiesData = [];
let filteredData = [];
let currentFilter = 'all';
let searchQuery = '';

export async function renderAdminCompanies() {
  const container = document.getElementById('page-container');
  
  // Buscar dados
  companiesData = await getAllCompanies();
  filteredData = companiesData;
  
  container.innerHTML = `
    <div class="finance-page">
      <!-- Header -->
      <div class="finance-header">
        <div>
          <h1 class="finance-title">
            <i data-lucide="building-2"></i>
            Empresas
          </h1>
          <p style="color: var(--text-secondary); margin-top: 0.5rem;">
            Gerencie todas as empresas do sistema
          </p>
        </div>
        <button class="btn-primary" onclick="window.location.hash='#/admin/companies/new'">
          <i data-lucide="plus-circle"></i>
          Nova Empresa
        </button>
      </div>
      
      <!-- Filtros e Busca -->
      <div class="charges-card" style="margin-bottom: 1.5rem;">
        <div class="charges-header">
          <input 
            type="text" 
            id="search-companies" 
            placeholder="🔍 Buscar empresa..."
            style="flex: 1; max-width: 400px; padding: 0.75rem 1rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px; font-size: 0.875rem;"
          >
          <div class="charges-filters">
            <button class="filter-btn active" data-filter="all">Todas (${companiesData.length})</button>
            <button class="filter-btn" data-filter="active">Ativas (${companiesData.filter(c => c.is_active).length})</button>
            <button class="filter-btn" data-filter="suspended">Suspensas (${companiesData.filter(c => !c.is_active).length})</button>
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
              ${await renderCompaniesRows()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  
  // Re-criar ícones
  if (window.lucide) {
    window.lucide.createIcons();
  }
  
  // Event listeners
  setupEventListeners();
}

async function getAllCompanies() {
  try {
    const { data } = await supabase
      .from('companies')
      .select(`
        *,
        team_members:team_members(count),
        leads:leads_pipeline(count)
      `)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });
    
    return data || [];
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
}

async function renderCompaniesRows() {
  if (filteredData.length === 0) {
    return `
      <tr>
        <td colspan="7" class="empty-charges">
          <i data-lucide="inbox"></i>
          <p>Nenhuma empresa encontrada</p>
          ${searchQuery || currentFilter !== 'all' ? 
            '<button class="btn-secondary" onclick="AdminCompanies.clearFilters()">Limpar Filtros</button>' :
            '<button class="btn-primary" onclick="window.location.hash=\'#/admin/companies/new\'">Criar Primeira Empresa</button>'
          }
        </td>
      </tr>
    `;
  }
  
  return filteredData.map(c => {
    const createdDate = new Date(c.created_at).toLocaleDateString('pt-BR');
    const usersCount = c.team_members?.[0]?.count || 0;
    const leadsCount = c.leads?.[0]?.count || 0;
    
    return `
      <tr>
        <td>
          <div class="customer-info">
            <strong>${c.name}</strong>
            <small>/${c.slug}</small>
          </div>
        </td>
        <td><span class="status-badge ${c.plan || 'basic'}">${(c.plan || 'basic').toUpperCase()}</span></td>
        <td>${usersCount}</td>
        <td>${leadsCount}</td>
        <td><span class="status-badge ${c.is_active ? 'paid' : 'overdue'}">${c.is_active ? 'ATIVO' : 'SUSPENSO'}</span></td>
        <td>${createdDate}</td>
        <td>
          <div class="actions-cell">
            <button class="action-btn" onclick="AdminCompanies.viewCompany('${c.id}')" title="Ver detalhes">
              <i data-lucide="eye"></i>
            </button>
            <button class="action-btn" onclick="AdminCompanies.editCompany('${c.id}')" title="Editar">
              <i data-lucide="edit-2"></i>
            </button>
            <button class="action-btn" onclick="AdminCompanies.impersonate('${c.id}')" title="Impersonar">
              <i data-lucide="user-check"></i>
            </button>
            ${!c.is_active ? 
              `<button class="action-btn" onclick="AdminCompanies.toggleStatus('${c.id}', true)" title="Reativar" style="color: #10b981;">
                <i data-lucide="check-circle"></i>
              </button>` :
              `<button class="action-btn" onclick="AdminCompanies.toggleStatus('${c.id}', false)" title="Suspender" style="color: #ef4444;">
                <i data-lucide="x-circle"></i>
              </button>`
            }
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function setupEventListeners() {
  // Busca
  const searchInput = document.getElementById('search-companies');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase();
      applyFilters();
    });
  }
  
  // Filtros
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentFilter = this.dataset.filter;
      applyFilters();
    });
  });
}

function applyFilters() {
  filteredData = companiesData;
  
  // Filtro de status
  if (currentFilter === 'active') {
    filteredData = filteredData.filter(c => c.is_active);
  } else if (currentFilter === 'suspended') {
    filteredData = filteredData.filter(c => !c.is_active);
  }
  
  // Busca
  if (searchQuery) {
    filteredData = filteredData.filter(c => 
      c.name.toLowerCase().includes(searchQuery) ||
      c.slug.toLowerCase().includes(searchQuery)
    );
  }
  
  updateTable();
}

async function updateTable() {
  const tbody = document.getElementById('companies-tbody');
  if (tbody) {
    tbody.innerHTML = await renderCompaniesRows();
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }
}

// Funções globais
window.AdminCompanies = {
  viewCompany(id) {
    window.location.hash = `#/admin/companies/${id}`;
  },
  
  editCompany(id) {
    window.location.hash = `#/admin/companies/${id}/edit`;
  },
  
  async impersonate(companyId) {
    if (!confirm('Deseja impersonar esta empresa?')) return;
    
    try {
      const { data: owners } = await supabase
        .from('team_members')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_owner', true)
        .limit(1);
      
      if (!owners || owners.length === 0) {
        alert('Empresa não tem usuário owner!');
        return;
      }
      
      const owner = owners[0];
      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', companyId)
        .single();
      
      // Salvar sessão de super admin
      sessionStorage.setItem('beto_super_admin', JSON.stringify({
        email: 'social.queirozz@gmail.com',
        timestamp: Date.now()
      }));
      
      // Logar como owner
      localStorage.setItem('beto_user', JSON.stringify({
        ...owner,
        company,
        isImpersonating: true
      }));
      
      window.location.hash = '#/';
      window.location.reload();
    } catch (error) {
      console.error('Error:', error);
      alert('Erro ao impersonar');
    }
  },
  
  async toggleStatus(companyId, activate) {
    const action = activate ? 'reativar' : 'suspender';
    if (!confirm(`Deseja ${action} esta empresa?`)) return;
    
    try {
      const { error } = await supabase
        .from('companies')
        .update({ is_active: activate })
        .eq('id', companyId);
      
      if (error) throw error;
      
      // Atualizar dados
      companiesData = await getAllCompanies();
      applyFilters();
      
      alert(`Empresa ${activate ? 'reativada' : 'suspensa'} com sucesso!`);
    } catch (error) {
      console.error('Error:', error);
      alert('Erro ao atualizar status');
    }
  },
  
  clearFilters() {
    searchQuery = '';
    currentFilter = 'all';
    document.getElementById('search-companies').value = '';
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-filter="all"]').classList.add('active');
    applyFilters();
  }
};
