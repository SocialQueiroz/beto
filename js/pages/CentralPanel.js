// =====================================================
// PAINEL CENTRAL - Página inicial introdutória do Beto
// Dashboard por setor com resumo do dia
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';
import { BetoMemoryService } from '../services/BetoMemoryService.js';

let currentUser = null;
let userSector = null;
let stats = {};

export async function renderCentralPanel() {
  const container = document.getElementById('page-container');
  currentUser = AuthService.getCurrentUser();
  
  container.innerHTML = `
    <div class="animate-fade-in central-panel">
      <!-- Saudação personalizada -->
      <div class="greeting-section">
        <div class="greeting-content">
          <div class="greeting-avatar">
            ${currentUser?.avatar_url 
              ? `<img src="${currentUser.avatar_url}" alt="${currentUser.full_name}">`
              : `<div class="avatar-placeholder">${getInitials(currentUser?.full_name)}</div>`
            }
          </div>
          <div class="greeting-text">
            <h1>${getGreeting()}, <span class="user-first-name">${currentUser?.full_name?.split(' ')[0] || 'Olá'}</span>!</h1>
            <p class="greeting-subtitle">${getMotivationalPhrase()}</p>
          </div>
          <div class="greeting-date">
            <i data-lucide="calendar"></i>
            <span>${formatDate(new Date())}</span>
          </div>
        </div>
      </div>
      
      <!-- Cards de resumo (em cima) -->
      <div class="summary-cards" id="summary-cards">
        <div class="loader-container">
          <div class="spinner"></div>
        </div>
      </div>
      
      <!-- Layout Grid Principal -->
      <div class="panel-grid">
        <!-- Coluna Esquerda -->
        <div class="panel-column">
          <!-- Mensagem do Beto -->
          <div class="panel-card beto-card">
            <div class="panel-card-header">
              <img src="src/assets/beto_icon.png" alt="Beto" class="beto-card-avatar">
              <h3>Beto AI</h3>
            </div>
            <div class="panel-card-body" id="beto-proactive-messages">
              <p class="beto-greeting">👋 Oi! Sou o Beto, seu assistente de vendas.</p>
              <p class="beto-subtitle">Pergunte-me qualquer coisa ou peça ajuda com seus leads!</p>
            </div>
            <div class="panel-card-footer">
              <a href="#/beto" class="btn-panel-action">
                <i data-lucide="message-circle"></i>
                Conversar com Beto
              </a>
            </div>
          </div>
          
          <!-- Tarefas do dia -->
          <div class="panel-card">
            <div class="panel-card-header">
              <i data-lucide="list-todo"></i>
              <h3>Tarefas de Hoje</h3>
              <a href="#/tasks" class="see-all">Ver todas</a>
            </div>
            <div class="panel-card-body" id="today-tasks">
              <div class="loader-container">
                <div class="spinner"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Coluna Direita -->
        <div class="panel-column">
          <!-- Ações Rápidas -->
          <div class="panel-card">
            <div class="panel-card-header">
              <i data-lucide="zap"></i>
              <h3>Ações Rápidas</h3>
            </div>
            <div class="panel-card-body">
              <div class="quick-actions-grid">
                <a href="#/leads" class="quick-btn">
                  <i data-lucide="users"></i>
                  <span>Leads</span>
                </a>
                <a href="#/clients" class="quick-btn">
                  <i data-lucide="heart-handshake"></i>
                  <span>Clientes</span>
                </a>
                <a href="#/pipeline" class="quick-btn">
                  <i data-lucide="git-branch"></i>
                  <span>Pipeline</span>
                </a>
                <a href="#/calendar" class="quick-btn">
                  <i data-lucide="calendar"></i>
                  <span>Agenda</span>
                </a>
                <a href="#/analytics" class="quick-btn">
                  <i data-lucide="bar-chart-3"></i>
                  <span>Relatórios</span>
                </a>
                <a href="#/settings" class="quick-btn">
                  <i data-lucide="settings"></i>
                  <span>Config</span>
                </a>
              </div>
            </div>
          </div>
          
          <!-- Leads Recentes -->
          <div class="panel-card">
            <div class="panel-card-header">
              <i data-lucide="flame"></i>
              <h3>Leads Quentes</h3>
              <a href="#/leads" class="see-all">Ver todos</a>
            </div>
            <div class="panel-card-body" id="hot-leads">
              <div class="loader-container">
                <div class="spinner"></div>
              </div>
            </div>
          </div>
          
          <!-- Próximos Eventos -->
          <div class="panel-card">
            <div class="panel-card-header">
              <i data-lucide="clock"></i>
              <h3>Próximos Eventos</h3>
              <a href="#/calendar" class="see-all">Ver agenda</a>
            </div>
            <div class="panel-card-body" id="upcoming-events">
              <div class="loader-container">
                <div class="spinner"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  lucide.createIcons();
  
  // Função de navegação global
  window.navigateTo = function(page) {
    window.location.hash = '#/' + page;
  };
  
  // Carregar dados
  await Promise.all([
    loadSummaryCards(),
    loadTodayTasks(),
    loadHotLeads(),
    loadUpcomingEvents()
  ]);
}


function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function getMotivationalPhrase() {
  const phrases = [
    'Vamos fazer deste dia um sucesso! 🚀',
    'Cada lead é uma oportunidade. Vamos nessa! 💪',
    'Foco no objetivo, o resto é consequência! ⭐',
    'Hoje é dia de bater metas! 🎯',
    'O sucesso está nos detalhes. Bora! 🔥',
    'Mais um dia para fazer história! ✨',
    'Conecte, encante e converta! 🤝'
  ];
  return phrases[Math.floor(Math.random() * phrases.length)];
}

function getInitials(name) {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

function formatDate(date) {
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('pt-BR', options);
}

async function loadBetoMessages() {
  const container = document.getElementById('beto-proactive-messages');
  
  const userId = currentUser?.id;
  if (!userId) {
    container.innerHTML = `
      <div class="beto-message-card welcome">
        <div class="beto-avatar">
          <img src="src/assets/beto_icon.png" alt="Beto">
        </div>
        <div class="beto-message-content">
          <p class="beto-greeting">👋 Oi! Sou o Beto, seu assistente de vendas.</p>
          <p>Estou aqui para ajudar você a vender mais e melhor!</p>
        </div>
      </div>
    `;
    return;
  }
  
  try {
    const { data: messages, error } = await supabase
      .from('proactive_messages')
      .select('*')
      .eq('user_id', userId)
      .eq('is_read', false)
      .order('created_at', { ascending: false })
      .limit(3);
    
    if (error || !messages?.length) {
      container.innerHTML = `
        <div class="beto-message-card welcome">
          <div class="beto-avatar">
            <img src="src/assets/beto_icon.png" alt="Beto">
          </div>
          <div class="beto-message-content">
            <p class="beto-greeting">👋 Oi! Sou o Beto, seu assistente de vendas.</p>
            <p>Tudo tranquilo por aqui! Se precisar de algo, é só chamar.</p>
          </div>
        </div>
      `;
      return;
    }
    
    container.innerHTML = messages.map(msg => `
      <div class="beto-message-card ${msg.message_type}" data-id="${msg.id}">
        <div class="beto-avatar">
          <img src="src/assets/beto_icon.png" alt="Beto">
        </div>
        <div class="beto-message-content">
          <p>${msg.message}</p>
          <small>${timeAgo(new Date(msg.created_at))}</small>
        </div>
        <button class="dismiss-btn" onclick="dismissMessage('${msg.id}')">
          <i data-lucide="x"></i>
        </button>
      </div>
    `).join('');
    
    lucide.createIcons();
  } catch (err) {
    console.error('Erro ao carregar mensagens:', err);
    container.innerHTML = '<p class="text-muted">Nenhuma mensagem no momento.</p>';
  }
}

async function loadSummaryCards() {
  const container = document.getElementById('summary-cards');
  const companyId = currentUser?.company?.id;
  
  // Se não tiver companyId, mostrar zeros
  if (!companyId) {
    container.innerHTML = `
      <div class="summary-card leads">
        <div class="summary-icon">
          <i data-lucide="users"></i>
        </div>
        <div class="summary-info">
          <span class="summary-value">0</span>
          <span class="summary-label">Total de Leads</span>
        </div>
        <div class="summary-badge hot">0 quentes</div>
      </div>
      
      <div class="summary-card tasks">
        <div class="summary-icon">
          <i data-lucide="check-square"></i>
        </div>
        <div class="summary-info">
          <span class="summary-value">0</span>
          <span class="summary-label">Tarefas Pendentes</span>
        </div>
      </div>
      
      <div class="summary-card meetings">
        <div class="summary-icon">
          <i data-lucide="calendar"></i>
        </div>
        <div class="summary-info">
          <span class="summary-value">0</span>
          <span class="summary-label">Reuniões Hoje</span>
        </div>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  try {
    const userId = currentUser?.id;
    
    // Buscar estatísticas (com tratamento de erro silencioso)
    const promises = [];
    
    // Leads query
    if (companyId) {
      promises.push(supabase.from('leads_pipeline').select('id, status, temperature', { count: 'exact' }).eq('company_id', companyId));
    } else {
      promises.push(Promise.resolve({ data: [], count: 0, error: null }));
    }
    
    // Tasks query
    if (userId) {
      promises.push(supabase.from('tasks').select('id, status', { count: 'exact' }).eq('assigned_to', userId).eq('status', 'pending'));
    } else {
      promises.push(Promise.resolve({ data: [], count: 0, error: null }));
    }
    
    // Meetings query
    if (companyId) {
      promises.push(supabase.from('internal_meetings').select('id', { count: 'exact' }).eq('company_id', companyId).gte('start_time', new Date().toISOString()));
    } else {
      promises.push(Promise.resolve({ data: [], count: 0, error: null }));
    }
    
    const [leadsRes, tasksRes, meetingsRes] = await Promise.allSettled(promises);
    
    const totalLeads = leadsRes.status === 'fulfilled' ? (leadsRes.value?.count || 0) : 0;
    const hotLeads = leadsRes.status === 'fulfilled' ? (leadsRes.value?.data?.filter(l => l.temperature === 'HOT').length || 0) : 0;
    const pendingTasks = tasksRes.status === 'fulfilled' ? (tasksRes.value?.count || 0) : 0;
    const upcomingMeetings = meetingsRes.status === 'fulfilled' ? (meetingsRes.value?.count || 0) : 0;
    
    container.innerHTML = `
      <div class="summary-card leads">
        <div class="summary-icon">
          <i data-lucide="users"></i>
        </div>
        <div class="summary-info">
          <span class="summary-value">${totalLeads}</span>
          <span class="summary-label">Total de Leads</span>
        </div>
        <div class="summary-badge hot">${hotLeads} quentes</div>
      </div>
      
      <div class="summary-card tasks">
        <div class="summary-icon">

          <i data-lucide="check-square"></i>
        </div>
        <div class="summary-info">
          <span class="summary-value">${pendingTasks}</span>
          <span class="summary-label">Tarefas Pendentes</span>
        </div>
      </div>
      
      <div class="summary-card meetings">
        <div class="summary-icon">
          <i data-lucide="calendar"></i>
        </div>
        <div class="summary-info">
          <span class="summary-value">${upcomingMeetings}</span>
          <span class="summary-label">Reuniões Próximas</span>
        </div>
      </div>
    `;
    
    lucide.createIcons();
  } catch (err) {
    console.error('Erro ao carregar resumo:', err);
    container.innerHTML = '<p class="text-muted">Erro ao carregar dados.</p>';
  }
}

