import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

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
        <div class="page-actions" style="display: flex; gap: 1rem; align-items: center;">
          <select id="pipeline-selector" class="pipeline-select">
            <option value="">Carregando...</option>
          </select>
          <button class="btn btn-secondary" id="edit-pipeline-btn" title="Editar Pipeline">
            <i data-lucide="settings-2"></i>
          </button>
          <button class="btn btn-primary" id="new-pipeline-btn">
            <i data-lucide="plus"></i>
            Nova Pipeline
          </button>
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
  attachPipelineEvents();
  lucide.createIcons();
}

function attachPipelineEvents() {
  document.getElementById('pipeline-selector')?.addEventListener('change', async (e) => {
    const pipelineId = e.target.value;
    currentPipeline = pipelines.find(p => p.id === pipelineId);
    await loadLeads();
  });
  
  document.getElementById('new-pipeline-btn')?.addEventListener('click', showNewPipelineModal);
  document.getElementById('edit-pipeline-btn')?.addEventListener('click', showEditPipelineModal);
}

function showNewPipelineModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'pipeline-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 500px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">🚀 Nova Pipeline</h2>
        <button class="modal-close-btn" onclick="document.getElementById('pipeline-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content">
        <form id="new-pipeline-form">
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Nome da Pipeline</label>
            <input type="text" id="pipeline-name" required placeholder="Ex: Vendas B2B"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Cor de Fundo</label>
            <div class="color-selector" style="display: flex; gap: 0.5rem;">
              <button type="button" class="color-option active" data-color="#8b5cf6" style="width: 40px; height: 40px; border-radius: 50%; border: 3px solid white; background: #8b5cf6; box-shadow: 0 2px 8px rgba(0,0,0,0.2);"></button>
              <button type="button" class="color-option" data-color="#3b82f6" style="width: 40px; height: 40px; border-radius: 50%; border: 3px solid transparent; background: #3b82f6;"></button>
              <button type="button" class="color-option" data-color="#10b981" style="width: 40px; height: 40px; border-radius: 50%; border: 3px solid transparent; background: #10b981;"></button>
              <button type="button" class="color-option" data-color="#f59e0b" style="width: 40px; height: 40px; border-radius: 50%; border: 3px solid transparent; background: #f59e0b;"></button>
              <button type="button" class="color-option" data-color="#ef4444" style="width: 40px; height: 40px; border-radius: 50%; border: 3px solid transparent; background: #ef4444;"></button>
            </div>
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Etapas (uma por linha)</label>
            <textarea id="pipeline-stages" rows="5" placeholder="Lead&#10;Contato Inicial&#10;Qualificado&#10;Proposta Enviada&#10;Negociação&#10;Fechado"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">Lead
Contato Inicial
Qualificado
Proposta Enviada
Negociação
Fechado</textarea>
          </div>
          
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i data-lucide="plus"></i>
            Criar Pipeline
          </button>
        </form>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  // Color selector
  modal.querySelectorAll('.color-option').forEach(btn => {
    btn.addEventListener('click', () => {
      modal.querySelectorAll('.color-option').forEach(b => b.style.border = '3px solid transparent');
      btn.style.border = '3px solid white';
      btn.classList.add('active');
    });
  });
  
  // Form submit
  document.getElementById('new-pipeline-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await createPipeline();
  });
}

async function createPipeline() {
  const user = AuthService.getCurrentUser();
  const name = document.getElementById('pipeline-name').value;
  const color = document.querySelector('.color-option.active')?.dataset.color || '#8b5cf6';
  const stagesText = document.getElementById('pipeline-stages').value;
  const stages = stagesText.split('\n').map(s => s.trim()).filter(s => s);
  
  try {
    const { data, error } = await supabase.from('pipelines').insert({
      nome: name,
      etapas: stages,
      color: color,
      company_id: user?.company?.id,
      created_by: user?.id
    }).select().single();
    
    if (error) throw error;
    
    document.getElementById('pipeline-modal').remove();
    pipelines.push(data);
    currentPipeline = data;
    updatePipelineSelector();
    await loadLeads();
    
    alert('Pipeline criada com sucesso!');
  } catch (error) {
    console.error('Erro ao criar pipeline:', error);
    alert('Erro ao criar pipeline: ' + error.message);
  }
}

