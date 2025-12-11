// =====================================================
// PAINEL DE SUGESTÕES - Exclusivo para Líder/Admin
// Insights e recomendações do Beto baseados em dados da equipe
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let currentUser = null;
let insights = [];
let accessRequests = [];

export async function renderLeaderPanel() {
  const container = document.getElementById('page-container');
  currentUser = AuthService.getCurrentUser();
  
  // Verificar se é admin/líder
  if (currentUser?.role !== 'admin') {
    container.innerHTML = `
      <div class="animate-fade-in access-denied">
        <div class="access-denied-content">
          <i data-lucide="shield-x"></i>
          <h2>Acesso Restrito</h2>
          <p>Este painel é exclusivo para a conta líder da empresa.</p>
          <a href="#/" class="btn btn-primary">Voltar ao início</a>
        </div>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  container.innerHTML = `
    <div class="animate-fade-in leader-panel">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="brain"></i>
            Painel do Líder
          </h2>
          <p class="page-subtitle">Insights e sugestões do Beto para tomada de decisão</p>
        </div>
        <div class="page-actions">
          <button class="btn-action btn-outline" id="refresh-insights">
            <i data-lucide="refresh-cw"></i>
            Atualizar
          </button>
          <button class="btn-action btn-primary-soft" id="generate-analysis">
            <i data-lucide="sparkles"></i>
            Gerar Análise
          </button>
        </div>
      </div>
      
      <!-- Cards de Resumo -->
      <div class="leader-metrics">
        <div class="metric-card critical">
          <div class="metric-icon"><i data-lucide="alert-triangle"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="critical-count">0</span>
            <span class="metric-label">Alertas Críticos</span>
          </div>
        </div>
        <div class="metric-card pending">
          <div class="metric-icon"><i data-lucide="clock"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="pending-requests">0</span>
            <span class="metric-label">Solicitações</span>
          </div>
        </div>
        <div class="metric-card insights">
          <div class="metric-icon"><i data-lucide="lightbulb"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="total-insights">0</span>
            <span class="metric-label">Insights Novos</span>
          </div>
        </div>
        <div class="metric-card team">
          <div class="metric-icon"><i data-lucide="users"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="team-health">-</span>
            <span class="metric-label">Saúde da Equipe</span>
          </div>
        </div>
      </div>
      
      <!-- Tabs de Navegação -->
      <div class="leader-tabs">
        <button class="leader-tab active" data-tab="insights">
          <i data-lucide="lightbulb"></i>
          Insights do Beto
        </button>
        <button class="leader-tab" data-tab="requests">
          <i data-lucide="shield-question"></i>
          Solicitações de Acesso
        </button>
        <button class="leader-tab" data-tab="team">
          <i data-lucide="activity"></i>
          Performance da Equipe
        </button>
      </div>
      
      <!-- Conteúdo das Tabs -->
      <div class="leader-content">
        <!-- Tab: Insights -->
        <div class="leader-tab-content active" id="tab-insights">
          <div id="insights-list" class="insights-list">
            <div class="loader-container">
              <div class="spinner"></div>
            </div>
          </div>
        </div>
        
        <!-- Tab: Solicitações -->
        <div class="leader-tab-content" id="tab-requests">
          <div id="requests-list" class="requests-list">
            <div class="loader-container">
              <div class="spinner"></div>
            </div>
          </div>
        </div>
        
        <!-- Tab: Performance -->
        <div class="leader-tab-content" id="tab-team">
          <div id="team-performance" class="team-performance">
            <div class="loader-container">
              <div class="spinner"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  lucide.createIcons();
  initLeaderPanelEvents();
  
  // Carregar dados
  await Promise.all([
    loadInsights(),
    loadAccessRequests(),
    loadTeamPerformance()
  ]);
}

function initLeaderPanelEvents() {
  // Tabs
  document.querySelectorAll('.leader-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.leader-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.leader-tab-content').forEach(c => c.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`)?.classList.add('active');
    });
  });
  
  // Refresh
  document.getElementById('refresh-insights')?.addEventListener('click', async () => {
    await loadInsights();
    await loadAccessRequests();
  });
  
  // Gerar Análise
  document.getElementById('generate-analysis')?.addEventListener('click', generateAIAnalysis);
}

async function loadInsights() {
  const container = document.getElementById('insights-list');
  if (!container) return;
  
  try {
    const { data, error } = await supabase
      .from('beto_leader_insights')
      .select('*')
      .eq('company_id', currentUser?.company?.id)
      .eq('is_dismissed', false)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(20);
    
    if (error) throw error;
    
    insights = data || [];
    
    // Atualizar métricas
    const critical = insights.filter(i => i.priority === 'critical' || i.priority === 'high').length;
    const unread = insights.filter(i => !i.is_read).length;
    document.getElementById('critical-count').textContent = critical;
    document.getElementById('total-insights').textContent = unread;
    
    renderInsightsList();
  } catch (err) {
    console.log('Tabela ainda não existe ou erro:', err.message);
    renderExampleInsights();
  }
}

function renderExampleInsights() {
  const container = document.getElementById('insights-list');
  
  // Dados de exemplo para demonstração
  const exampleInsights = [
    {
      id: 'demo-1',
      priority: 'high',
      insight_type: 'performance',
      title: '⚠️ Colaborador com baixa performance',
      message: 'A Aline performou mal esta semana, entregou apenas 2 de 9 tarefas. Está impraticável. Você considera ela no processo indispensável?',
      suggested_actions: [
        { action: 'investigate', label: 'Investigar causas' },
        { action: 'discuss', label: 'Agendar conversa' },
        { action: 'replace', label: 'Buscar substituto' }
      ],
      created_at: new Date().toISOString()
    },
    {
      id: 'demo-2',
      priority: 'medium',
      insight_type: 'mood',
      title: '😟 Sentimento de desvalorização detectado',
      message: 'Baseado nas conversas com Beto, a Aline parece se sentir desvalorizada na empresa. Temos dois cenários: dispensar ou reconhecer/efetivar.',
      suggested_actions: [
        { action: 'recognize', label: 'Reconhecer trabalho' },
        { action: 'promote', label: 'Considerar promoção' },
        { action: 'dismiss', label: 'Iniciar desligamento' }
      ],
      created_at: new Date(Date.now() - 3600000).toISOString()
    },
    {
      id: 'demo-3',
      priority: 'low',
      insight_type: 'suggestion',
      title: '💡 Sugestão de engajamento',
      message: 'Recebi 20% menos mensagens esta semana. Acho que devemos conscientizar a equipe que estou aqui para ajudar. Não podem esquecer que sou o maior apoio possível!',
      suggested_actions: [
        { action: 'communicate', label: 'Enviar comunicado' },
        { action: 'training', label: 'Treinamento de uso' }
      ],
      created_at: new Date(Date.now() - 7200000).toISOString()
    }
  ];
  
  container.innerHTML = `
    <div class="demo-banner">
      <i data-lucide="info"></i>
      <div>
        <strong>Modo Demonstração</strong>
        <p>Execute a migração SQL para ativar insights reais: <code>database/V2_LEADER_INSIGHTS.sql</code></p>
      </div>
    </div>
    
    ${exampleInsights.map(insight => renderInsightCard(insight)).join('')}
  `;
  
  lucide.createIcons();
}

function renderInsightsList() {
  const container = document.getElementById('insights-list');
  
  if (insights.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="sparkles"></i>
        <h3>Nenhum insight pendente</h3>
        <p>O Beto está monitorando e criará insights automaticamente.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  container.innerHTML = insights.map(insight => renderInsightCard(insight)).join('');
  lucide.createIcons();
}

function renderInsightCard(insight) {
  const priorityColors = {
    critical: '#ef4444',
    high: '#f59e0b',
    medium: '#3b82f6',
    low: '#10b981'
  };
  
  const priorityLabels = {
    critical: '🔴 Crítico',
    high: '🟠 Alto',
    medium: '🔵 Médio',
    low: '🟢 Baixo'
  };
  
  const typeIcons = {
    performance: 'trending-down',
    mood: 'heart',
    suggestion: 'lightbulb',
    alert: 'alert-triangle',
    opportunity: 'rocket',
    risk: 'shield-alert',
    team_dynamic: 'users',
    resource: 'package'
  };
  
  const actions = typeof insight.suggested_actions === 'string' 
    ? JSON.parse(insight.suggested_actions) 
    : insight.suggested_actions || [];
  
  return `
    <div class="insight-card" data-id="${insight.id}" style="border-left-color: ${priorityColors[insight.priority]}">
      <div class="insight-header">
        <div class="insight-icon">
          <i data-lucide="${typeIcons[insight.insight_type] || 'info'}"></i>
        </div>
        <div class="insight-meta">
          <span class="insight-priority" style="background: ${priorityColors[insight.priority]}20; color: ${priorityColors[insight.priority]}">
            ${priorityLabels[insight.priority]}
          </span>
          <span class="insight-time">${timeAgo(new Date(insight.created_at))}</span>
        </div>
      </div>
      
      <h4 class="insight-title">${insight.title}</h4>
      <p class="insight-message">${insight.message}</p>
      
      ${actions.length > 0 ? `
        <div class="insight-actions">
          ${actions.map(action => `
            <button class="insight-action-btn" onclick="handleInsightAction('${insight.id}', '${action.action}')">
              ${action.label}
            </button>
          `).join('')}
          <button class="insight-action-btn dismiss" onclick="dismissInsight('${insight.id}')">
            Dispensar
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

async function loadAccessRequests() {
  const container = document.getElementById('requests-list');
  if (!container) return;
  
  try {
    const { data, error } = await supabase
      .from('beto_access_requests')
      .select('*')
      .eq('company_id', currentUser?.company?.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    accessRequests = data || [];
    document.getElementById('pending-requests').textContent = accessRequests.length;
    
    renderAccessRequests();
  } catch (err) {
    console.log('Tabela ainda não existe:', err.message);
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="shield-check"></i>
        <h3>Nenhuma solicitação pendente</h3>
        <p>Solicitações de acesso aparecerão aqui quando colaboradores pedirem permissões.</p>
      </div>
    `;
    lucide.createIcons();
  }
}

function renderAccessRequests() {
  const container = document.getElementById('requests-list');
  
  if (accessRequests.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="shield-check"></i>
        <h3>Nenhuma solicitação pendente</h3>
        <p>Tudo seguro por aqui!</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  container.innerHTML = accessRequests.map(req => `
    <div class="request-card" data-id="${req.id}">
      <div class="request-header">
        <span class="requester-name">${req.requester_name}</span>
        <span class="request-type">${req.request_type}</span>
      </div>
      <p class="request-description">${req.request_description}</p>
      ${req.beto_analysis ? `
        <div class="beto-analysis">
          <strong>Análise do Beto:</strong>
          <p>${req.beto_analysis}</p>
          <span class="recommendation ${req.beto_recommendation}">
            Recomendação: ${req.beto_recommendation === 'approve' ? 'Aprovar' : req.beto_recommendation === 'deny' ? 'Negar' : 'Investigar'}
          </span>
        </div>
      ` : ''}
      <div class="request-actions">
        <button class="btn btn-success" onclick="approveRequest('${req.id}')">
          <i data-lucide="check"></i> Aprovar
        </button>
        <button class="btn btn-danger" onclick="denyRequest('${req.id}')">
          <i data-lucide="x"></i> Negar
        </button>
      </div>
    </div>
  `).join('');
  
  lucide.createIcons();
}

async function loadTeamPerformance() {
  const container = document.getElementById('team-performance');
  if (!container) return;
  
  // Por enquanto, exibir dados de exemplo
  container.innerHTML = `
    <div class="team-grid">
      <div class="team-member-card">
        <div class="member-avatar">JD</div>
        <div class="member-info">
          <h4>João da Silva</h4>
          <span class="member-role">Vendedor</span>
        </div>
        <div class="member-stats">
          <div class="stat good">
            <span>85%</span>
            <small>Tarefas</small>
          </div>
          <div class="stat good">
            <span>😊</span>
            <small>Humor</small>
          </div>
        </div>
      </div>
      
      <div class="team-member-card warning">
        <div class="member-avatar">AL</div>
        <div class="member-info">
          <h4>Aline Costa</h4>
          <span class="member-role">Vendedora</span>
        </div>
        <div class="member-stats">
          <div class="stat bad">
            <span>22%</span>
            <small>Tarefas</small>
          </div>
          <div class="stat bad">
            <span>😔</span>
            <small>Humor</small>
          </div>
        </div>
      </div>
      
      <div class="team-member-card">
        <div class="member-avatar">MR</div>
        <div class="member-info">
          <h4>Maria Ribeiro</h4>
          <span class="member-role">Gerente</span>
        </div>
        <div class="member-stats">
          <div class="stat good">
            <span>92%</span>
            <small>Tarefas</small>
          </div>
          <div class="stat good">
            <span>😊</span>
            <small>Humor</small>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.getElementById('team-health').textContent = '75%';
}

async function generateAIAnalysis() {
  alert('🧠 O Beto está analisando os dados da equipe...\n\nEsta funcionalidade requer integração com a API de IA para gerar insights reais.');
}

function timeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Agora';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

// Funções globais
window.handleInsightAction = async function(id, action) {
  console.log('Ação:', action, 'no insight:', id);
  alert(`Ação "${action}" será executada. Esta funcionalidade será implementada.`);
};

window.dismissInsight = async function(id) {
  if (id.startsWith('demo-')) {
    document.querySelector(`[data-id="${id}"]`)?.remove();
    return;
  }
  
  try {
    await supabase
      .from('beto_leader_insights')
      .update({ is_dismissed: true })
      .eq('id', id);
    
    await loadInsights();
  } catch (err) {
    console.error('Erro ao dispensar:', err);
  }
};

window.approveRequest = async function(id) {
  try {
    await supabase
      .from('beto_access_requests')
      .update({ 
        status: 'approved',
        decided_by: currentUser?.id,
        decided_at: new Date().toISOString()
      })
      .eq('id', id);
    
    await loadAccessRequests();
    alert('✅ Solicitação aprovada!');
  } catch (err) {
    console.error('Erro ao aprovar:', err);
  }
};

window.denyRequest = async function(id) {
  try {
    await supabase
      .from('beto_access_requests')
      .update({ 
        status: 'denied',
        decided_by: currentUser?.id,
        decided_at: new Date().toISOString()
      })
      .eq('id', id);
    
    await loadAccessRequests();
    alert('❌ Solicitação negada!');
  } catch (err) {
    console.error('Erro ao negar:', err);
  }
};