async function loadTodayTasks() {
  const container = document.getElementById('today-tasks');
  
  const userId = currentUser?.id;
  if (!userId) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="check-circle"></i>
        <p>Nenhuma tarefa para hoje.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const { data: tasks, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('assigned_to', userId)
      .gte('due_date', today.toISOString())
      .lt('due_date', tomorrow.toISOString())
      .order('due_date', { ascending: true });
    
    if (error || !tasks?.length) {
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="check-circle"></i>
          <p>Nenhuma tarefa para hoje! 🎉</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }
    
    container.innerHTML = tasks.map(task => `
      <div class="task-item ${task.status}">
        <div class="task-checkbox ${task.status === 'completed' ? 'checked' : ''}" 
             onclick="toggleTask('${task.id}')">
          <i data-lucide="${task.status === 'completed' ? 'check' : 'circle'}"></i>
        </div>
        <div class="task-content">
          <span class="task-title">${task.title}</span>
          ${task.description ? `<small class="task-desc">${task.description}</small>` : ''}
        </div>
        <span class="task-time">${formatTime(task.due_date)}</span>
      </div>
    `).join('');
    
    lucide.createIcons();
  } catch (err) {
    console.error('Erro ao carregar tarefas:', err);
    container.innerHTML = '<p class="text-muted">Erro ao carregar tarefas.</p>';
  }
}

