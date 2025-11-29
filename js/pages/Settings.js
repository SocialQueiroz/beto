import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

export async function renderSettings() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in settings-page">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="settings"></i>
            Configurações
          </h2>
          <p class="page-subtitle">Gerencie usuários, tags e importe dados para o sistema</p>
        </div>
      </div>

      <div class="settings-sections">
        <!-- Seção: Meu Perfil -->
        <div class="settings-section" id="profile-section">
          <div class="section-header">
            <div>
              <h3>👤 Meu Perfil</h3>
              <p class="section-subtitle">Configure suas informações pessoais e preferências</p>
            </div>
          </div>
          <div id="profile-content" class="profile-content">
            <div class="loader-container"><div class="spinner"></div></div>
          </div>
        </div>

        <!-- Seção: Import CSV -->
        <div class="settings-section" id="import-section">
          <div class="section-header">
            <div>
              <h3>📥 Importação de Leads (CSV)</h3>
              <p class="section-subtitle">Faça upload de um arquivo CSV para adicionar leads em massa</p>
            </div>
          </div>
          <div class="import-zone">
            <input type="file" id="csv-file-input" accept=".csv" style="display: none;">
            <button class="btn-upload" onclick="document.getElementById('csv-file-input').click()">
              <i data-lucide="upload"></i>
              Selecionar Arquivo CSV
            </button>
            <p class="import-hint">Formato esperado: nome, telefone, cidade, email, etc.</p>
            <div id="import-preview" style="display: none;"></div>
          </div>
        </div>

        <!-- Seção: Usuários -->
        <div class="settings-section" id="users-section">
          <div class="section-header">
            <div>
              <h3>👥 Membros da Equipe</h3>
              <p class="section-subtitle">Gerencie os membros que têm acesso ao sistema</p>
            </div>
            <button class="btn-primary" onclick="openNewUserModal()">
              <i data-lucide="user-plus"></i>
              Adicionar Usuário
            </button>
          </div>
          <div id="users-list" class="users-grid">
            <div class="loader-container"><div class="spinner"></div></div>
          </div>
        </div>

        <!-- Seção: Tags -->
        <div class="settings-section" id="tags-section">
          <div class="section-header">
            <div>
              <h3>🏷️ Tags de Leads</h3>
              <p class="section-subtitle">Categorize seus leads por tipo de cliente</p>
            </div>
            <button class="btn-primary" onclick="openNewTagModal()">
              <i data-lucide="plus-circle"></i>
              Nova Tag
            </button>
          </div>
          <div id="tags-list" class="tags-list">
            <div class="loader-container"><div class="spinner"></div></div>
          </div>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  loadProfile();
  loadUsers();
  loadTags();
  initCSVImport();
}

