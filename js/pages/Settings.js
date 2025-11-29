import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

export async function renderSettings() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in settings-page">
      <div class="settings-header">
        <h2>⚙️ Configurações</h2>
        <p>Gerencie usuários, tags e preferências do sistema</p>
      </div>

      <div class="settings-tabs">
        <button class="tab-btn active" data-tab="users">
          <i data-lucide="users"></i>
          Usuários
        </button>
        <button class="tab-btn" data-tab="tags">
          <i data-lucide="tag"></i>
          Tags
        </button>
      </div>

      <div id="settings-content" class="settings-content">
        <!-- Conteúdo será carregado aqui -->
      </div>
    </div>
  `;

  lucide.createIcons();
  initTabs();
  showUsersTab();
}

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const tab = btn.dataset.tab;
      if (tab === 'users') showUsersTab();
      if (tab === 'tags') showTagsTab();
    });
  });
}

async function showUsersTab() {
  const content = document.getElementById('settings-content');
  content.innerHTML = '<div class="loader-container"><div class="spinner"></div></div>';

  try {
    const { data: users, error } = await supabase
      .from('team_members')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    content.innerHTML = `
      <div class="settings-section">
        <div class="section-header">
          <h3>Membros da Equipe</h3>
          <button class="btn-primary" onclick="openNewUserModal()">
            <i data-lucide="user-plus"></i>
            Adicionar Usuário
          </button>
        </div>

        <div class="users-grid">
          ${users.map(user => renderUserCard(user)).join('')}
        </div>
      </div>
    `;

    lucide.createIcons();
  } catch (error) {
    content.innerHTML = `<div class="error-state">Erro ao carregar usuários</div>`;
  }
}

function renderUserCard(user) {
  const initials = (user.full_name || user.email).substring(0, 2).toUpperCase();
  const roleColors = {
    'admin': '#ef4444',
    'manager': '#f59e0b',
    'member': '#8b5cf6'
  };
  const roleLabels = {
    'admin': 'Administrador',
    'manager': 'Gerente',
    'member': 'Membro'
  };

  return `
    <div class="user-card-settings glass-card">
      ${user.avatar_url 
        ? `<img src="${user.avatar_url}" class="user-avatar-large">` 
        : `<div class="user-avatar-placeholder-large">${initials}</div>`
      }
      <div class="user-info-settings">
        <h4>${user.full_name || user.email}</h4>
        <p>${user.email}</p>
        <span class="role-badge" style="background: ${roleColors[user.role]}20; color: ${roleColors[user.role]};">
          ${roleLabels[user.role]}
        </span>
      </div>
    </div>
  `;
}

async function showTagsTab() {
  const content = document.getElementById('settings-content');
  content.innerHTML = '<div class="loader-container"><div class="spinner"></div></div>';

  try {
    const { data: tags, error } = await supabase
      .from('tags')
      .select('*')
      .order('name');

    if (error) throw error;

    content.innerHTML = `
      <div class="settings-section">
        <div class="section-header">
          <h3>Tags de Leads</h3>
          <button class="btn-primary" onclick="openNewTagModal()">
            <i data-lucide="plus-circle"></i>
            Nova Tag
          </button>
        </div>

        <div class="tags-list">
          ${tags.map(tag => renderTagItem(tag)).join('')}
        </div>
      </div>
    `;

    lucide.createIcons();
  } catch (error) {
    content.innerHTML = `<div class="error-state">Erro ao carregar tags</div>`;
  }
}

function renderTagItem(tag) {
  return `
    <div class="tag-item">
      <div class="tag-color" style="background: ${tag.color};"></div>
      <span class="tag-name">${tag.name}</span>
      <button class="btn-icon" onclick="deleteTag('${tag.id}')">
        <i data-lucide="trash-2"></i>
      </button>
    </div>
  `;
}

// Funções globais
window.openNewUserModal = () => {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card">
      <div class="modal-header">
        <h3>Adicionar Novo Usuário</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">
          <i data-lucide="x"></i>
        </button>
      </div>

      <form id="new-user-form">
        <div class="form-group">
          <label>E-mail</label>
          <input type="email" id="user-email" placeholder="pessoa@exemplo.com" required />
        </div>

        <div class="form-group">
          <label>Nome Completo (Opcional)</label>
          <input type="text" id="user-name" placeholder="João Silva" />
        </div>

        <div class="form-group">
          <label>Cargo</label>
          <select id="user-role">
            <option value="member">Membro</option>
            <option value="manager">Gerente</option>
            <option value="admin">Administrador</option>
          </select>
        </div>

        <p class="info-text">
          <i data-lucide="info"></i>
          A senha padrão será <strong>123456789</strong>. O usuário precisará alterá-la no primeiro login.
        </p>

        <button type="submit" class="btn-primary btn-block">Criar Usuário</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();

  document.getElementById('new-user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('user-email').value;
    const name = document.getElementById('user-name').value;
    const role = document.getElementById('user-role').value;

    try {
      await AuthService.createUser(email, name || null, role);
      alert('✅ Usuário criado com sucesso!');
      modal.remove();
      showUsersTab();
    } catch (error) {
      alert('❌ ' + error.message);
    }
  });
};

window.openNewTagModal = () => {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card">
      <div class="modal-header">
        <h3>Nova Tag</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">
          <i data-lucide="x"></i>
        </button>
      </div>

      <form id="new-tag-form">
        <div class="form-group">
          <label>Nome da Tag</label>
          <input type="text" id="tag-name" placeholder="Ex: Hospitais" required />
        </div>

        <div class="form-group">
          <label>Cor</label>
          <input type="color" id="tag-color" value="#8b5cf6" />
        </div>

        <button type="submit" class="btn-primary btn-block">Criar Tag</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();

  document.getElementById('new-tag-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('tag-name').value;
    const color = document.getElementById('tag-color').value;

    try {
      const { error } = await supabase
        .from('tags')
        .insert([{ name, color }]);

      if (error) throw error;
      
      alert('✅ Tag criada!');
      modal.remove();
      showTagsTab();
    } catch (error) {
      alert('❌ ' + error.message);
    }
  });
};

window.deleteTag = async (tagId) => {
  if (!confirm('Deseja realmente excluir esta tag?')) return;

  try {
    const { error } = await supabase
      .from('tags')
      .delete()
      .eq('id', tagId);

    if (error) throw error;
    
    alert('✅ Tag excluída!');
    showTagsTab();
  } catch (error) {
    alert('❌ ' + error.message);
  }
};
