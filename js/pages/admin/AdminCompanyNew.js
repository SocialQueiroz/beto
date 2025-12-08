// =====================================================
// BETO - ADMIN NEW COMPANY
// Criar nova empresa
// =====================================================

import { supabase } from '../../lib/supabase.js';

export async function renderAdminCompanyNew() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="finance-page">
      <div class="finance-header">
        <h1 class="finance-title"><i data-lucide="plus-circle"></i> Nova Empresa</h1>
        <button class="btn-secondary" onclick="window.location.hash='#/admin/companies'">Cancelar</button>
      </div>
      
      <div class="charges-card">
        <form id="new-company-form" style="max-width: 600px;">
          <h3 style="margin-bottom: 1.5rem;">Dados da Empresa</h3>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Nome da Empresa *</label>
            <input type="text" id="name" required style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Slug (URL) *</label>
            <input type="text" id="slug" required style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
            <small style="color: var(--text-secondary);">Apenas letras minúsculas, números e hífen</small>
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Plano</label>
            <select id="plan" style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
              <option value="basic">Basic - R$ 47/mês</option>
              <option value="growth">Growth - R$ 147/mês</option>
              <option value="pro">Pro - R$ 297/mês</option>
              <option value="enterprise">Enterprise - R$ 597/mês</option>
            </select>
          </div>
          
          <hr style="margin: 2rem 0; border: none; border-top: 1px solid rgba(139, 92, 246, 0.1);">
          
          <h3 style="margin-bottom: 1.5rem;">Primeiro Usuário (Owner)</h3>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Nome Completo *</label>
            <input type="text" id="user_name" required style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Email *</label>
            <input type="email" id="user_email" required style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
          </div>
          
          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-weight: 600; margin-bottom: 0.5rem;">Senha *</label>
            <input type="password" id="user_password" required minlength="6" style="width: 100%; padding: 0.75rem; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 8px;">
            <small style="color: var(--text-secondary);">Mínimo 6 caracteres</small>
          </div>
          
          <button type="submit" class="btn-primary" style="width: 100%;">Criar Empresa</button>
        </form>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
  
  // Auto-generate slug
  document.getElementById('name').addEventListener('input', (e) => {
    const slug = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    document.getElementById('slug').value = slug;
  });
  
  document.getElementById('new-company-form').addEventListener('submit', (e) => {
    e.preventDefault();
    AdminCompanyNew.create();
  });
}

window.AdminCompanyNew = {
  async create() {
    const companyData = {
      name: document.getElementById('name').value,
      slug: document.getElementById('slug').value,
      plan: document.getElementById('plan').value,
      is_active: true,
      is_deleted: false
    };
    
    const userData = {
      full_name: document.getElementById('user_name').value,
      email: document.getElementById('user_email').value,
      password_hash: document.getElementById('user_password').value,
      is_owner: true,
      is_active: true,
      role: 'admin'
    };
    
    try {
      // Criar empresa
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert([companyData])
        .select()
        .single();
      
      if (companyError) throw companyError;
      
      // Criar usuário
      const { error: userError } = await supabase
        .from('team_members')
        .insert([{ ...userData, company_id: company.id }]);
      
      if (userError) throw userError;
      
      alert('Empresa criada com sucesso!');
      window.location.hash = `#/admin/companies/${company.id}`;
      
    } catch (e) {
      console.error(e);
      alert('Erro ao criar empresa: ' + e.message);
    }
  }
};