// Carregar perfil do usuário logado
async function loadProfile() {
  const container = document.getElementById('profile-content');
  const currentUser = AuthService.getCurrentUser();
  
  if (!currentUser) {
    container.innerHTML = '<p class="error-state">Erro: usuário não autenticado</p>';
    return;
  }

  const initials = (currentUser.full_name || currentUser.email).substring(0, 2).toUpperCase();
  const roleLabels = {
    'admin': 'Administrador',
    'manager': 'Gerente',
    'member': 'Membro'
  };

  container.innerHTML = `
    <div class="profile-card">
      <div class="profile-avatar-section">
        ${currentUser.avatar_url 
          ? `<img src="${currentUser.avatar_url}" class="profile-avatar" id="current-avatar">` 
          : `<div class="profile-avatar-placeholder" id="current-avatar">${initials}</div>`
        }
        <button class="btn-secondary btn-sm" onclick="document.getElementById('avatar-upload').click()">
          <i data-lucide="camera"></i>
          Alterar Foto
        </button>
        ${currentUser.avatar_url ? `
          <button class="btn-secondary btn-sm btn-danger-outline" onclick="removeProfilePhoto()">
            <i data-lucide="trash-2"></i>
            Remover Foto
          </button>
        ` : ''}
        <input type="file" id="avatar-upload" accept="image/*" style="display: none;">
      </div>
      
      <div class="profile-form">
        <div class="form-row">
          <div class="form-group">
            <label>Nome Completo</label>
            <input type="text" id="profile-name" value="${currentUser.full_name || ''}" placeholder="Seu nome completo">
          </div>
          
          <div class="form-group">
            <label>E-mail</label>
            <input type="email" value="${currentUser.email}" disabled>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Cargo</label>
            <input type="text" value="${roleLabels[currentUser.role] || currentUser.role}" disabled>
          </div>
          
          <div class="form-group">
            <label>Status</label>
            <div class="status-badge ${currentUser.is_online ? 'online' : 'offline'}">
              ${currentUser.is_online ? '🟢 Online' : '⚫ Offline'}
            </div>
          </div>
        </div>

        <div class="profile-actions">
          <button class="btn-primary" onclick="saveProfile()">
            <i data-lucide="save"></i>
            Salvar Alterações
          </button>
          <button class="btn-secondary" onclick="openChangePasswordModal()">
            <i data-lucide="lock"></i>
            Alterar Senha
          </button>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  initAvatarUpload();
}

// Carregar usuários
async function loadUsers() {
  const container = document.getElementById('users-list');
  
  try {
    const { data: users, error } = await supabase
      .from('team_members')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    container.innerHTML = users.map(user => renderUserCard(user)).join('');
    lucide.createIcons();
  } catch (error) {
    container.innerHTML = `<div class="error-state">Erro ao carregar usuários</div>`;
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

// Carregar tags
async function loadTags() {
  const container = document.getElementById('tags-list');
  
  try {
    const { data: tags, error } = await supabase
      .from('tags')
      .select('*')
      .order('name');

    if (error) throw error;

    container.innerHTML = tags.map(tag => renderTagItem(tag)).join('');
    lucide.createIcons();
  } catch (error) {
    container.innerHTML = `<div class="error-state">Erro ao carregar tags</div>`;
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

// Import CSV
function initCSVImport() {
  const fileInput = document.getElementById('csv-file-input');
  
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const preview = document.getElementById('import-preview');
    preview.style.display = 'block';
    preview.innerHTML = '<div class="loader-container"><div class="spinner"></div><p>Processando CSV...</p></div>';

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const data = results.data;
        preview.innerHTML = `
          <div class="import-summary">
            <h4>✅ ${data.length} leads encontrados</h4>
            <p>Selecione uma tag para aplicar a todos os leads:</p>
            <select id="import-tag-select">
              <option value="">Sem tag</option>
            </select>
            <button class="btn-primary" onclick="confirmImport(${JSON.stringify(data).replace(/"/g, '&quot;')})">
              Importar Agora
            </button>
          </div>
        `;

        // Load tags for selection
        const { data: tags } = await supabase.from('tags').select('*');
        const tagSelect = document.getElementById('import-tag-select');
        tags.forEach(tag => {
          const option = document.createElement('option');
          option.value = tag.id;
          option.textContent = tag.name;
          tagSelect.appendChild(option);
        });

        lucide.createIcons();
      },
      error: (error) => {
        preview.innerHTML = `<div class="error-state">❌ Erro ao processar arquivo: ${error.message}</div>`;
      }
    });
  });
}

window.confirmImport = async (leads) => {
  const tagId = document.getElementById('import-tag-select').value || null;
  const preview = document.getElementById('import-preview');

  try {
    preview.innerHTML = '<div class="loader-container"><div class="spinner"></div><p>Importando...</p></div>';

    const leadsToInsert = leads.map(lead => ({
      mtc_id: `MTC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: lead.nome || lead.title || 'Sem título',
      city: lead.cidade || lead.city || null,
      phone: lead.telefone || lead.phone || null,
      emails: lead.email ? JSON.stringify([lead.email]) : '[]',
      tag_id: tagId,
      status_contato: 'NÃO CONTATADO',
      temperatura_lead: 'COLD'
    }));

    const { error } = await supabase.from('leads_pipeline').insert(leadsToInsert);

    if (error) throw error;

    preview.innerHTML = `<div class="success-state">✅ ${leads.length} leads importados com sucesso!</div>`;
    setTimeout(() => {
      preview.style.display = 'none';
      document.getElementById('csv-file-input').value = '';
    }, 3000);
  } catch (error) {
    preview.innerHTML = `<div class="error-state">❌ Erro ao importar: ${error.message}</div>`;
  }
};

// Modals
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
      loadUsers();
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
      loadTags();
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
    loadTags();
  } catch (error) {
    alert('❌ ' + error.message);
  }
};

