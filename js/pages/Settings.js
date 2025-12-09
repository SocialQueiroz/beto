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

        <!-- Seção: Preferências do Usuário -->
        <div class="settings-section" id="preferences-section">
          <div class="section-header">
            <div>
              <h3>🎨 Preferências</h3>
              <p class="section-subtitle">Personalize sua experiência no BETO</p>
            </div>
          </div>
          <div id="preferences-content" class="preferences-grid">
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

        <!-- Seção: Beto AI Config -->
        <div class="settings-section" id="beto-config-section">
          <div class="section-header">
            <div>
              <h3>🤖 Configurações do Beto AI</h3>
              <p class="section-subtitle">Personalize como o Beto se comporta e interage</p>
            </div>
          </div>
          <div id="beto-config-content" class="beto-config-grid">
            <div class="loader-container"><div class="spinner"></div></div>
          </div>
        </div>

        <!-- Seção: Automações -->
        <div class="settings-section" id="automation-section">
          <div class="section-header">
            <div>
              <h3>⚡ Automações</h3>
              <p class="section-subtitle">Configure disparos automáticos e alertas</p>
            </div>
          </div>
          <div id="automation-content" class="automation-grid">
            <div class="loader-container"><div class="spinner"></div></div>
          </div>
        </div>
        
        <!-- Seção: Integrações -->
        <div class="settings-section" id="integrations-section">
          <div class="section-header">
            <div>
              <h3>🔗 Integrações</h3>
              <p class="section-subtitle">Conecte suas ferramentas favoritas</p>
            </div>
          </div>
          <div id="integrations-content" class="integrations-grid">
            <div class="loader-container"><div class="spinner"></div></div>
          </div>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  loadProfile();
  loadPreferences();
  loadUsers();
  loadTags();
  initCSVImport();
  loadBetoConfig();
  loadAutomationConfig();
  loadIntegrationsSection();
}


// Carregar preferências do usuário (temas, etc.)
async function loadPreferences() {
  const container = document.getElementById('preferences-content');
  
  // Buscar preferências salvas no localStorage ou user preferences
  const savedTheme = localStorage.getItem('beto-theme') || 'light';
  const savedDensity = localStorage.getItem('beto-density') || 'comfortable';
  const savedNotifications = localStorage.getItem('beto-notifications') !== 'false';
  const savedAnimations = localStorage.getItem('beto-animations') !== 'false';
  const savedSounds = localStorage.getItem('beto-sounds') === 'true';
  const savedLeadsPerPage = localStorage.getItem('beto-leads-per-page') || '25';
  
  container.innerHTML = `
    <div class="pref-card">
      <h4><i data-lucide="palette"></i> Tema</h4>
      <div class="theme-selector">
        <button class="theme-option ${savedTheme === 'light' ? 'active' : ''}" data-theme="light" onclick="setTheme('light')">
          <i data-lucide="sun"></i>
          <span>Claro</span>
        </button>
        <button class="theme-option ${savedTheme === 'dark' ? 'active' : ''}" data-theme="dark" onclick="setTheme('dark')">
          <i data-lucide="moon"></i>
          <span>Escuro</span>
        </button>
        <button class="theme-option ${savedTheme === 'purple' ? 'active' : ''}" data-theme="purple" onclick="setTheme('purple')">
          <i data-lucide="sparkles"></i>
          <span>Lilás</span>
        </button>
        <button class="theme-option ${savedTheme === 'blue' ? 'active' : ''}" data-theme="blue" onclick="setTheme('blue')">
          <i data-lucide="droplet"></i>
          <span>Azul</span>
        </button>
      </div>
    </div>

    <div class="pref-card">
      <h4><i data-lucide="layout"></i> Densidade</h4>
      <select id="pref-density" class="pref-select" onchange="setDensity(this.value)">
        <option value="compact" ${savedDensity === 'compact' ? 'selected' : ''}>Compacto</option>
        <option value="comfortable" ${savedDensity === 'comfortable' ? 'selected' : ''}>Confortável</option>
        <option value="spacious" ${savedDensity === 'spacious' ? 'selected' : ''}>Espaçoso</option>
      </select>
    </div>

    <div class="pref-card">
      <h4><i data-lucide="list"></i> Itens por Página</h4>
      <select id="pref-per-page" class="pref-select" onchange="setLeadsPerPage(this.value)">
        <option value="10" ${savedLeadsPerPage === '10' ? 'selected' : ''}>10</option>
        <option value="25" ${savedLeadsPerPage === '25' ? 'selected' : ''}>25</option>
        <option value="50" ${savedLeadsPerPage === '50' ? 'selected' : ''}>50</option>
        <option value="100" ${savedLeadsPerPage === '100' ? 'selected' : ''}>100</option>
      </select>
    </div>

    <div class="pref-card">
      <h4><i data-lucide="toggle-left"></i> Opções</h4>
      <div class="pref-toggles">
        <label class="pref-toggle">
          <input type="checkbox" id="pref-notifications" ${savedNotifications ? 'checked' : ''} onchange="togglePref('beto-notifications', this.checked)">
          <span>Notificações do navegador</span>
        </label>
        <label class="pref-toggle">
          <input type="checkbox" id="pref-animations" ${savedAnimations ? 'checked' : ''} onchange="togglePref('beto-animations', this.checked)">
          <span>Animações e transições</span>
        </label>
        <label class="pref-toggle">
          <input type="checkbox" id="pref-sounds" ${savedSounds ? 'checked' : ''} onchange="togglePref('beto-sounds', this.checked)">
          <span>Sons de notificação</span>
        </label>
      </div>
    </div>
  `;
  
  lucide.createIcons();
}

