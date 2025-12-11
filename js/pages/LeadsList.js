import { supabase } from '../lib/supabase.js';
import { WhatsAppService } from '../services/WhatsAppService.js';
import { AuthService } from '../services/AuthService.js';
import { BetoScoreService } from '../services/BetoScoreService.js';

let allLeads = [];
let filteredLeads = [];
let expandedRows = new Set();
let teamMembers = []; // Para exibir nomes dos donos dos leads

// Variáveis de ordenação
let sortColumn = 'mtc_id';
let sortDirection = 'desc';

export async function renderLeadsList() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="users"></i>
            Meus Leads
          </h2>
          <p class="page-subtitle">Gerencie e acompanhe seus leads em tempo real</p>
        </div>
        <div class="page-actions">
          <div class="search-box-modern">
            <i class="search-icon" data-lucide="search"></i>
            <input 
              type="text" 
              class="search-input-modern" 
              placeholder="Buscar por nome, empresa ou telefone..."
              id="search-input"
            />
          </div>
          <div class="action-buttons">
            <button class="btn-action btn-outline" id="new-lead-btn">
              <i data-lucide="plus"></i>
              Novo Lead
            </button>
            <button class="btn-action btn-outline" id="prospect-btn">
              <i data-lucide="compass"></i>
              Prospectar
            </button>
            <button class="btn-action btn-primary-soft" id="analyze-all-btn">
              <i data-lucide="zap"></i>
              Analisar
            </button>
          </div>
        </div>


      </div>

      <!-- Filtros Avançados -->
      <div class="filters-bar glass-card">
        <div class="filter-group">
          <label>Status:</label>
          <select id="filter-status" class="filter-select">
            <option value="">Todos</option>
            <option value="NÃO CONTATADO">Não Contatado</option>
            <option value="CONTATADO">Contatado</option>
            <option value="EM NEGOCIAÇÃO">Em Negociação</option>
            <option value="Fechado">Fechado</option>
          </select>
        </div>

        <div class="filter-group">
          <label>Temperatura:</label>
          <select id="filter-temperature" class="filter-select">
            <option value="">Todas</option>
            <option value="HOT">🔴 Quente</option>
            <option value="WARM">🟠 Morno</option>
            <option value="COLD">🔵 Frio</option>
          </select>
        </div>

        <div class="filter-group">
          <label>Dono:</label>
          <select id="filter-owner" class="filter-select">
            <option value="">Todos</option>
            <option value="mine">Meus Leads</option>
            <option value="unassigned">Sem Dono</option>
          </select>
        </div>

        <button class="btn-secondary btn-sm" id="clear-filters">
          <i data-lucide="x"></i>
          Limpar Filtros
        </button>
      </div>

      <div id="leads-container">
        <div class="loader-container">
          <div class="spinner"></div>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  
  await loadLeads();
  initSearchAndFilters();
}

async function loadLeads() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) {
    console.warn('Nenhuma empresa associada ao usuário');
    allLeads = [];
    filteredLeads = [];
    renderTable();
    return;
  }
  
  try {
    // Carregar leads e membros da equipe em paralelo (filtrados por empresa)
    const [leadsResult, membersResult] = await Promise.all([
      supabase
        .from('leads_pipeline')
        .select('*')
        .eq('company_id', companyId)
        .order('data_cadastro', { ascending: false }),
      supabase
        .from('team_members')
        .select('id, full_name, email')
        .eq('company_id', companyId)
    ]);
    
    if (leadsResult.error) throw leadsResult.error;
    if (membersResult.error) throw membersResult.error;
    
    allLeads = leadsResult.data || [];
    teamMembers = membersResult.data || [];
    filteredLeads = [...allLeads];
    
    console.log(`📊 ${allLeads.length} leads carregados para empresa ${companyId}`);
    renderTable();
  } catch (error) {
    console.error('Error fetching data:', error);
    document.getElementById('leads-container').innerHTML = `
      <div class="glass-card p-8 text-center">
        <p class="text-danger">Erro ao carregar leads. Verifique a conexão.</p>
      </div>
    `;
  }
}