// Profile Management Functions
function initAvatarUpload() {
  const input = document.getElementById('avatar-upload');
  if (!input) return;

  input.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      alert('❌ Por favor, selecione uma imagem válida');
      return;
    }

    // Validar tamanho (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      alert('❌ A imagem deve ter no máximo 2MB');
      return;
    }

    // Preview da imagem
    const reader = new FileReader();
    reader.onload = (e) => {
      const avatarElement = document.getElementById('current-avatar');
      if (avatarElement.tagName === 'IMG') {
        avatarElement.src = e.target.result;
      } else {
        // Substituir placeholder por img
        const img = document.createElement('img');
        img.src = e.target.result;
        img.className = 'profile-avatar';
        img.id = 'current-avatar';
        avatarElement.parentNode.replaceChild(img, avatarElement);
      }
    };
    reader.readAsDataURL(file);

    // Aqui você poderia fazer upload para um servidor de imagens (Cloudinary, S3, etc.)
    // Por enquanto, salvamos apenas a data URL no banco
    const dataUrl = await fileToDataUrl(file);
    window.pendingAvatarUrl = dataUrl;
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

window.saveProfile = async () => {
  const currentUser = AuthService.getCurrentUser();
  const newName = document.getElementById('profile-name').value.trim();

  if (!newName) {
    alert('❌ Por favor, preencha seu nome');
    return;
  }

  try {
    const updateData = {
      full_name: newName
    };

    // Se houver avatar pendente, adiciona
    if (window.pendingAvatarUrl) {
      updateData.avatar_url = window.pendingAvatarUrl;
    }

    const { data, error } = await supabase
      .from('team_members')
      .update(updateData)
      .eq('id', currentUser.id)
      .select()
      .single();

    if (error) throw error;

    // Atualizar localStorage
    AuthService.setCurrentUser(data);
    delete window.pendingAvatarUrl;

    alert('✅ Perfil atualizado com sucesso!');
    loadProfile();
    
    // Atualizar sidebar se necessário
    if (window.location.hash !== '#/settings') {
      window.location.reload();
    }
  } catch (error) {
    alert('❌ Erro ao salvar perfil: ' + error.message);
  }
};

window.openChangePasswordModal = () => {
  const currentUser = AuthService.getCurrentUser();
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card">
      <div class="modal-header">
        <h3>Alterar Senha</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">
          <i data-lucide="x"></i>
        </button>
      </div>

      <form id="change-password-form">
        <div class="form-group">
          <label>Senha Atual</label>
          <input type="password" id="current-password" placeholder="Digite sua senha atual" required />
        </div>

        <div class="form-group">
          <label>Nova Senha</label>
          <input type="password" id="new-password" placeholder="Mínimo 8 caracteres" required minlength="8" />
        </div>

        <div class="form-group">
          <label>Confirmar Nova Senha</label>
          <input type="password" id="confirm-new-password" placeholder="Repita a nova senha" required />
        </div>

        <button type="submit" class="btn-primary btn-block">Atualizar Senha</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();

  document.getElementById('change-password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-new-password').value;

    if (newPassword !== confirmPassword) {
      alert('❌ As senhas não coincidem');
      return;
    }

    if (newPassword.length < 8) {
      alert('❌ A senha deve ter pelo menos 8 caracteres');
      return;
    }

    // Verificar senha atual (assumindo que a senha atual está no password_hash)
    if (currentPassword !== currentUser.password_hash && !currentUser.must_change_password) {
      alert('❌ Senha atual incorreta');
      return;
    }

    try {
      await AuthService.changePassword(currentUser.id, newPassword);
      alert('✅ Senha alterada com sucesso!');
      modal.remove();
    } catch (error) {
      alert('❌ Erro ao alterar senha: ' + error.message);
    }
  });
};

// Remover foto de perfil
window.removeProfilePhoto = async () => {
  if (!confirm('Deseja realmente remover sua foto de perfil?')) return;
  
  const currentUser = AuthService.getCurrentUser();
  
  try {
    const { error } = await supabase
      .from('team_members')
      .update({ avatar_url: null })
      .eq('id', currentUser.id);
    
    if (error) throw error;
    
    // Atualizar localStorage
    currentUser.avatar_url = null;
    AuthService.setCurrentUser(currentUser);
    
    alert('✅ Foto removida com sucesso!');
    loadProfile();
  } catch (error) {
    console.error('Error removing photo:', error);
    alert('❌ Erro ao remover foto');
  }
};
