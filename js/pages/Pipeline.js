import { supabase } from '../lib/supabase.js';

let currentPipeline = null;
let allLeads = [];
let pipelines = [];
let draggedCard = null;

export async function renderPipeline() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in pipeline-page">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="kanban"></i>
            Pipeline de Vendas
          </h2>
          <p class="page-subtitle">Visualize e gerencie o fluxo de negociações</p>
        </div>
        <div class="page-actions">
          <div class="pipeline-stats-mini">
            <div class="stat-badge">
              <span class="label">Total:</span>
              <span class="value" id="total-value">R$ 0,00</span>
            </div>
            <div class="stat-badge">
              <span class="label">Leads:</span>
              <span class="value" id="total-leads">0</span>
            </div>
          </div>
        </div>
      </div>

      <div id="kanban-board" class="kanban-board">
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Carregando pipeline...</p>
        </div>
      </div>
    </div>
  `;

  await loadPipelines();
  await loadLeads();
  lucide.createIcons();
}

async function loadPipelines() {
  try {
    const { data, error } = await supabase
      .from('pipelines')
      .select('*')
      .eq('nome', 'MTC')
      .single();

    if (error) throw error;
    
    currentPipeline = data;
  } catch (error) {
    console.error('Error loading pipeline:', error);
  }
}

async function loadLeads() {
  if (!currentPipeline) return;

  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .select('*')
      .eq('pipeline_id', currentPipeline.id)
      .order('data_cadastro', { ascending: false });

    if (error) throw error;
    
    allLeads = data || [];
    renderBoard();
  } catch (error) {
    console.error('Error loading leads:', error);
  }
}

function renderBoard() {
  const board = document.getElementById('kanban-board');
  const stages = currentPipeline.etapas;
  
  board.innerHTML = stages.map(stage => {
    const stageLeads = allLeads.filter(l => l.status_contato === stage);
    const totalValue = stageLeads.reduce((sum, l) => sum + (l.ticket_estimado || 0), 0);
    
    return `
      <div class="kanban-column" data-stage="${stage}">
        <div class="column-header">
          <div class="column-title">
            <h3>${stage}</h3>
            <span class="column-count">${stageLeads.length}</span>
          </div>
          <div class="column-value">
            ${totalValue > 0 ? `R$ ${totalValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}` : ''}
          </div>
        </div>
        <div class="column-cards" data-stage="${stage}">
          ${stageLeads.map(lead => renderLeadCard(lead)).join('')}
        </div>
      </div>
    `;
  }).join('');

  updateStats();
  initDragAndDrop();
  lucide.createIcons();
}

function renderLeadCard(lead) {
  const tempColor = {
    'HOT': '#ef4444',
    'WARM': '#f59e0b',
    'COLD': '#3b82f6'
  }[lead.temperatura_lead] || '#6b7280';

  return `
    <div class="lead-card" draggable="true" data-lead-id="${lead.id}">
      <div class="card-header-row">
        <h4 class="card-title">${lead.title}</h4>
        <div class="temp-badge" style="background: ${tempColor}"></div>
      </div>
      <div class="card-meta">
        ${lead.city ? `<span><i data-lucide="map-pin"></i>${lead.city}</span>` : ''}
        ${lead.phone ? `<span><i data-lucide="phone"></i>${lead.phone}</span>` : ''}
      </div>
      ${lead.ticket_estimado ? `
        <div class="card-value">R$ ${lead.ticket_estimado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</div>
      ` : ''}
      <div class="card-footer">
        <span class="card-id">${lead.mtc_id}</span>
        ${lead.score_fechamento ? `
          <span class="card-score">
            <i data-lucide="target"></i>${lead.score_fechamento}%
          </span>
        ` : ''}
      </div>
    </div>
  `;
}

function initDragAndDrop() {
  const cards = document.querySelectorAll('.lead-card');
  const columns = document.querySelectorAll('.column-cards');

  cards.forEach(card => {
    card.addEventListener('dragstart', handleDragStart);
    card.addEventListener('dragend', handleDragEnd);
  });

  columns.forEach(column => {
    column.addEventListener('dragover', handleDragOver);
    column.addEventListener('drop', handleDrop);
    column.addEventListener('dragenter', handleDragEnter);
    column.addEventListener('dragleave', handleDragLeave);
  });
}

function handleDragStart(e) {
  draggedCard = e.target;
  e.target.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
  e.target.classList.remove('dragging');
  document.querySelectorAll('.column-cards').forEach(col => {
    col.classList.remove('drag-over');
  });
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  return false;
}

function handleDragEnter(e) {
  if (e.target.classList.contains('column-cards')) {
    e.target.classList.add('drag-over');
  }
}

function handleDragLeave(e) {
  if (e.target.classList.contains('column-cards')) {
    e.target.classList.remove('drag-over');
  }
}

async function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();

  const column = e.target.closest('.column-cards');
  if (!column || !draggedCard) return;

  const newStage = column.dataset.stage;
  const leadId = draggedCard.dataset.leadId;
  
  column.classList.remove('drag-over');

  try {
    const { error } = await supabase
      .from('leads_pipeline')
      .update({ 
        status_contato: newStage,
        updated_at: new Date().toISOString()
      })
      .eq('id', leadId);

    if (error) throw error;

    // Log na timeline
    await supabase.from('timeline_events').insert({
      lead_id: leadId,
      tipo: 'status_change',
      titulo: `Status alterado para ${newStage}`,
      descricao: `Lead movido no pipeline`
    });

    await loadLeads();
  } catch (error) {
    console.error('Error updating lead:', error);
    alert('Erro ao mover lead');
  }
}

function updateStats() {
  const totalValue = allLeads.reduce((sum, l) => sum + (l.ticket_estimado || 0), 0);
  const totalLeads = allLeads.length;

  document.getElementById('total-value').textContent = 
    `R$ ${totalValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;
  document.getElementById('total-leads').textContent = totalLeads;
}