function renderTable() {
  const container = document.getElementById('leads-container');
  
  if (filteredLeads.length === 0) {
    container.innerHTML = `
      <div class="glass-card empty-state">
        <i data-lucide="inbox"></i>
        <h3>Nenhum lead encontrado</h3>
        <p>Importe um CSV para começar</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  // Aplicar ordenação
  sortLeads();

  container.innerHTML = `
    <div class="leads-table-container">
      <table class="leads-table">
        <thead>
          <tr>
            <th class="sortable" data-sort="mtc_id">ID ${getSortIcon('mtc_id')}</th>
            <th class="sortable" data-sort="title">Lead ${getSortIcon('title')}</th>
            <th class="sortable" data-sort="status_contato">Status ${getSortIcon('status_contato')}</th>
            <th class="sortable" data-sort="temperatura_lead">Temp ${getSortIcon('temperatura_lead')}</th>
            <th class="sortable" data-sort="beto_score">BETO ${getSortIcon('beto_score')}</th>
            <th class="sortable" data-sort="score_fechamento">Rating ${getSortIcon('score_fechamento')}</th>
            <th>Telefone</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody id="table-body">
          ${filteredLeads.map(lead => renderLeadRow(lead)).join('')}
        </tbody>
      </table>
    </div>
  `;

  lucide.createIcons();
  attachRowEvents();
  attachSortEvents();
}

function getSortIcon(column) {
  if (sortColumn !== column) return '<i data-lucide="chevrons-up-down" class="sort-icon"></i>';
  return sortDirection === 'asc' 
    ? '<i data-lucide="chevron-up" class="sort-icon active"></i>' 
    : '<i data-lucide="chevron-down" class="sort-icon active"></i>';
}

function sortLeads() {
  filteredLeads.sort((a, b) => {
    let valA = a[sortColumn];
    let valB = b[sortColumn];
    
    // Tratamento especial para BETO Score
    if (sortColumn === 'beto_score') {
      valA = a.beto_score || a.enrichment_data?.beto_analysis?.normalized_score || 0;
      valB = b.beto_score || b.enrichment_data?.beto_analysis?.normalized_score || 0;
    }
    
    // Tratamento para temperatura (ordem: HOT > WARM > COLD)
    if (sortColumn === 'temperatura_lead') {
      const tempOrder = { 'HOT': 3, 'WARM': 2, 'COLD': 1 };
      valA = tempOrder[valA] || 0;
      valB = tempOrder[valB] || 0;
    }
    
    // Tratamento para MTC ID (extrair número)
    if (sortColumn === 'mtc_id') {
      valA = parseInt((valA || '').replace(/\D/g, '')) || 0;
      valB = parseInt((valB || '').replace(/\D/g, '')) || 0;
    }
    
    // String comparison
    if (typeof valA === 'string') valA = valA?.toLowerCase() || '';
    if (typeof valB === 'string') valB = valB?.toLowerCase() || '';
    
    // Null/undefined handling
    if (valA === null || valA === undefined) valA = '';
    if (valB === null || valB === undefined) valB = '';
    
    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });
}

function attachSortEvents() {
  document.querySelectorAll('.sortable').forEach(th => {
    th.addEventListener('click', () => {
      const column = th.dataset.sort;
      
      if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        sortColumn = column;
        sortDirection = 'desc';
      }
      
      renderTable();
    });
  });
}



function renderThermometer(temperature, score) {
  const fillHeight = (score / 10) * 100;
  
  const colors = {
    'COLD': { gradient: 'linear-gradient(180deg, #60a5fa, #3b82f6)', glow: '#3b82f6' },
    'WARM': { gradient: 'linear-gradient(180deg, #fbbf24, #f59e0b)', glow: '#f59e0b' },
    'HOT': { gradient: 'linear-gradient(180deg, #f87171, #ef4444)', glow: '#ef4444' }
  };
  
  const color = colors[temperature] || colors['COLD'];
  
  return `
    <div class="thermometer-container" title="${temperature} - Score: ${score}/10">
      <div class="thermometer">
        <div class="thermometer-tube">
          <div class="thermometer-fill" style="
            height: ${fillHeight}%;
            background: ${color.gradient};
            box-shadow: 0 0 10px ${color.glow};
          "></div>
        </div>
        <div class="thermometer-bulb" style="
          background: ${color.gradient};
          box-shadow: 0 0 15px ${color.glow};
        "></div>
      </div>
      <span class="thermometer-label">${score}/10</span>
    </div>
  `;
}

/**
 * Renderiza a coluna BETO Score com termômetro e botão Analisar
 */
function renderBetoScoreColumn(lead) {
  const betoScore = lead.beto_score || lead.enrichment_data?.beto_analysis?.normalized_score;
  
  if (betoScore !== null && betoScore !== undefined) {
    // Tem score - mostra termômetro
    const fillHeight = (betoScore / 10) * 100;
    const color = betoScore >= 7 ? 'linear-gradient(180deg, #10b981, #059669)' 
                : betoScore >= 4 ? 'linear-gradient(180deg, #fbbf24, #f59e0b)'
                : 'linear-gradient(180deg, #60a5fa, #3b82f6)';
    
    return `
      <div class="beto-thermometer" title="BETO Score: ${betoScore}/10">
        <div class="beto-thermometer-tube">
          <div class="beto-thermometer-fill" style="
            height: ${fillHeight}%;
            background: ${color};
          "></div>
        </div>
        <span class="beto-score-label">${betoScore}/10</span>
      </div>
    `;
  }
  
  // Não tem score - mostra botão Analisar
  return `
    <button class="btn-analyze" data-lead-id="${lead.id}" title="Analisar com BETO Score">
      <i data-lucide="brain"></i>
      Analisar
    </button>
  `;
}


function renderLeadRow(lead) {
  const isExpanded = expandedRows.has(lead.id);
  const initials = lead.title.substring(0, 2).toUpperCase();
  const statusClass = lead.status_contato.toLowerCase().replace(/\s+/g, '-');
  const displayId = lead.mtc_id.replace(/^(mtc|MTC)-?/i, '');
  
  // Encontrar o dono do lead
  const owner = lead.assigned_to ? teamMembers.find(m => m.id == lead.assigned_to) : null;
  const currentUser = AuthService.getCurrentUser();
  const isOwnedByMe = owner && owner.id == currentUser.id;
  const canClaim = !lead.assigned_to; // Pode reivindicar se não tiver dono

  return `
    <tr class="${isExpanded ? 'expanded' : ''}" data-lead-id="${lead.id}">
      <td>
        <span class="lead-id">#${displayId}</span>
      </td>
      <td>
        <div class="lead-info">
          ${lead.image_url 
            ? `<img src="${lead.image_url}" class="lead-avatar" alt="${lead.title}">` 
            : `<div class="lead-avatar-placeholder">${initials}</div>`
          }
          <div class="lead-details">
            <h4>${lead.title}</h4>
            <p>
              <i data-lucide="map-pin"></i>
              ${lead.city || 'Sem localização'}
            </p>
            ${owner ? `
              <span class="owner-tag ${isOwnedByMe ? 'owned-by-me' : ''}">
                <i data-lucide="user"></i>
                ${owner.full_name || owner.email.split('@')[0]}
              </span>
            ` : ''}
          </div>
        </div>
      </td>
      <td>
        <span class="status-badge ${statusClass}">
          ${lead.status_contato}
        </span>
      </td>
      <td>
        ${renderThermometer(lead.temperatura_lead || 'COLD', lead.score_fechamento || 0)}
      </td>
      <td>
        <div class="beto-score-cell">
          ${renderBetoScoreColumn(lead)}
        </div>
      </td>
      <td>
        ${lead.total_score 
          ? `<div class="rating-display">
              <span>${lead.total_score.toFixed(1)}</span>
              <span class="stars">★★★★★</span>
              <span class="text-muted">(${lead.reviews_count || 0})</span>
             </div>`
          : '<span class="text-muted">Sem avaliação</span>'
        }
      </td>
      <td>${lead.phone || '-'}</td>
      <td>
        <div class="action-buttons">
          ${canClaim ? `
            <button class="action-btn claim-btn" data-lead-id="${lead.id}" title="Pegar Lead">
              <i data-lucide="hand"></i>
            </button>
          ` : isOwnedByMe ? `
            <button class="action-btn release-btn" data-lead-id="${lead.id}" title="Soltar Lead">
              <i data-lucide="hand-metal"></i>
            </button>
          ` : ''}
          <button class="action-btn whatsapp-btn" data-lead-id="${lead.id}" data-phone="${lead.phone}" data-name="${lead.title}" data-mtc="${lead.mtc_id}" title="WhatsApp">
            <i data-lucide="message-circle"></i>
          </button>
          <button class="action-btn edit-btn" data-lead-id="${lead.id}" title="Editar">
            <i data-lucide="edit-2"></i>
          </button>
          <button class="action-btn delete delete-btn" data-lead-id="${lead.id}" title="Excluir">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
    ${isExpanded ? renderExpandedRow(lead) : ''}
  `;
}

function renderExpandedRow(lead) {
  const emails = JSON.parse(lead.emails || '[]');
  const instagrams = JSON.parse(lead.instagrams || '[]');
  const facebooks = JSON.parse(lead.facebooks || '[]');
  const linkedIns = JSON.parse(lead.linkedins || '[]');

  return `
    <tr class="expanded-row">
      <td colspan="7">
        <div class="expanded-content">
          <div class="expanded-grid">
            <div class="detail-group">
              <h5>Contato</h5>
              <div class="detail-item">
                <i data-lucide="phone"></i>
                <span>${lead.phone || 'Sem telefone'}</span>
              </div>
              ${emails.map(email => `
                <div class="detail-item">
                  <i data-lucide="mail"></i>
                  <span>${email}</span>
                </div>
              `).join('')}
              ${lead.website ? `
                <div class="detail-item">
                  <i data-lucide="globe"></i>
                  <a href="${lead.website}" target="_blank">${lead.website}</a>
                </div>
              ` : ''}
            </div>

            <div class="detail-group">
              <h5>Redes Sociais</h5>
              <div class="social-links">
                ${instagrams.map(ig => `
                  <a href="${ig}" target="_blank" class="social-link">
                    <i data-lucide="instagram"></i> Instagram
                  </a>
                `).join('')}
                ${facebooks.map(fb => `
                  <a href="${fb}" target="_blank" class="social-link">
                    <i data-lucide="facebook"></i> Facebook
                  </a>
                `).join('')}
                ${linkedIns.map(li => `
                  <a href="${li}" target="_blank" class="social-link">
                    <i data-lucide="linkedin"></i> LinkedIn
                  </a>
                `).join('')}
              </div>
            </div>

            <div class="detail-group">
              <h5>Informações</h5>
              <div class="detail-item">
                <i data-lucide="calendar"></i>
                <span>Cadastrado: ${new Date(lead.data_cadastro).toLocaleDateString('pt-BR')}</span>
              </div>
              <div class="detail-item">
                <i data-lucide="thermometer"></i>
                <span>Score: ${lead.score_fechamento}/10</span>
              </div>
            </div>
          </div>

          <div class="notes-section">
            <h5>Notas</h5>
            <textarea 
              class="notes-textarea" 
              placeholder="Adicione observações sobre este lead..."
              data-lead-id="${lead.id}"
            >${lead.notas || ''}</textarea>
          </div>
        </div>
      </td>
    </tr>
  `;
}

function attachRowEvents() {
  // Expand/collapse row
  document.querySelectorAll('.leads-table tbody tr:not(.expanded-row)').forEach(row => {
    row.addEventListener('click', (e) => {
      // Ignore if clicking on buttons
      if (e.target.closest('button')) return;
      
      const leadId = row.dataset.leadId;
      if (expandedRows.has(leadId)) {
        expandedRows.delete(leadId);
      } else {
        expandedRows.add(leadId);
      }
      renderTable();
    });
  });

  // WhatsApp buttons - Abre conversa direto no WhatsApp Web
  document.querySelectorAll('.whatsapp-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const phone = btn.dataset.phone;
      
      if (!phone) {
        alert('Este lead não possui telefone cadastrado.');
        return;
      }

      // Abre diretamente no WhatsApp Web
      WhatsAppService.openChat(phone);
    });
  });

  // Delete buttons
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const leadId = btn.dataset.leadId;
      if (confirm('Tem certeza que deseja excluir este lead?')) {
        await deleteLead(leadId);
      }
    });
  });

  // Edit buttons
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const leadId = btn.dataset.leadId;
      openEditModal(leadId);
    });
  });

  // Notes autosave
  document.querySelectorAll('.notes-textarea').forEach(textarea => {
    let timeout;
    textarea.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(async () => {
        const leadId = textarea.dataset.leadId;
        await saveNotes(leadId, e.target.value);
      }, 1000);
    });
  });

  // Claim buttons (Pegar lead)
  document.querySelectorAll('.claim-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const leadId = btn.dataset.leadId;
      await claimLead(leadId);
    });
  });

  // Release buttons (Soltar lead)
  document.querySelectorAll('.release-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const leadId = btn.dataset.leadId;
      await releaseLead(leadId);
    });
  });

  // Import button
  document.getElementById('import-btn')?.addEventListener('click', () => {
    window.location.hash = '#/import';
  });

  // BETO Score Analyze buttons
  document.querySelectorAll('.btn-analyze').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const leadId = btn.dataset.leadId;
      await analyzeLeadWithBetoScore(leadId, btn);
    });
  });

  // Analyze All button
  document.getElementById('analyze-all-btn')?.addEventListener('click', analyzeAllLeads);
}

// Limites de análise por plano
const PLAN_LIMITS = {
  basic: 5,
  growth: 25,
  pro: 100,
  enterprise: 500
};

/**
 * Analisa todos os leads pendentes respeitando limite do plano
 */
async function analyzeAllLeads() {
  const user = AuthService.getCurrentUser();
  const plan = user?.company?.plan || 'basic';
  const limit = PLAN_LIMITS[plan] || PLAN_LIMITS.basic;
  
  // Filtrar leads que ainda não foram analisados
  const pendingLeads = allLeads.filter(lead => 
    !lead.beto_score && !lead.enrichment_data?.beto_analysis
  );
  
  if (pendingLeads.length === 0) {
    alert('🎉 Todos os leads já foram analisados!');
    return;
  }
  
  // Verificar quantos já foram analisados este mês
  const analyzedThisMonth = allLeads.filter(lead => {
    const analysis = lead.enrichment_data?.beto_analysis;
    if (!analysis) return false;
    const analyzedDate = new Date(analysis.analyzed_at || lead.enrichment_data?.last_analyzed);
    const now = new Date();
    return analyzedDate.getMonth() === now.getMonth() && 
           analyzedDate.getFullYear() === now.getFullYear();
  }).length;
  
  const remaining = Math.max(0, limit - analyzedThisMonth);
  
  if (remaining === 0) {
    alert(`⚠️ Você atingiu o limite de ${limit} análises/mês do plano ${plan.toUpperCase()}.\n\nFaça upgrade para analisar mais leads!`);
    return;
  }
  
  const toAnalyze = pendingLeads.slice(0, remaining);
  
  if (!confirm(`🧠 Analisar ${toAnalyze.length} leads?\n\nPlano: ${plan.toUpperCase()}\nLimite mensal: ${limit}\nJá analisados: ${analyzedThisMonth}\nRestante: ${remaining}\n\nIsso pode levar alguns minutos.`)) {
    return;
  }
  
  // Mostrar modal de progresso
  showAnalysisProgress(toAnalyze.length);
  
  let completed = 0;
  let errors = 0;
  
  for (const lead of toAnalyze) {
    try {
      updateAnalysisProgress(completed + 1, toAnalyze.length, lead.title);
      await BetoScoreService.analyzeLead(lead);
      completed++;
      
      // Atualizar lead local
      const analysis = await supabase
        .from('leads_pipeline')
        .select('beto_score, enrichment_data')
        .eq('id', lead.id)
        .single();
      
      if (analysis.data) {
        lead.beto_score = analysis.data.beto_score;
        lead.enrichment_data = analysis.data.enrichment_data;
      }
      
    } catch (error) {
      console.error('Erro ao analisar lead:', lead.title, error);
      errors++;
    }
    
    // Pequeno delay para não sobrecarregar API
    await new Promise(r => setTimeout(r, 500));
  }
  
  // Fechar modal e mostrar resultado
  closeAnalysisProgress();
  renderTable();
  
  if (errors > 0) {
    alert(`✅ Análise concluída!\n\n${completed} leads analisados com sucesso\n${errors} erros`);
  } else {
    alert(`🎉 ${completed} leads analisados com sucesso!`);
  }
}

/**
 * Modal de progresso da análise em massa
 */
function showAnalysisProgress(total) {
  const existing = document.querySelector('.analysis-progress-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.className = 'modal-overlay analysis-progress-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 450px; text-align: center;">
      <div class="modal-header">
        <h2><i data-lucide="brain"></i> Analisando Leads</h2>
      </div>
      <div class="modal-content">
        <div class="progress-animation">
          <div class="spinner-lg"></div>
        </div>
        <div class="progress-info">
          <p id="progress-current">Preparando análise...</p>
          <div class="progress-bar-container">
            <div class="progress-bar-fill" id="progress-bar" style="width: 0%"></div>
          </div>
          <p id="progress-count">0 / ${total}</p>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();
}

function updateAnalysisProgress(current, total, leadName) {
  const percent = (current / total) * 100;
  document.getElementById('progress-bar').style.width = `${percent}%`;
  document.getElementById('progress-count').textContent = `${current} / ${total}`;
  document.getElementById('progress-current').textContent = `Analisando: ${leadName}`;
}

function closeAnalysisProgress() {
  const modal = document.querySelector('.analysis-progress-modal');
  if (modal) modal.remove();
}


/**
 * Analisa um lead com BETO Score
 */
async function analyzeLeadWithBetoScore(leadId, btn) {
  const lead = allLeads.find(l => l.id === leadId);
  if (!lead) return;

  // Mostrar estado de loading
  const originalContent = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner-sm"></div> Analisando...';

  try {
    // Executar análise completa
    const analysis = await BetoScoreService.analyzeLead(lead);
    
    // Atualizar lead local
    lead.beto_score = analysis.normalized_score;
    lead.enrichment_data = {
      ...lead.enrichment_data,
      beto_analysis: analysis
    };

    // Mostrar resultado
    showBetoScoreResult(lead, analysis);
    
    // Re-renderizar tabela
    renderTable();
    
  } catch (error) {
    console.error('Erro na análise BETO Score:', error);
    btn.disabled = false;
    btn.innerHTML = originalContent;
    alert('Erro ao analisar lead. Tente novamente.');
  }
}

/**
 * Modal com resultado do BETO Score
 */
function showBetoScoreResult(lead, analysis) {
  const existing = document.querySelector('.beto-score-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.className = 'modal-overlay beto-score-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 600px;">
      <div class="modal-header">
        <h2><i data-lucide="brain"></i> BETO Score - ${lead.title}</h2>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
          <i data-lucide="x"></i>
        </button>
      </div>
      <div class="modal-content">
        <div class="beto-result-score">
          <div class="big-score ${analysis.normalized_score >= 7 ? 'high' : analysis.normalized_score >= 4 ? 'medium' : 'low'}">
            ${analysis.normalized_score}/10
          </div>
          <div class="score-label">
            Recomendação: <strong class="rec-${analysis.recommendation.toLowerCase()}">${analysis.recommendation}</strong>
          </div>
        </div>

        <div class="beto-result-section">
          <h4>📊 Análise</h4>
          <p>${analysis.reasoning}</p>
        </div>

        <div class="beto-result-section">
          <h4>✅ Pontos Fortes</h4>
          <ul class="points-list positive">
            ${(analysis.top_5_positive || []).map(p => `<li>${p}</li>`).join('')}
          </ul>
        </div>

        <div class="beto-result-section">
          <h4>⚠️ Pontos de Atenção</h4>
          <ul class="points-list negative">
            ${(analysis.top_5_negative || []).map(p => `<li>${p}</li>`).join('')}
          </ul>
        </div>

        <div class="beto-result-section">
          <h4>💡 Próximo Passo</h4>
          <p class="suggested-action">${analysis.suggested_action}</p>
        </div>

        <div class="modal-actions">
          <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Fechar</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();
}



async function deleteLead(id) {
  try {
    const { error } = await supabase.from('leads_pipeline').delete().eq('id', id);
    if (error) throw error;
    await loadLeads();
  } catch (error) {
    console.error('Error deleting lead:', error);
    alert('Erro ao excluir lead');
  }
}

async function saveNotes(id, notes) {
  try {
    await supabase.from('leads_pipeline').update({ notas: notes }).eq('id', id);
  } catch (error) {
    console.error('Error saving notes:', error);
  }
}

function initSearchAndFilters() {
  const searchInput = document.getElementById('search-input');
  const filterStatus = document.getElementById('filter-status');
  const filterTemperature = document.getElementById('filter-temperature');
  const filterOwner = document.getElementById('filter-owner');
  const clearFiltersBtn = document.getElementById('clear-filters');

  // Função para aplicar todos os filtros
  const applyFilters = () => {
    const searchTerm = searchInput.value.toLowerCase();
    const statusFilter = filterStatus.value;
    const temperatureFilter = filterTemperature.value;
    const ownerFilter = filterOwner.value;
    const currentUser = AuthService.getCurrentUser();

    filteredLeads = allLeads.filter(lead => {
      // Filtro de busca
      const matchesSearch = !searchTerm || 
        lead.title.toLowerCase().includes(searchTerm) || 
        lead.mtc_id.toLowerCase().includes(searchTerm) ||
        (lead.city && lead.city.toLowerCase().includes(searchTerm));

      // Filtro de status
      const matchesStatus = !statusFilter || lead.status_contato === statusFilter;

      // Filtro de temperatura
      const matchesTemperature = !temperatureFilter || lead.temperatura_lead === temperatureFilter;

      // Filtro de dono
      let matchesOwner = true;
      if (ownerFilter === 'mine') {
        matchesOwner = lead.assigned_to == currentUser.id;
      } else if (ownerFilter === 'unassigned') {
        matchesOwner = !lead.assigned_to;
      }

      return matchesSearch && matchesStatus && matchesTemperature && matchesOwner;
    });

    renderTable();
  };

  // Event listeners
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }

  if (filterStatus) {
    filterStatus.addEventListener('change', applyFilters);
  }

  if (filterTemperature) {
    filterTemperature.addEventListener('change', applyFilters);
  }

  if (filterOwner) {
    filterOwner.addEventListener('change', applyFilters);
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
      searchInput.value = '';
      filterStatus.value = '';
      filterTemperature.value = '';
      filterOwner.value = '';
      applyFilters();
    });
  }
}

// Reivindicar lead
async function claimLead(leadId) {
  const currentUser = AuthService.getCurrentUser();
  
  try {
    const { error } = await supabase
      .from('leads_pipeline')
      .update({ assigned_to: currentUser.id })
      .eq('id', leadId);
    
    if (error) throw error;
    
    alert(`✅ Lead reivindicado com sucesso! Agora você é responsável por este lead.`);
    await loadLeads(); // Recarregar para atualizar a visualização
  } catch (error) {
    console.error('Error claiming lead:', error);
    alert('❌ Erro ao reivindicar lead');
  }
}

// Soltar lead (desvincular)
async function releaseLead(leadId) {
  if (!confirm('Deseja realmente soltar este lead? Ele ficará disponível para outros membros da equipe.')) return;
  
  try {
    const { error } = await supabase
      .from('leads_pipeline')
      .update({ assigned_to: null })
      .eq('id', leadId);
    
    if (error) throw error;
    
    alert(`✅ Lead solto com sucesso! Agora ele está disponível para a equipe.`);
    await loadLeads(); // Recarregar para atualizar a visualização
  } catch (error) {
    console.error('Error releasing lead:', error);
    alert('❌ Erro ao soltar lead');
  }
}

// Modal de edição de lead
function openEditModal(leadId) {
  const lead = allLeads.find(l => l.id === leadId);
  if (!lead) return;
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 600px;">
      <div class="modal-header">
        <h3>Editar Lead: ${lead.title}</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">
          <i data-lucide="x"></i>
        </button>
      </div>

      <form id="edit-lead-form">
        <div class="form-row">
          <div class="form-group">
            <label>Nome do Lead</label>
            <input type="text" id="edit-title" value="${lead.title}" required>
          </div>
          
          <div class="form-group">
            <label>Cidade</label>
            <input type="text" id="edit-city" value="${lead.city || ''}" placeholder="Ex: São Paulo">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Telefone</label>
            <input type="tel" id="edit-phone" value="${lead.phone || ''}" placeholder="(11) 99999-9999">
          </div>
          
          <div class="form-group">
            <label>Status</label>
            <select id="edit-status">
              <option value="NÃO CONTATADO" ${lead.status_contato === 'NÃO CONTATADO' ? 'selected' : ''}>Não Contatado</option>
              <option value="CONTATADO" ${lead.status_contato === 'CONTATADO' ? 'selected' : ''}>Contatado</option>
              <option value="EM NEGOCIAÇÃO" ${lead.status_contato === 'EM NEGOCIAÇÃO' ? 'selected' : ''}>Em Negociação</option>
              <option value="Fechado" ${lead.status_contato === 'Fechado' ? 'selected' : ''}>Fechado</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Temperatura</label>
            <select id="edit-temperature">
              <option value="COLD" ${lead.temperatura_lead === 'COLD' ? 'selected' : ''}>🔵 Frio</option>
              <option value="WARM" ${lead.temperatura_lead === 'WARM' ? 'selected' : ''}>🟠 Morno</option>
              <option value="HOT" ${lead.temperatura_lead === 'HOT' ? 'selected' : ''}>🔴 Quente</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Score de Fechamento (0-10)</label>
            <input type="number" id="edit-score" value="${lead.score_fechamento || 0}" min="0" max="10">
          </div>
        </div>

        <button type="submit" class="btn-primary btn-block">Salvar Alterações</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();

  document.getElementById('edit-lead-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const updates = {
      title: document.getElementById('edit-title').value,
      city: document.getElementById('edit-city').value,
      phone: document.getElementById('edit-phone').value,
      status_contato: document.getElementById('edit-status').value,
      temperatura_lead: document.getElementById('edit-temperature').value,
      score_fechamento: parseInt(document.getElementById('edit-score').value)
    };

    try {
      const { error } = await supabase
        .from('leads_pipeline')
        .update(updates)
        .eq('id', leadId);

      if (error) throw error;

      alert('✅ Lead atualizado com sucesso!');
      modal.remove();
      await loadLeads();
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('❌ Erro ao atualizar lead');
    }
  });
}

// ========== CRIAR NOVO LEAD ==========

// Modal de criação de novo lead
function openNewLeadModal() {
  const modalHTML = `
    <div class="modal-overlay" id="new-lead-modal">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3><i data-lucide="user-plus"></i> Novo Lead</h3>
          <button class="modal-close" onclick="document.getElementById('new-lead-modal').remove()">
            <i data-lucide="x"></i>
          </button>
        </div>
        
        <form id="new-lead-form" class="modal-body">
          <div class="form-grid">
            <!-- Informações Básicas -->
            <div class="form-section">
              <h4><i data-lucide="user"></i> Informações Básicas</h4>
              
              <div class="form-group">
                <label>Nome Completo *</label>
                <input type="text" name="name" class="form-input" placeholder="Ex: João Silva" required />
              </div>
              
              <div class="form-group">
                <label>Email</label>
                <input type="email" name="email" class="form-input" placeholder="joao@empresa.com" />
              </div>
              
              <div class="form-group">
                <label>Telefone *</label>
                <input type="tel" name="phone" class="form-input" placeholder="(11) 98765-4321" required />
              </div>
            </div>
            
            <!-- Informações da Empresa -->
            <div class="form-section">
              <h4><i data-lucide="building"></i> Empresa</h4>
              
              <div class="form-group">
                <label>Nome da Empresa</label>
                <input type="text" name="company" class="form-input" placeholder="Ex: Tech Solutions" />
              </div>
              
              <div class="form-group">
                <label>Cargo</label>
                <input type="text" name="position" class="form-input" placeholder="Ex: Gerente de Vendas" />
              </div>
              
              <div class="form-group">
                <label>Website</label>
                <input type="url" name="website" class="form-input" placeholder="https://empresa.com" />
              </div>
            </div>
            
            <!-- Detalhes do Lead -->
            <div class="form-section full-width">
              <h4><i data-lucide="bar-chart"></i> Detalhes</h4>
              
              <div class="form-row">
                <div class="form-group">
                  <label>Status</label>
                  <select name="status" class="form-input">
                    <option value="NÃO CONTATADO">Não Contatado</option>
                    <option value="CONTATADO">Contatado</option>
                    <option value="EM NEGOCIAÇÃO">Em Negociação</option>
                    <option value="Fechado">Fechado</option>
                  </select>
                </div>
                
                <div class="form-group">
                  <label>Origem</label>
                  <select name="origin" class="form-input">
                    <option value="WEBSITE">Website</option>
                    <option value="INDICAÇÃO">Indicação</option>
                    <option value="REDE SOCIAL">Rede Social</option>
                    <option value="EVENTO">Evento</option>
                    <option value="COLD CALL">Cold Call</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
              </div>
              
              <div class="form-group">
                <label>Notas</label>
                <textarea 
                  name="notes" 
                  class="form-input" 
                  rows="3" 
                  placeholder="Adicione observações sobre o lead..."
                ></textarea>
              </div>
            </div>
          </div>
        </form>
        
        <div class="modal-footer">
          <button 
            type="button" 
            class="btn btn-secondary" 
            onclick="document.getElementById('new-lead-modal').remove()"
          >
            Cancelar
          </button>
          <button type="submit" form="new-lead-form" class="btn btn-primary">
            <i data-lucide="save"></i>
            Criar Lead
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  lucide.createIcons();
  
  // Event listener para o formulário
  document.getElementById('new-lead-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await createNewLead(new FormData(e.target));
  });
}