// Funções de preferências
window.setTheme = function(theme) {
  localStorage.setItem('beto-theme', theme);
  document.body.setAttribute('data-theme', theme);
  
  // Atualizar UI
  document.querySelectorAll('.theme-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
};

window.setDensity = function(density) {
  localStorage.setItem('beto-density', density);
  document.body.setAttribute('data-density', density);
};

window.setLeadsPerPage = function(count) {
  localStorage.setItem('beto-leads-per-page', count);
};

window.togglePref = function(key, value) {
  localStorage.setItem(key, value);
  
  if (key === 'beto-animations' && !value) {
    document.body.classList.add('no-animations');
  } else if (key === 'beto-animations') {
    document.body.classList.remove('no-animations');
  }
};

// Aplicar tema no load
(function() {
  const theme = localStorage.getItem('beto-theme') || 'light';
  const density = localStorage.getItem('beto-density') || 'comfortable';
  document.body.setAttribute('data-theme', theme);
  document.body.setAttribute('data-density', density);
})();


// Carregar configurações do Beto AI
async function loadBetoConfig() {
  const container = document.getElementById('beto-config-content');
  const user = AuthService.getCurrentUser();
  
  // Buscar configurações salvas
  const { data: company } = await supabase
    .from('companies')
    .select('dna, settings')
    .eq('id', user?.company?.id)
    .single();
  
  const settings = company?.settings || {};
  const dna = company?.dna || {};
  
  container.innerHTML = `
    <div class="config-card">
      <h4>🎭 Personalidade do Beto</h4>
      <div class="config-options">
        <label class="config-option">
          <input type="radio" name="beto-tone" value="friendly" ${settings.beto_tone !== 'formal' ? 'checked' : ''}>
          <span>Amigável e Informal</span>
        </label>
        <label class="config-option">
          <input type="radio" name="beto-tone" value="formal" ${settings.beto_tone === 'formal' ? 'checked' : ''}>
          <span>Profissional e Formal</span>
        </label>
      </div>
    </div>

    <div class="config-card">
      <h4>📊 Score Match Profile</h4>
      <p class="config-desc">${dna.interview_completed_at ? '✅ Configurado' : '⚠️ Não configurado'}</p>
      <button class="btn btn-secondary" onclick="window.location.hash = '#/beto'">
        ${dna.interview_completed_at ? 'Recalibrar' : 'Configurar'} com Beto
      </button>
    </div>

    <div class="config-card">
      <h4>🔔 Notificações do Beto</h4>
      <div class="config-toggles">
        <label class="toggle-item">
          <input type="checkbox" id="notify-hot-leads" ${settings.notify_hot_leads !== false ? 'checked' : ''}>
          <span>Alertar sobre leads quentes</span>
        </label>
        <label class="toggle-item">
          <input type="checkbox" id="notify-follow-up" ${settings.notify_follow_up !== false ? 'checked' : ''}>
          <span>Lembrar follow-ups pendentes</span>
        </label>
        <label class="toggle-item">
          <input type="checkbox" id="notify-daily-summary" ${settings.notify_daily_summary === true ? 'checked' : ''}>
          <span>Resumo diário de performance</span>
        </label>
      </div>
    </div>

    <div class="config-card">
      <h4>💬 Templates de Mensagem</h4>
      <textarea id="template-first-contact" class="config-textarea" placeholder="Template para primeiro contato...">${settings.template_first_contact || ''}</textarea>
      <small>Use {{nome}}, {{cidade}}, {{empresa}} como variáveis</small>
    </div>

    <div class="config-card full-width">
      <button class="btn btn-primary" onclick="saveBetoConfig()">
        <i data-lucide="save"></i>
        Salvar Configurações do Beto
      </button>
    </div>
  `;
  
  lucide.createIcons();
}

// Salvar configurações do Beto
window.saveBetoConfig = async function() {
  const user = AuthService.getCurrentUser();
  
  const settings = {
    beto_tone: document.querySelector('input[name="beto-tone"]:checked')?.value || 'friendly',
    notify_hot_leads: document.getElementById('notify-hot-leads')?.checked,
    notify_follow_up: document.getElementById('notify-follow-up')?.checked,
    notify_daily_summary: document.getElementById('notify-daily-summary')?.checked,
    template_first_contact: document.getElementById('template-first-contact')?.value
  };
  
  try {
    const { error } = await supabase
      .from('companies')
      .update({ settings })
      .eq('id', user?.company?.id);
    
    if (error) throw error;
    alert('Configurações salvas com sucesso!');
  } catch (error) {
    console.error('Erro ao salvar:', error);
    alert('Erro ao salvar configurações');
  }
};

// Carregar configurações de automação
async function loadAutomationConfig() {
  const container = document.getElementById('automation-content');
  const user = AuthService.getCurrentUser();
  
  const { data: company } = await supabase
    .from('companies')
    .select('settings')
    .eq('id', user?.company?.id)
    .single();
  
  const settings = company?.settings || {};
  
  container.innerHTML = `
    <div class="config-card">
      <h4>🚀 Disparo Top 15</h4>
      <p class="config-desc">Envia mensagens automáticas para os 15 leads mais bem avaliados diariamente</p>
      <label class="toggle-item">
        <input type="checkbox" id="auto-top15" ${settings.auto_top15 === true ? 'checked' : ''}>
        <span>Ativar disparo automático Top 15</span>
      </label>
      <div class="config-sub" style="margin-top: 1rem;">
        <label>Horário preferencial:</label>
        <select id="top15-time" class="config-select">
          <option value="auto" ${settings.top15_time === 'auto' ? 'selected' : ''}>Beto decide o melhor horário</option>
          <option value="09:00" ${settings.top15_time === '09:00' ? 'selected' : ''}>09:00</option>
          <option value="10:00" ${settings.top15_time === '10:00' ? 'selected' : ''}>10:00</option>
          <option value="14:00" ${settings.top15_time === '14:00' ? 'selected' : ''}>14:00</option>
          <option value="15:00" ${settings.top15_time === '15:00' ? 'selected' : ''}>15:00</option>
        </select>
      </div>
    </div>

    <div class="config-card">
      <h4>🔔 Alertas Inteligentes</h4>
      <p class="config-desc">O Beto analisa seus leads e te avisa sobre oportunidades</p>
      <div class="config-toggles">
        <label class="toggle-item">
          <input type="checkbox" id="alert-cold-leads" ${settings.alert_cold_leads !== false ? 'checked' : ''}>
          <span>Leads esfriando (sem contato há 7+ dias)</span>
        </label>
        <label class="toggle-item">
          <input type="checkbox" id="alert-hot-opportunity" ${settings.alert_hot_opportunity !== false ? 'checked' : ''}>
          <span>Oportunidades quentes detectadas</span>
        </label>
        <label class="toggle-item">
          <input type="checkbox" id="alert-conversion-tips" ${settings.alert_conversion_tips === true ? 'checked' : ''}>
          <span>Dicas de conversão personalizadas</span>
        </label>
      </div>
    </div>

    <div class="config-card full-width">
      <button class="btn btn-primary" onclick="saveAutomationConfig()">
        <i data-lucide="save"></i>
        Salvar Automações
      </button>
    </div>
  `;
  
  lucide.createIcons();
}

// Salvar configurações de automação
window.saveAutomationConfig = async function() {
  const user = AuthService.getCurrentUser();
  
  // Buscar settings atuais
  const { data: company } = await supabase
    .from('companies')
    .select('settings')
    .eq('id', user?.company?.id)
    .single();
  
  const currentSettings = company?.settings || {};
  
  const newSettings = {
    ...currentSettings,
    auto_top15: document.getElementById('auto-top15')?.checked,
    top15_time: document.getElementById('top15-time')?.value,
    alert_cold_leads: document.getElementById('alert-cold-leads')?.checked,
    alert_hot_opportunity: document.getElementById('alert-hot-opportunity')?.checked,
    alert_conversion_tips: document.getElementById('alert-conversion-tips')?.checked
  };
  
  try {
    const { error } = await supabase
      .from('companies')
      .update({ settings: newSettings })
      .eq('id', user?.company?.id);
    
    if (error) throw error;
    alert('Automações salvas com sucesso!');
  } catch (error) {
    console.error('Erro ao salvar:', error);
    alert('Erro ao salvar automações');
  }
};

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

// =====================================================
// INTEGRAÇÕES (SEÇÃO DENTRO DE SETTINGS)
// =====================================================

const INTEGRATIONS_CONFIG = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: 'message-circle',
    description: 'Envie mensagens automáticas',
    color: '#25D366'
  },
  {
    id: 'email',
    name: 'Gmail',
    icon: 'mail',
    description: 'Conecte seu Gmail',
    color: '#EA4335'
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    icon: 'calendar',
    description: 'Sincronize agendamentos',
    color: '#4285F4'
  },
  {
    id: 'drive',
    name: 'Google Drive',
    icon: 'hard-drive',
    description: 'Armazene arquivos da equipe',
    color: '#1FA463'
  },
  {
    id: 'asaas',
    name: 'Asaas',
    icon: 'credit-card',
    description: 'Gestão financeira e cobranças',
    color: '#00C853'
  }
];