async function loadHotLeads() {
  const container = document.getElementById('hot-leads');
  if (!container) return;
  
  const companyId = currentUser?.company?.id;
  if (!companyId) {
    container.innerHTML = `
      <div class="empty-state-mini">
        <i data-lucide="flame"></i>
        <p>Nenhum lead quente no momento.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  try {
    const { data: leads, error } = await supabase
      .from('leads_pipeline')
      .select('id, title, mtc_id, temperature, phone')
      .eq('company_id', companyId)
      .eq('temperature', 'HOT')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (error || !leads?.length) {
      container.innerHTML = `
        <div class="empty-state-mini">
          <i data-lucide="flame"></i>
          <p>Nenhum lead quente no momento.</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }
    
    container.innerHTML = leads.map(lead => `
      <div class="lead-item-mini" onclick="window.location.hash='#/leads'">
        <div class="lead-avatar-mini">${lead.title?.charAt(0) || 'L'}</div>
        <div class="lead-info-mini">
          <span class="lead-name-mini">${lead.title}</span>
          <small>${lead.mtc_id || 'Sem ID'}</small>
        </div>
        <span class="temp-badge hot">🔥</span>
      </div>
    `).join('');
    
    lucide.createIcons();
  } catch (err) {
    console.error('Erro ao carregar leads:', err);
    container.innerHTML = '<p class="text-muted">Erro ao carregar leads.</p>';
  }
}