// Função para criar o lead no banco
async function createNewLead(formData) {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) {
    alert('❌ Erro: Empresa não encontrada');
    return;
  }
  
  const leadData = {
    company_id: companyId,
    name: formData.get('name'),
    email: formData.get('email') || null,
    phone: formData.get('phone'),
    company: formData.get('company') || null,
    position: formData.get('position') || null,
    website: formData.get('website') || null,
    status: formData.get('status'),
    origin: formData.get('origin'),
    notes: formData.get('notes') || null,
    created_by: user.id,
    temperature: 'COLD', // Padrão inicial
  };
  
  try {
    const { data, error} = await supabase
      .from('leads_pipeline')
      .insert([leadData])
      .select()
      .single();
    
    if (error) throw error;
    
    alert('✅ Lead criado com sucesso!');
    document.getElementById('new-lead-modal').remove();
    await loadLeads();
  } catch (error) {
    console.error('Error creating lead:', error);
    alert('❌ Erro ao criar lead: ' + error.message);
  }
}

// Adicionar event listener ao botão "Novo Lead"
document.addEventListener('click', (e) => {
  if (e.target.closest('#new-lead-btn')) {
    openNewLeadModal();
  }
  
  if (e.target.closest('#prospect-btn')) {
    openProspectModal();
  }
  
  if (e.target.closest('#import-btn')) {
    openImportCSVModal();
  }
});

