import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let teamMembers = [];
let leadsPerUser = {};
let announcements = [];
let folders = [];
let activeTab = 'team'; // team, announcements, folders

export async function renderTeam() {
  const container = document.getElementById('page-container');
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  container.innerHTML = `
    <div class="animate-fade-in team-page">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="users"></i>
            Equipe
          </h2>
          <p class="page-subtitle">Acompanhe o trabalho, avisos e arquivos da equipe</p>
        </div>
      </div>

      <!-- Tabs de navegação -->
      <div class="team-tabs">
        <button class="team-tab active" data-tab="team">
          <i data-lucide="users"></i>
          <span>Membros</span>
        </button>
        <button class="team-tab" data-tab="announcements">
          <i data-lucide="megaphone"></i>
          <span>Avisos</span>
          <span class="tab-badge" id="announcements-badge" style="display: none;">0</span>
        </button>
        <button class="team-tab" data-tab="folders">
          <i data-lucide="folder"></i>
          <span>Pastas</span>
        </button>
      </div>

      <!-- Container de conteúdo -->
      <div id="team-content">
        <div class="loader-container">
          <div class="spinner"></div>
          <p>Carregando...</p>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  initTabEvents();
  await loadActiveTab();
}

function initTabEvents() {
  document.querySelectorAll('.team-tab').forEach(tab => {
    tab.addEventListener('click', async () => {
      document.querySelectorAll('.team-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeTab = tab.dataset.tab;
      await loadActiveTab();
    });
  });
}

async function loadActiveTab() {
  const content = document.getElementById('team-content');
  content.innerHTML = `
    <div class="loader-container">
      <div class="spinner"></div>
      <p>Carregando...</p>
    </div>
  `;
  
  switch(activeTab) {
    case 'team':
      await loadTeamData();
      break;
    case 'announcements':
      await loadAnnouncements();
      break;
    case 'folders':
      await loadFolders();
      break;
  }
}

// =====================================================
// MEMBROS DA EQUIPE
// =====================================================

async function loadTeamData() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data: users, error: usersError } = await supabase
      .from('team_members')
      .select('*')
      .eq('company_id', companyId)
      .order('is_online', { ascending: false });

    if (usersError) throw usersError;
    teamMembers = users || [];

    // Buscar leads por responsável
    for (const member of teamMembers) {
      const { data: leads, error: leadsError } = await supabase
        .from('leads_pipeline')
        .select('*')
        .eq('assigned_to', member.id)
        .eq('company_id', companyId)
        .order('data_cadastro', { ascending: false })
        .limit(5);

      if (!leadsError) {
        leadsPerUser[member.id] = leads || [];
      }
    }

    renderTeamContent();
  } catch (error) {
    console.error('Erro ao carregar equipe:', error);
    document.getElementById('team-content').innerHTML = `
      <div class="empty-state">
        <i data-lucide="alert-circle"></i>
        <h3>Erro ao carregar equipe</h3>
        <p>${error.message}</p>
      </div>
    `;
    lucide.createIcons();
  }
}

function renderTeamContent() {
  const content = document.getElementById('team-content');
  
  if (teamMembers.length === 0) {
    content.innerHTML = `
      <div class="empty-state">
        <i data-lucide="users"></i>
        <h3>Nenhum membro cadastrado</h3>
        <p>Vá em Configurações para adicionar membros</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  content.innerHTML = `
    <div class="kanban-grid">
      ${teamMembers.map(user => renderUserKanban(user)).join('')}
    </div>
  `;

  lucide.createIcons();
}

function renderUserKanban(user) {
  const leads = leadsPerUser[user.id] || [];
  const onlineStatus = user.is_online ? '🟢' : '⚫';
  const initials = (user.full_name || user.email || '??').substring(0, 2).toUpperCase();

  return `
    <div class="user-kanban glass-card">
      <div class="kanban-header">
        <div class="user-info">
          ${user.avatar_url 
            ? `<img src="${user.avatar_url}" class="user-avatar" alt="${user.full_name}">` 
            : `<div class="user-avatar-placeholder">${initials}</div>`
          }
          <div>
            <h3>${user.full_name || user.email}</h3>
            <span class="user-status">${onlineStatus} ${user.is_online ? 'Online' : 'Offline'}</span>
          </div>
        </div>
        <div class="lead-count">
          <span class="count-badge">${leads.length}</span>
          <span class="count-label">Leads</span>
        </div>
      </div>

      <div class="kanban-leads">
        ${leads.length === 0 
          ? '<div class="empty-kanban"><i data-lucide="inbox"></i><p>Nenhum lead</p></div>'
          : leads.map(lead => renderLeadCard(lead)).join('')
        }
      </div>
    </div>
  `;
}