async function loadIntegrationsSection() {
  const container = document.getElementById('integrations-content');
  const user = AuthService.getCurrentUser();
  
  if (!user?.company?.id) {
    container.innerHTML = '<p class="text-muted">Faça login para ver integrações</p>';
    return;
  }
  
  // Carregar status das integrações
  const { data: integrations } = await supabase
    .from('company_integrations')
    .select('*')
    .eq('company_id', user.company.id);
  
  const integrationsMap = {};
  (integrations || []).forEach(i => {
    integrationsMap[i.integration_type] = i;
  });
  
  container.innerHTML = `
    <div class="integrations-cards">
      ${INTEGRATIONS_CONFIG.map(int => {
        const status = integrationsMap[int.id];
        const isActive = status?.is_active;
        
        return `
          <div class="integration-mini-card ${isActive ? 'active' : ''}">
            <div class="integration-icon" style="background: ${int.color}20; color: ${int.color};">
              <i data-lucide="${int.icon}"></i>
            </div>
            <div class="integration-info">
              <h4>${int.name}</h4>
              <p>${int.description}</p>
            </div>
            <button class="btn-integration ${isActive ? 'connected' : ''}" onclick="openIntegrationModal('${int.id}')">
              ${isActive ? '<i data-lucide="check-circle"></i> Conectado' : '<i data-lucide="link"></i> Conectar'}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
  
  lucide.createIcons();
}