// ========== PROSPECTAR LEADS (APIFY) ==========

function openProspectModal() {
  const modalHTML = `
    <div class="modal-overlay" id="prospect-modal">
      <div class="modal-content modal-md">
        <div class="modal-header">
          <h3><i data-lucide="search"></i> Prospectar Leads</h3>
          <button class="modal-close" onclick="document.getElementById('prospect-modal').remove()">
            <i data-lucide="x"></i>
          </button>
        </div>
        
        <form id="prospect-form" class="modal-body">
          <div class="prospect-info">
            <i data-lucide="info"></i>
            <p>Busque leads qualificados no Google Maps por nicho, região e categoria.</p>
          </div>
          
          <div class="form-group">
            <label>Termo de Busca *</label>
            <input 
              type="text" 
              name="query" 
              class="form-input" 
              placeholder="Ex: restaurantes em São Paulo"
              required 
            />
            <small>Exemplos: "academias em Curitiba", "dentistas no Rio"</small>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label>Quantidade Máxima</label>
              <select name="maxResults" class="form-input">
                <option value="10">10 leads</option>
                <option value="20" selected>20 leads</option>
                <option value="50">50 leads</option>
                <option value="100">100 leads</option>
              </select>
            </div>
            
            <div class="form-group">
              <label>Idioma</label>
              <select name="language" class="form-input">
                <option value="pt" selected>Português</option>
                <option value="en">English</option>
                <option value="es">Español</option>
              </select>
            </div>
          </div>
        </form>
        
        <div class="modal-footer">
          <button 
            type="button" 
            class="btn btn-secondary" 
            onclick="document.getElementById('prospect-modal').remove()"
          >
            Cancelar
          </button>
          <button type="submit" form="prospect-form" class="btn btn-purple">
            <i data-lucide="rocket"></i>
            Iniciar Prospecção
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  lucide.createIcons();
  
  document.getElementById('prospect-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    await startProspecting({
      query: formData.get('query'),
      maxResults: parseInt(formData.get('maxResults')),
      language: formData.get('language')
    });
  });
}

async function startProspecting(params) {
  // Fechar modal de configuração
  document.getElementById('prospect-modal').remove();
  
  // Abrir modal de progresso
  showProspectProgress();
  
  // Importar serviço
  const { ApifyService } = await import('../services/ApifyService.js');
  
  try {
    const leads = await ApifyService.prospectLeads(params, (progress) => {
      updateProspectProgress(progress);
    });
    
    // Importar leads encontrados
    await importProspectedLeads(leads);
    
  } catch (error) {
    console.error('Erro na prospecção:', error);
    updateProspectProgress({ 
      stage: 'error', 
      message: 'Erro: ' + error.message 
    });
  }
}

function showProspectProgress() {
  const progressHTML = `
    <div class="modal-overlay" id="prospect-progress-modal">
      <div class="modal-content modal-sm">
        <div class="modal-header">
          <h3><i data-lucide="loader"></i> Prospectando...</h3>
        </div>
        
        <div class="modal-body">
          <div class="progress-container">
            <div class="progress-spinner">
              <div class="spinner"></div>
            </div>
            <p id="progress-message">Iniciando prospecção...</p>
            <p id="progress-count" class="progress-count">0 leads encontrados</p>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', progressHTML);
  lucide.createIcons();
}

