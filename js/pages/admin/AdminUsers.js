// =====================================================
// BETO - ADMIN USERS
// Lista de todos os usuários
// =====================================================

import { supabase } from '../../lib/supabase.js';

let usersData = [];

export async function renderAdminUsers() {
  const container = document.getElementById('page-container');
  usersData = await getAllUsers();
  
  container.innerHTML = `
    <div class="finance-page">
      <div class="finance-header">
        <h1 class="finance-title"><i data-lucide="users"></i> Usuários</h1>
      </div>
      
      <div class="charges-card">
        <div class="charges-table-wrapper">
          <table class="charges-table">
            <thead>
              <tr>
                <th>NOME</th>
                <th>EMAIL</th>
                <th>EMPRESA</th>
                <th>CARGO</th>
                <th>STATUS</th>
                <th>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              ${renderUsersTable()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
}

async function getAllUsers() {
  try {
    const { data } = await supabase
      .from('team_members')
      .select(`
        *,
        company:companies(name, slug)
      `)
      .order('created_at', { ascending: false });
    return data || [];
  } catch (e) {
    return [];
  }
}

function renderUsersTable() {
  if (usersData.length === 0) {
    return '<tr><td colspan="6" class="empty-charges"><p>Nenhum usuário encontrado</p></td></tr>';
  }
  
  return usersData.map(u => `
    <tr>
      <td><strong>${u.full_name || u.email}</strong></td>
      <td>${u.email}</td>
      <td>
        <div class="customer-info">
          <strong>${u.company?.name || 'Sem empresa'}</strong>
          <small>/${u.company?.slug || ''}</small>
        </div>
      </td>
      <td><span class="status-badge ${u.is_owner ? 'enterprise' : u.role}">${u.is_owner ? 'OWNER' : (u.role || 'member').toUpperCase()}</span></td>
      <td><span class="status-badge ${u.is_active ? 'paid' : 'overdue'}">${u.is_active ? 'ATIVO' : 'INATIVO'}</span></td>
      <td>
        <div class="actions-cell">
          <button class="action-btn" onclick="window.location.hash='#/admin/companies/${u.company_id}'" title="Ver empresa">
            <i data-lucide="building-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}