async function loadUpcomingEvents() {
  const container = document.getElementById('upcoming-events');
  
  const companyId = currentUser?.company?.id;
  if (!companyId) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="calendar-x"></i>
        <p>Nenhum evento próximo.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  try {
    const { data: events, error } = await supabase
      .from('internal_meetings')
      .select('*')
      .eq('company_id', companyId)
      .gte('start_time', new Date().toISOString())
      .order('start_time', { ascending: true })
      .limit(5);
    
    if (error || !events?.length) {
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="calendar-x"></i>
          <p>Nenhum evento próximo.</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }
    
    container.innerHTML = events.map(event => `
      <div class="event-item" style="border-left-color: ${getEventColor(event.scope)}">
        <div class="event-date">
          <span class="event-day">${new Date(event.start_time).getDate()}</span>
          <span class="event-month">${getMonthAbbr(new Date(event.start_time))}</span>
        </div>
        <div class="event-content">
          <span class="event-title">${event.title}</span>
          <small class="event-time">
            <i data-lucide="clock"></i>
            ${formatTime(event.start_time)} - ${formatTime(event.end_time)}
          </small>
        </div>
        <span class="event-scope-badge ${event.scope}">${getScopeLabel(event.scope)}</span>
      </div>
    `).join('');
    
    lucide.createIcons();
  } catch (err) {
    console.error('Erro ao carregar eventos:', err);
    container.innerHTML = '<p class="text-muted">Erro ao carregar eventos.</p>';
  }
}

function getEventColor(scope) {
  switch (scope) {
    case 'team': return '#3b82f6'; // Azul
    case 'sector': return '#ec4899'; // Rosa
    case 'individual': return '#10b981'; // Verde
    default: return '#8b5cf6'; // Roxo
  }
}

function getScopeLabel(scope) {
  switch (scope) {
    case 'team': return 'Equipe';
    case 'sector': return 'Setor';
    case 'individual': return 'Pessoal';
    default: return scope;
  }
}

function getMonthAbbr(date) {
  return date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function timeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Agora mesmo';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min atrás`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h atrás`;
  return `${Math.floor(seconds / 86400)} dias atrás`;
}

// Funções globais
window.dismissMessage = async function(id) {
  await supabase.from('proactive_messages').update({ is_read: true }).eq('id', id);
  document.querySelector(`[data-id="${id}"]`)?.remove();
};

window.toggleTask = async function(id) {
  const { data: task } = await supabase.from('tasks').select('status').eq('id', id).single();
  const newStatus = task?.status === 'completed' ? 'pending' : 'completed';
  await supabase.from('tasks').update({ status: newStatus }).eq('id', id);
  loadTodayTasks();
};