function showEditPipelineModal() {
  if (!currentPipeline) return;
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'edit-pipeline-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 500px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">⚙️ Editar Pipeline</h2>
        <button class="modal-close-btn" onclick="document.getElementById('edit-pipeline-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content">
        <form id="edit-pipeline-form">
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Nome</label>
            <input type="text" id="edit-pipeline-name" value="${currentPipeline.nome}" required
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Etapas</label>
            <textarea id="edit-pipeline-stages" rows="6"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">${currentPipeline.etapas.join('\n')}</textarea>
          </div>
          
          <div style="display: flex; gap: 1rem;">
            <button type="submit" class="btn btn-primary" style="flex: 1;">
              <i data-lucide="save"></i> Salvar
            </button>
            <button type="button" class="btn btn-danger-outline" onclick="deletePipeline('${currentPipeline.id}')">
              <i data-lucide="trash-2"></i> Excluir
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  document.getElementById('edit-pipeline-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await updatePipeline();
  });
}

async function updatePipeline() {
  const name = document.getElementById('edit-pipeline-name').value;
  const stagesText = document.getElementById('edit-pipeline-stages').value;
  const stages = stagesText.split('\n').map(s => s.trim()).filter(s => s);
  
  try {
    const { error } = await supabase.from('pipelines')
      .update({ nome: name, etapas: stages })
      .eq('id', currentPipeline.id);
    
    if (error) throw error;
    
    currentPipeline.nome = name;
    currentPipeline.etapas = stages;
    
    document.getElementById('edit-pipeline-modal').remove();
    updatePipelineSelector();
    renderBoard();
    
    alert('Pipeline atualizada!');
  } catch (error) {
    console.error('Erro:', error);
    alert('Erro ao atualizar: ' + error.message);
  }
}

window.deletePipeline = async function(id) {
  if (!confirm('Deseja excluir esta pipeline? Os leads não serão perdidos.')) return;
  
  try {
    const { error } = await supabase.from('pipelines').delete().eq('id', id);
    if (error) throw error;
    
    document.getElementById('edit-pipeline-modal')?.remove();
    pipelines = pipelines.filter(p => p.id !== id);
    currentPipeline = pipelines[0] || null;
    updatePipelineSelector();
    await loadLeads();
  } catch (error) {
    console.error('Erro:', error);
    alert('Erro ao excluir: ' + error.message);
  }
};

function updatePipelineSelector() {
  const selector = document.getElementById('pipeline-selector');
  if (!selector) return;
  
  selector.innerHTML = pipelines.map(p => 
    `<option value="${p.id}" ${currentPipeline?.id === p.id ? 'selected' : ''}>${p.nome}</option>`
  ).join('');
}



async function loadPipelines() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data, error } = await supabase
      .from('pipelines')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    
    pipelines = data || [];
    
    // Se não houver pipeline, criar uma padrão
    if (pipelines.length === 0 && companyId) {
      const { data: newPipeline } = await supabase.from('pipelines').insert({
        company_id: companyId,
        nome: 'Pipeline Principal',
        etapas: ['Lead', 'Contato Inicial', 'Qualificado', 'Proposta', 'Negociação', 'Fechado'],
        color: '#8b5cf6'
      }).select().single();
      
      if (newPipeline) pipelines = [newPipeline];
    }
    
    currentPipeline = pipelines[0] || null;
    updatePipelineSelector();
  } catch (error) {
    console.error('Error loading pipelines:', error);
  }
}


async function loadLeads() {
  if (!currentPipeline) return;
  
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;

  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .select('*')
      .eq('company_id', companyId)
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