function updateProspectProgress(progress) {
  const messageEl = document.getElementById('progress-message');
  const countEl = document.getElementById('progress-count');
  
  if (!messageEl) return;
  
  messageEl.textContent = progress.message;
  
  if (progress.count !== undefined) {
    countEl.textContent = `${progress.count} leads encontrados`;
  }
  
  if (progress.stage === 'error') {
    messageEl.style.color = '#ef4444';
    setTimeout(() => {
      document.getElementById('prospect-progress-modal')?.remove();
    }, 3000);
  }
  
  if (progress.stage === 'completed') {
    // Será fechado após importação
  }
}

async function importProspectedLeads(leads) {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId || leads.length === 0) {
    document.getElementById('prospect-progress-modal')?.remove();
    alert('Nenhum lead encontrado.');
    return;
  }
  
  updateProspectProgress({ 
    stage: 'importing', 
    message: `Importando ${leads.length} leads...` 
  });
  
  const leadsToImport = leads.map(lead => ({
    ...lead,
    company_id: companyId,
    status: 'NÃO CONTATADO',
    temperature: 'COLD',
    created_by: user.id
  }));
  
  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .insert(leadsToImport)
      .select();
    
    if (error) throw error;
    
    document.getElementById('prospect-progress-modal')?.remove();
    alert(`✅ ${data.length} leads importados com sucesso!`);
    await loadLeads();
    
  } catch (error) {
    console.error('Erro ao importar leads:', error);
    document.getElementById('prospect-progress-modal')?.remove();
    alert('❌ Erro ao importar leads: ' + error.message);
  }
}