// Abrir modal de integração
window.openIntegrationModal = function(type) {
  if (type === 'whatsapp') {
    // Import dinâmico do modal de WhatsApp
    import('./Integrations.js').then(module => {
      if (window.Integrations) {
        window.Integrations.connect('whatsapp');
      }
    });
  } else if (type === 'email' || type === 'calendar' || type === 'drive') {
    // Usar a função de conexão Google direta (todos usam OAuth Google)
    connectWithGoogleFromSettings(type);
  } else if (type === 'asaas') {
    // Modal para Asaas
    showAsaasModal();
  }
};


// Conectar com Google a partir das Settings
async function connectWithGoogleFromSettings(source) {
  const { CONFIG } = await import('../lib/config.js');
  const user = AuthService.getCurrentUser();
  
  const { clientId, scopes } = CONFIG.google;
  const redirectUri = `${window.location.origin}/auth/google/callback`;
  
  // Armazenar info no localStorage
  localStorage.setItem('google_oauth_state', JSON.stringify({
    company_id: user.company.id,
    source: source,
    timestamp: Date.now()
  }));
  
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scopes.join(' '))}` +
    `&access_type=offline` +
    `&prompt=consent`;
  
  // Abrir popup
  const popup = window.open(authUrl, 'google-oauth', 'width=500,height=600,menubar=no,toolbar=no');
  
  if (!popup) {
    window.location.href = authUrl;
    return;
  }
  
  alert('Complete a autorização na janela que abriu. Após autorizar, a integração estará ativa!');
}

// Modal de integração Asaas
function showAsaasModal() {
  const user = AuthService.getCurrentUser();
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'asaas-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 500px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem;">
          <i data-lucide="credit-card" style="color: #00C853;"></i>
          Conectar Asaas
        </h2>
        <button class="modal-close-btn" onclick="document.getElementById('asaas-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content">
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">
          Conecte sua conta Asaas para gerenciar cobranças e ver seu painel financeiro.
        </p>
        
        <form id="asaas-config-form">
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">API Key do Asaas</label>
            <input type="password" id="asaas-api-key" required 
              placeholder="$aact_prod_..."
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(0,200,83,0.3); background: var(--bg-secondary); color: var(--text-primary);">
            <small style="color: var(--text-muted); display: block; margin-top: 0.5rem;">
              Encontre em: <a href="https://www.asaas.com/admin/settings" target="_blank" style="color: #00C853;">Asaas → Configurações → Integrações → API</a>
            </small>
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
              <input type="checkbox" id="asaas-sandbox" style="width: 18px; height: 18px;">
              <span>Usar ambiente Sandbox (testes)</span>
            </label>
          </div>
          
          <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem; background: #00C853;">
            <i data-lucide="check" style="width: 16px; height: 16px;"></i>
            Salvar e Conectar
          </button>
        </form>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();
  
  // Form submit
  document.getElementById('asaas-config-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const apiKey = document.getElementById('asaas-api-key').value;
    const isSandbox = document.getElementById('asaas-sandbox').checked;
    
    try {
      const { error } = await supabase.from('company_integrations').upsert({
        company_id: user.company.id,
        integration_type: 'asaas',
        settings: {
          api_key: apiKey,
          sandbox: isSandbox,
          connected_at: new Date().toISOString()
        },
        is_active: true
      }, {
        onConflict: 'company_id,integration_type'
      });
      
      if (error) throw error;
      
      alert('Asaas conectado com sucesso!');
      document.getElementById('asaas-modal').remove();
      loadIntegrationsSection();
      
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao conectar: ' + error.message);
    }
  });
}

