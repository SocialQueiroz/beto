// =====================================================
// BETO - ADMIN COMPANY EDIT
// Editar empresa
// =====================================================

import { supabase } from '../../lib/supabase.js';

export async function renderAdminCompanyEdit(companyId) {
  const container = document.getElementById('page-container');
  const company = await getCompany(companyId);
  
  if (!company) {
    container.innerHTML = '<div class="finance-page"><p>Empresa não encontrada</p></div>';
    return;
  }
  
  container.innerHTML = `
    <div class="finance-page">
      <div class="finance-header">
        <h1 class="finance-title"><i data-lucide="edit-2"></i> Editar Empresa</h1>
        <button class="btn-secondary" onclick="window.location.hash='#/admin/companies/${companyId}'">Cancelar</button>
      </div>
      
      <div class="charges-card">
        <form id="edit-company-form" style="max-width: 600px;">
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Nome da Empresa</label>
            <input type="text" id="name" value="${company.name}" required style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Slug</label>
            <input type="text" id="slug" value="${company.slug}" required style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Plano</label>
            <select id="plan" style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
              <option value="basic" ${company.plan === 'basic' ? 'selected' : ''}>Basic - R$ 47/mês</option>
              <option value="growth" ${company.plan === 'growth' ? 'selected' : ''}>Growth - R$ 147/mês</option>
              <option value="pro" ${company.plan === 'pro' ? 'selected' : ''}>Pro - R$ 297/mês</option>
              <option value="enterprise" ${company.plan === 'enterprise' ? 'selected' : ''}>Enterprise - R$ 597/mês</option>
            </select>
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
              <input type="checkbox" id="is_active" ${company.is_active ? 'checked' : ''}>
              <span>Empresa Ativa</span>
            </label>
          </div>
          
          <div style="display: flex; gap: 1rem;">
            <button type="submit" class="btn-primary">Salvar Alterações</button>
            <button type="button" class="btn-danger" onclick="AdminCompanyEdit.deleteCompany('${companyId}')">Excluir Empresa</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
  
  document.getElementById('edit-company-form').addEventListener('submit', (e) => {
    e.preventDefault();
    AdminCompanyEdit.save(companyId);
  });
}

async function getCompany(id) {
  try {
    const { data } = await supabase.from('companies').select('*').eq('id', id).single();
    return data;
  } catch (e) {
    return null;
  }
}

window.AdminCompanyEdit = {
  async save(id) {
    const data = {
      name: document.getElementById('name').value,
      slug: document.getElementById('slug').value,
      plan: document.getElementById('plan').value,
      is_active: document.getElementById('is_active').checked
    };
    
    try {
      const { error } = await supabase.from('companies').update(data).eq('id', id);
      if (error) throw error;
      alert('Empresa atualizada!');
      window.location.hash = `#/admin/companies/${id}`;
    } catch (e) {
      alert('Erro: ' + e.message);
    }
  },
  
  async deleteCompany(id) {
    if (!confirm('ATENÇÃO: Isso irá marcar a empresa como excluída. Continuar?')) return;
    try {
      const { error } = await supabase.from('companies').update({ is_deleted: true }).eq('id', id);
      if (error) throw error;
      alert('Empresa excluída!');
      window.location.hash = '#/admin/companies';
    } catch (e) {
      alert('Erro: ' + e.message);
    }
  }
};