function renderLeadCard(lead) {
  const displayId = (lead.mtc_id || '').replace(/^(mtc|MTC)-?/i, '');

  return `
    <div class="lead-card" onclick="window.location.hash = '#/'">
      <div class="lead-card-header">
        <span class="lead-id">#${displayId}</span>
        <span class="lead-temp temp-${(lead.temperatura_lead || 'COLD').toLowerCase()}">${lead.temperatura_lead || 'COLD'}</span>
      </div>
      <h4 class="lead-title">${lead.title}</h4>
      <div class="lead-meta">
        <span><i data-lucide="map-pin"></i> ${lead.city || 'Sem cidade'}</span>
      </div>
    </div>
  `;
}

// =====================================================
// AVISOS
// =====================================================

async function loadAnnouncements() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data, error } = await supabase
      .from('team_announcements')
      .select('*, author:team_members(full_name, avatar_url)')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error && error.code !== '42P01') throw error;
    announcements = data || [];
    
    // Atualizar badge
    const unread = announcements.filter(a => !a.is_read).length;
    const badge = document.getElementById('announcements-badge');
    if (unread > 0) {
      badge.textContent = unread;
      badge.style.display = 'flex';
    }

    renderAnnouncementsContent();
  } catch (error) {
    console.error('Erro ao carregar avisos:', error);
    renderAnnouncementsContent();
  }
}

