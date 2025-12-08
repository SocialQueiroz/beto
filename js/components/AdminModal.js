// =====================================================
// BETO - ADMIN MODAL COMPONENT
// Modal profissional para admin
// =====================================================

import { supabase } from '../lib/supabase.js';

export function renderAdminModal(type, data = null) {
  const modalId = 'admin-modal';
  
  if (type === 'view') {
    return renderViewModal(data);
  } else if (type === 'edit') {
    return renderEditModal(data);
  } else if (type === 'new') {
    return renderNewModal();
  }
}

function renderViewModal(company) {
  return `
    <div class="modal-overlay" id="admin-modal">
      <div class="modal-container" style="max-width: 800px;">
        <div class="modal-header">
          <h2 style="color: var(--text-primary); margin: 0; font-size: 1.5rem; font-weight: 700;">${company.name}</h2>
          <button class="modal-close-btn" onclick="AdminModal.close()">
            <i data-lucide="x" style="width: 24px; height: 24px;"></i>
          </button>
        </div>

        <div class="modal-content">
          <div style="display: flex; gap: 0.75rem; margin-bottom: 1.5rem;">
            <span class="status-badge ${company.plan || 'basic'}">${(company.plan || 'basic').toUpperCase()}</span>
            <span style="color: var(--text-secondary); font-size: 0.875rem;">Criada em ${new Date(company.created_at).toLocaleDateString('pt-BR')}</span>
          </div>
          
          <div class="modal-details-grid">
            <div class="modal-field">
              <label class="modal-field-label">Empresa</label>
              <div class="modal-field-value">
                <i data-lucide="building-2"></i>
                <span>${company.name}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Slug</label>
              <div class="modal-field-value">
                <i data-lucide="link"></i>
                <span>/${company.slug}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Plano</label>
              <div class="modal-field-value">
                <span class="status-badge ${company.plan || 'basic'}">${(company.plan || 'basic').toUpperCase()}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Status</label>
              <div class="modal-field-value">
                <span class="status-badge ${company.is_active ? 'paid' : 'overdue'}">${company.is_active ? 'ATIVO' : 'SUSPENSO'}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Criada em</label>
              <div class="modal-field-value">
                <i data-lucide="calendar"></i>
                <span>${new Date(company.created_at).toLocaleString('pt-BR')}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Atualizada em</label>
              <div class="modal-field-value">
                <i data-lucide="clock"></i>
                <span>${new Date(company.updated_at).toLocaleString('pt-BR')}</span>
              </div>
            </div>
          </div>

          <div style="margin-top: 2rem; display: flex; gap: 0.75rem; justify-content: flex-end;">
            <button class="btn-secondary" onclick="AdminModal.close()">Fechar</button>
            <button class="btn-primary" onclick="AdminModal.openEdit('${company.id}')">
              <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
              Editar
            </button>
            <button class="btn-primary" onclick="AdminModal.impersonate('${company.id}')">
              <i data-lucide="user-check" style="width: 16px; height: 16px;"></i>
              Impersonar
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderEditModal(company) {
  return `
    <div class="modal-overlay" id="admin-modal">
      <div class="modal-container" style="max-width: 700px;">
        <div class="modal-header">
          <h2 style="color: var(--text-primary); margin: 0; font-size: 1.5rem; font-weight: 700;">Editar: ${company.name}</h2>
          <button class="modal-close-btn" onclick="AdminModal.close()">
            <i data-lucide="x" style="width: 24px; height: 24px;"></i>
          </button>
        </div>

        <div class="modal-content">
          <form id="edit-company-form" onsubmit="event.preventDefault(); AdminModal.saveEdit('${company.id}');">
            
            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Nome da Empresa</label>
              <input 
                type="text" 
                id="edit_name" 
                value="${company.name}" 
                required 
                class="modal-input"
                placeholder="Nome da empresa"
              >
            </div>

            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Slug</label>
              <input 
                type="text" 
                id="edit_slug" 
                value="${company.slug}" 
                required 
                class="modal-input"
                placeholder="slug-da-empresa"
              >
              <small style="color: var(--text-muted); font-size: 0.75rem; margin-top: 0.25rem; display: block;">Apenas letras minúsculas, números e hífen</small>
            </div>

            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Plano</label>
              <select id="edit_plan" class="modal-input">
                <option value="basic" ${company.plan === 'basic' ? 'selected' : ''}>Basic - R$ 47/mês</option>
                <option value="growth" ${company.plan === 'growth' ? 'selected' : ''}>Growth - R$ 147/mês</option>
                <option value="pro" ${company.plan === 'pro' ? 'selected' : ''}>Pro - R$ 297/mês</option>
                <option value="enterprise" ${company.plan === 'enterprise' ? 'selected' : ''}>Enterprise - R$ 597/mês</option>
              </select>
            </div>

            <div class="modal-field" style="margin-bottom: 2rem;">
              <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <input type="checkbox" id="edit_is_active" ${company.is_active ? 'checked' : ''} style="width: 18px; height: 18px;">
                <span style="color: var(--text-primary); font-weight: 500;">Empresa Ativa</span>
              </label>
            </div>

            <div style="display: flex; gap: 0.75rem; justify-content: flex-end;">
              <button type="button" class="btn-secondary" onclick="AdminModal.close()">Cancelar</button>
              <button type="submit" class="btn-primary">
                <i data-lucide="check" style="width: 16px; height: 16px;"></i>
                Salvar Alterações
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderNewModal() {
  return `
    <div class="modal-overlay" id="admin-modal">
      <div class="modal-container" style="max-width: 700px;">
        <div class="modal-header">
          <h2 style="color: var(--text-primary); margin: 0; font-size: 1.5rem; font-weight: 700;">Nova Empresa</h2>
          <button class="modal-close-btn" onclick="AdminModal.close()">
            <i data-lucide="x" style="width: 24px; height: 24px;"></i>
          </button>
        </div>

        <div class="modal-content">
          <form id="new-company-form" onsubmit="event.preventDefault(); AdminModal.saveNew();">
            
            <h3 style="font-size: 1rem; font-weight: 700; color: var(--accent-primary); margin-bottom: 1rem; text-transform: uppercase; letter-spacing: 0.05em;">Dados da Empresa</h3>
            
            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Nome da Empresa</label>
              <input 
                type="text" 
                id="new_name" 
                required 
                class="modal-input"
                placeholder="Digite o nome da empresa"
              >
            </div>

            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Slug (URL)</label>
              <input 
                type="text" 
                id="new_slug" 
                required 
                class="modal-input"
                placeholder="slug-da-empresa"
              >
              <small style="color: var(--text-muted); font-size: 0.75rem; margin-top: 0.25rem; display: block;">Apenas letras minúsculas, números e hífen</small>
            </div>

            <div class="modal-field" style="margin-bottom: 2rem;">
              <label class="modal-field-label">Plano</label>
              <select id="new_plan" class="modal-input">
                <option value="basic">Basic - R$ 47/mês</option>
                <option value="growth">Growth - R$ 147/mês</option>
                <option value="pro">Pro - R$ 297/mês</option>
                <option value="enterprise">Enterprise - R$ 597/mês</option>
              </select>
            </div>

            <h3 style="font-size: 1rem; font-weight: 700; color: var(--accent-primary); margin-bottom: 1rem; text-transform: uppercase; letter-spacing: 0.05em;">Primeiro Usuário (Owner)</h3>

            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Nome Completo</label>
              <input 
                type="text" 
                id="new_user_name" 
                required 
                class="modal-input"
                placeholder="Nome do responsável"
              >
            </div>

            <div class="modal-field" style="margin-bottom: 1.25rem;">
              <label class="modal-field-label">Email</label>
              <input 
                type="email" 
                id="new_user_email" 
                required 
                class="modal-input"
                placeholder="email@empresa.com"
              >
            </div>

            <div class="modal-field" style="margin-bottom: 2rem;">
              <label class="modal-field-label">Senha</label>
              <input 
                type="password" 
                id="new_user_password" 
                required 
                minlength="6" 
                class="modal-input"
                placeholder="Mínimo 6 caracteres"
              >
            </div>

            <div style="display: flex; gap: 0.75rem; justify-content: flex-end;">
              <button type="button" class="btn-secondary" onclick="AdminModal.close()">Cancelar</button>
              <button type="submit" class="btn-primary">
                <i data-lucide="plus-circle" style="width: 16px; height: 16px;"></i>
                Criar Empresa
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

// Funções globais
window.AdminModal = {
  close() {
    const modal = document.getElementById('admin-modal');
    if (modal) modal.remove();
  },
  
  async openEdit(companyId) {
    const { data: company } = await supabase.from('companies').select('*').eq('id', companyId).single();
    AdminModal.close();
    document.body.insertAdjacentHTML('beforeend', renderAdminModal('edit', company));
    if (window.lucide) window.lucide.createIcons();
  },
  
  async impersonate(companyId) {
    if (!confirm('Deseja impersonar esta empresa?')) return;
    
    try {
      const { data: owners } = await supabase.from('team_members').select('*').eq('company_id', companyId).eq('is_owner', true).limit(1);
      if (!owners?.[0]) { alert('Empresa sem owner!'); return; }
      
      const { data: company } = await supabase.from('companies').select('*').eq('id', companyId).single();
      
      sessionStorage.setItem('beto_super_admin', JSON.stringify({ email: 'social.queirozz@gmail.com', timestamp: Date.now() }));
      localStorage.setItem('beto_user', JSON.stringify({ ...owners[0], company, isImpersonating: true }));
      
      window.location.hash = '#/';
      window.location.reload();
    } catch (error) {
      console.error(error);
      alert('Erro ao impersonar');
    }
  },
  
  async saveEdit(id) {
    const data = {
      name: document.getElementById('edit_name').value,
      slug: document.getElementById('edit_slug').value,
      plan: document.getElementById('edit_plan').value,
      is_active: document.getElementById('edit_is_active').checked
    };
    
    try {
      await supabase.from('companies').update(data).eq('id', id);
      alert('✅ Empresa atualizada com sucesso!');
      AdminModal.close();
      if (window.AdminDashboard?.refresh) window.AdminDashboard.refresh();
    } catch (error) {
      alert('❌ Erro: ' + error.message);
    }
  },
  
  async saveNew() {
    const companyData = {
      name: document.getElementById('new_name').value,
      slug: document.getElementById('new_slug').value,
      plan: document.getElementById('new_plan').value,
      is_active: true,
      is_deleted: false
    };
    
    const userData = {
      full_name: document.getElementById('new_user_name').value,
      email: document.getElementById('new_user_email').value,
      password_hash: document.getElementById('new_user_password').value,
      is_owner: true,
      is_active: true,
      role: 'admin'
    };
    
    try {
      const { data: company, error: companyError } = await supabase.from('companies').insert([companyData]).select().single();
      if (companyError) throw companyError;
      
      const { error: userError } = await supabase.from('team_members').insert([{ ...userData, company_id: company.id }]);
      if (userError) throw userError;
      
      alert('✅ Empresa criada com sucesso!');
      AdminModal.close();
      if (window.AdminDashboard?.refresh) window.AdminDashboard.refresh();
    } catch (error) {
      alert('❌ Erro: ' + error.message);
    }
  }
};

// Auto-gerar slug ao digitar nome
document.addEventListener('input', (e) => {
  if (e.target.id === 'new_name') {
    const slug = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const slugInput = document.getElementById('new_slug');
    if (slugInput && !slugInput.value) slugInput.value = slug;
  }
});
