import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let teamMembers = [];
let leadsPerUser = {};

export async function renderTeam() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in team-page">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="users"></i>
            Equipe MTC
          </h2>
          <p class="page-subtitle">Acompanhe o trabalho de todos os membros da equipe</p>
        </div>
        <div class="page-actions">
          <!-- Ações futuras aqui -->
        </div>
      </div>

      <div id="team-loading" class="loader-container">
        <div class="spinner"></div>
        <p>Carregando equipe...</p>
      </div>

      <div id="team-container" style="display: none;">
        <!-- Kanban boards serão renderizados aqui -->
      </div>
    </div>
  `;

  lucide.createIcons();
  await loadTeamData();
}

async function loadTeamData() {
  try {
    // Buscar membros da equipe que estão online ou acessaram recentemente
    const { data: users, error: usersError } = await supabase
      .from('team_members')
      .select('*')
      .order('is_online', { ascending: false });

    if (usersError) throw usersError;
    teamMembers = users || [];

    // Buscar leads por responsável
    for (const user of teamMembers) {
      const { data: leads, error: leadsError } = await supabase
        .from('leads_pipeline')
        .select('*, tags(name, color)')
        .eq('assigned_to', user.id)
        .order('data_cadastro', { ascending: false });

      if (!leadsError) {
        leadsPerUser[user.id] = leads || [];
      }
    }

    renderKanbans();
  } catch (error) {
    console.error('Erro ao carregar equipe:', error);
    document.getElementById('team-loading').innerHTML = `
      <div class="empty-state">
        <i data-lucide="alert-circle"></i>
        <h3>Erro ao carregar equipe</h3>
        <p>${error.message}</p>
      </div>
    `;
    lucide.createIcons();
  }
}

function renderKanbans() {
  const container = document.getElementById('team-container');
  const loading = document.getElementById('team-loading');

  if (teamMembers.length === 0) {
    loading.innerHTML = `
      <div class="empty-state">
        <i data-lucide="users"></i>
        <h3>Nenhum membro cadastrado</h3>
        <p>Vá em Configurações para adicionar membros</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  container.style.display = 'grid';
  loading.style.display = 'none';

  container.innerHTML = `
    <div class="kanban-grid">
      ${teamMembers.map(user => renderUserKanban(user)).join('')}
    </div>
  `;

  lucide.createIcons();
}

function renderUserKanban(user) {
  const leads = leadsPerUser[user.id] || [];
  const onlineStatus = user.is_online ? '🟢' : '⚫';
  const initials = (user.full_name || user.email).substring(0, 2).toUpperCase();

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
  const displayId = lead.mtc_id.replace(/^(mtc|MTC)-?/i, '');
  const tagColor = lead.tags?.color || '#8b5cf6';

  return `
    <div class="lead-card" onclick="window.location.hash = '#/'">
      <div class="lead-card-header">
        <span class="lead-id">#${displayId}</span>
        <span class="lead-tag" style="background: ${tagColor}20; color: ${tagColor};">
          ${lead.tags?.name || 'Sem tag'}
        </span>
      </div>
      <h4 class="lead-title">${lead.title}</h4>
      <div class="lead-meta">
        <span><i data-lucide="map-pin"></i> ${lead.city || 'Sem cidade'}</span>
        <span><i data-lucide="thermometer"></i> ${lead.temperatura_lead || 'COLD'}</span>
      </div>
    </div>
  `;
}