function renderAnnouncementsContent() {
  const content = document.getElementById('team-content');
  const user = AuthService.getCurrentUser();
  const isAdmin = user?.is_company_admin || user?.is_owner;
  
  content.innerHTML = `
    <div class="announcements-container">
      ${isAdmin ? `
        <div class="announcements-header">
          <button class="btn-primary" onclick="window.openNewAnnouncementModal()">
            <i data-lucide="plus"></i>
            Novo Aviso
          </button>
        </div>
      ` : ''}
      
      <div class="announcements-list">
        ${announcements.length === 0 ? `
          <div class="empty-state">
            <i data-lucide="megaphone"></i>
            <h3>Nenhum aviso ainda</h3>
            <p>Os avisos da equipe aparecerão aqui</p>
          </div>
        ` : announcements.map(a => `
          <div class="announcement-card glass-card ${a.priority === 'high' ? 'priority-high' : ''}">
            <div class="announcement-header">
              <div class="announcement-author">
                ${a.author?.avatar_url 
                  ? `<img src="${a.author.avatar_url}" class="author-avatar">`
                  : `<div class="author-avatar-placeholder">${(a.author?.full_name || 'A')[0]}</div>`
                }
                <div>
                  <strong>${a.author?.full_name || 'Admin'}</strong>
                  <span class="announcement-date">${new Date(a.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>
              ${a.priority === 'high' ? '<span class="priority-badge">IMPORTANTE</span>' : ''}
            </div>
            <h3 class="announcement-title">${a.title}</h3>
            <p class="announcement-content">${a.content}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  
  lucide.createIcons();
}

// Modal de novo aviso
window.openNewAnnouncementModal = function() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'announcement-modal';
  modal.innerHTML = `
    <div class="modal-card animate-scale-in" style="max-width: 500px;">
      <button class="modal-close-x" onclick="document.getElementById('announcement-modal').remove()">
        <i data-lucide="x"></i>
      </button>
      <div class="modal-header-center">
        <i data-lucide="megaphone" style="width: 40px; height: 40px; color: #8b5cf6;"></i>
        <h3>Novo Aviso</h3>
        <p>Envie uma mensagem para toda a equipe</p>
      </div>
      
      <form id="announcement-form">
        <div class="form-group">
          <label>Título</label>
          <input type="text" id="announcement-title" required placeholder="Ex: Reunião amanhã às 14h">
        </div>
        <div class="form-group">
          <label>Mensagem</label>
          <textarea id="announcement-content" rows="4" required placeholder="Escreva o conteúdo do aviso..."></textarea>
        </div>
        <div class="form-group">
          <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
            <input type="checkbox" id="announcement-priority">
            <span>Marcar como importante</span>
          </label>
        </div>
        <button type="submit" class="btn-primary" style="width: 100%;">
          <i data-lucide="send"></i>
          Enviar Aviso
        </button>
      </form>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  document.getElementById('announcement-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = AuthService.getCurrentUser();
    
    const { error } = await supabase.from('team_announcements').insert({
      company_id: user.company.id,
      author_id: user.id,
      title: document.getElementById('announcement-title').value,
      content: document.getElementById('announcement-content').value,
      priority: document.getElementById('announcement-priority').checked ? 'high' : 'normal'
    });
    
    if (error) {
      alert('Erro ao enviar aviso: ' + error.message);
      return;
    }
    
    document.getElementById('announcement-modal').remove();
    await loadAnnouncements();
  });
};

// =====================================================
// PASTAS / ARQUIVOS (GOOGLE DRIVE)
// =====================================================

async function loadFolders() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data, error } = await supabase
      .from('team_folders')
      .select('*, owner:team_members(full_name, avatar_url), files:team_files(count)')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error && error.code !== '42P01') throw error;
    folders = data || [];

    renderFoldersContent();
  } catch (error) {
    console.error('Erro ao carregar pastas:', error);
    renderFoldersContent();
  }
}

function renderFoldersContent() {
  const content = document.getElementById('team-content');
  const user = AuthService.getCurrentUser();
  
  // Verificar se tem integração com Drive
  const hasDriveIntegration = false; // TODO: verificar efetivamente
  
  content.innerHTML = `
    <div class="folders-container">
      <div class="folders-header">
        <button class="btn-primary" onclick="window.openNewFolderModal()">
          <i data-lucide="folder-plus"></i>
          Nova Pasta
        </button>
        ${!hasDriveIntegration ? `
          <button class="btn-secondary" onclick="window.location.hash='#/settings'">
            <i data-lucide="cloud"></i>
            Conectar Google Drive
          </button>
        ` : ''}
      </div>
      
      <div class="folders-grid">
        ${folders.length === 0 ? `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <i data-lucide="folder"></i>
            <h3>Nenhuma pasta criada</h3>
            <p>Crie pastas para organizar os arquivos da equipe</p>
          </div>
        ` : folders.map(folder => `
          <div class="folder-card glass-card" onclick="window.openFolder('${folder.id}')">
            <div class="folder-icon">
              <i data-lucide="folder" style="color: ${folder.color || '#8b5cf6'};"></i>
            </div>
            <h3 class="folder-name">${folder.name}</h3>
            <div class="folder-meta">
              <span>${folder.files?.[0]?.count || 0} arquivos</span>
              <span>${folder.owner?.full_name || 'Sem dono'}</span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  
  lucide.createIcons();
}

// Modal de nova pasta
window.openNewFolderModal = function() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'folder-modal';
  modal.innerHTML = `
    <div class="modal-card animate-scale-in" style="max-width: 400px;">
      <button class="modal-close-x" onclick="document.getElementById('folder-modal').remove()">
        <i data-lucide="x"></i>
      </button>
      <div class="modal-header-center">
        <i data-lucide="folder-plus" style="width: 40px; height: 40px; color: #8b5cf6;"></i>
        <h3>Nova Pasta</h3>
        <p>Crie uma pasta para organizar arquivos</p>
      </div>
      
      <form id="folder-form">
        <div class="form-group">
          <label>Nome da Pasta</label>
          <input type="text" id="folder-name" required placeholder="Ex: Projetos 2024">
        </div>
        <div class="form-group">
          <label>Cor</label>
          <div class="color-picker">
            <button type="button" class="color-option selected" data-color="#8b5cf6" style="background: #8b5cf6;"></button>
            <button type="button" class="color-option" data-color="#3b82f6" style="background: #3b82f6;"></button>
            <button type="button" class="color-option" data-color="#10b981" style="background: #10b981;"></button>
            <button type="button" class="color-option" data-color="#f59e0b" style="background: #f59e0b;"></button>
            <button type="button" class="color-option" data-color="#ef4444" style="background: #ef4444;"></button>
          </div>
        </div>
        <button type="submit" class="btn-primary" style="width: 100%;">
          <i data-lucide="check"></i>
          Criar Pasta
        </button>
      </form>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  // Color picker
  let selectedColor = '#8b5cf6';
  document.querySelectorAll('.color-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedColor = btn.dataset.color;
    });
  });
  
  document.getElementById('folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = AuthService.getCurrentUser();
    
    const { error } = await supabase.from('team_folders').insert({
      company_id: user.company.id,
      owner_id: user.id,
      name: document.getElementById('folder-name').value,
      color: selectedColor
    });
    
    if (error) {
      alert('Erro ao criar pasta: ' + error.message);
      return;
    }
    
    document.getElementById('folder-modal').remove();
    await loadFolders();
  });
};