// ========== IMPORTAR CSV ==========

function openImportCSVModal() {
  const modalHTML = `
    <div class="modal-overlay" id="import-csv-modal">
      <div class="modal-content modal-sm">
        <div class="modal-header">
          <h3><i data-lucide="upload"></i> Importar CSV</h3>
          <button class="modal-close" onclick="document.getElementById('import-csv-modal').remove()">
            <i data-lucide="x"></i>
          </button>
        </div>
        
        <div class="modal-body">
          <div class="prospect-info">
            <i data-lucide="info"></i>
            <p>O arquivo deve ter as colunas: nome, email, telefone, empresa</p>
          </div>
          
          <div class="file-upload-area" id="file-upload-area">
            <i data-lucide="upload-cloud"></i>
            <p>Arraste o arquivo CSV aqui</p>
            <span>ou</span>
            <input 
              type="file" 
              id="csv-file-input" 
              accept=".csv"
              style="display: none"
            />
            <button class="btn-outline btn-action" onclick="document.getElementById('csv-file-input').click()">
              Selecionar Arquivo
            </button>
          </div>
        </div>
        
        <div class="modal-footer">
          <button 
            type="button" 
            class="btn btn-secondary" 
            onclick="document.getElementById('import-csv-modal').remove()"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  lucide.createIcons();
  
  // Event listener para o input de arquivo
  document.getElementById('csv-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      await processCSVFile(file);
    }
  });
}

async function processCSVFile(file) {
  const reader = new FileReader();
  
  reader.onload = async (e) => {
    const text = e.target.result;
    const leads = parseCSV(text);
    
    if (leads.length === 0) {
      alert('❌ Nenhum lead encontrado no arquivo');
      return;
    }
    
    document.getElementById('import-csv-modal').remove();
    await importCSVLeads(leads);
  };
  
  reader.readAsText(file);
}

function parseCSV(text) {
  const lines = text.split('\n');
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  
  const leads = [];
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    const values = lines[i].split(',');
    const lead = {};
    
    headers.forEach((header, index) => {
      lead[header] = values[index]?.trim() || null;
    });
    
    if (lead.nome || lead.name) {
      leads.push({
        name: lead.nome || lead.name,
        email: lead.email,
        phone: lead.telefone || lead.phone,
        company: lead.empresa || lead.company,
        origin: 'CSV',
        status: 'NÃO CONTATADO',
        temperature: 'COLD'
      });
    }
  }
  
  return leads;
}

async function importCSVLeads(leads) {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) {
    alert('❌ Erro: Empresa não encontrada');
    return;
  }
  
  const leadsToImport = leads.map(lead => ({
    ...lead,
    company_id: companyId,
    created_by: user.id
  }));
  
  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .insert(leadsToImport)
      .select();
    
    if (error) throw error;
    
    alert(`✅ ${data.length} leads importados com sucesso!`);
    await loadLeads();
    
  } catch (error) {
    console.error('Erro ao importar CSV:', error);
    alert('❌ Erro ao importar: ' + error.message);
  }
}