// Abrir pasta
window.openFolder = async function(folderId) {
  const user = AuthService.getCurrentUser();
  const folder = folders.find(f => f.id === folderId);
  if (!folder) return;
  
  // Buscar arquivos da pasta
  const { data: files, error } = await supabase
    .from('team_files')
    .select('*')
    .eq('folder_id', folderId)
    .order('created_at', { ascending: false });
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'folder-view-modal';
  modal.innerHTML = `
    <div class="modal-card animate-scale-in" style="max-width: 600px; max-height: 80vh;">
      <button class="modal-close-x" onclick="document.getElementById('folder-view-modal').remove()">
        <i data-lucide="x"></i>
      </button>
      <div class="modal-header-center">
        <i data-lucide="folder" style="width: 40px; height: 40px; color: ${folder.color};"></i>
        <h3>${folder.name}</h3>
        <p>${(files || []).length} arquivo(s)</p>
      </div>
      
      <div class="folder-actions" style="margin-bottom: 16px;">
        <button class="btn-primary" onclick="window.uploadFile('${folderId}')">
          <i data-lucide="upload"></i>
          Upload de Arquivo
        </button>
      </div>
      
      <div class="files-list" style="overflow-y: auto; max-height: 400px;">
        ${(files || []).length === 0 ? `
          <div class="empty-state" style="padding: 40px;">
            <i data-lucide="file"></i>
            <p>Nenhum arquivo nesta pasta</p>
          </div>
        ` : (files || []).map(file => `
          <div class="file-item">
            <div class="file-icon">
              <i data-lucide="${getFileIcon(file.file_type)}"></i>
            </div>
            <div class="file-info">
              <strong>${file.name}</strong>
              <span>${formatFileSize(file.file_size)}</span>
            </div>
            <div class="file-actions">
              ${file.drive_url ? `
                <a href="${file.drive_url}" target="_blank" class="btn-icon" title="Abrir no Drive">
                  <i data-lucide="external-link"></i>
                </a>
              ` : ''}
              <button class="btn-icon" onclick="window.downloadFile('${file.id}')" title="Download">
                <i data-lucide="download"></i>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
};

// Helpers
function getFileIcon(type) {
  if (!type) return 'file';
  if (type.includes('image')) return 'image';
  if (type.includes('pdf')) return 'file-text';
  if (type.includes('spreadsheet') || type.includes('excel')) return 'table';
  if (type.includes('document') || type.includes('word')) return 'file-text';
  if (type.includes('video')) return 'video';
  return 'file';
}

function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

// Upload de arquivo
window.uploadFile = async function(folderId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    alert(`Arquivo "${file.name}" selecionado!\n\nPara upload funcionar, a integração com Google Drive precisa estar ativa nas Configurações.`);
    
    // TODO: Implementar upload real para Google Drive
    // 1. Verificar se tem token de acesso do Drive
    // 2. Fazer upload via Google Drive API
    // 3. Salvar referência no Supabase (team_files)
  };
  input.click();
};
