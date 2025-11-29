import { supabase } from '../lib/supabase.js';

const COLUMNS = [
  { id: 'Entramos em Contato', title: 'Entramos em Contato', color: '#3b82f6' },
  { id: 'Qualificação', title: 'Qualificação', color: '#6366f1' },
  { id: 'Proposta', title: 'Proposta', color: '#a855f7' },
  { id: 'Negociação', title: 'Negociação', color: '#f59e0b' },
  { id: 'Fechado', title: 'Fechado', color: '#22c55e' },
  { id: 'Perdido', title: 'Perdido', color: '#ef4444' }
];

let currentDraggedCard = null;
let onCardClickCallback = null;

export function renderKanbanBoard(leads, onCardClick) {
  onCardClickCallback = onCardClick;
  
  const leadsByStatus = {};
  COLUMNS.forEach(col => leadsByStatus[col.id] = []);
  
  leads.forEach(lead => {
    if (leadsByStatus[lead.status_venda]) {
      leadsByStatus[lead.status_venda].push(lead);
    } else {
      leadsByStatus['Entramos em Contato'].push(lead);
    }
  });

  return `
    <div class="kanban-board">
      ${COLUMNS.map(col => renderColumn(col, leadsByStatus[col.id] || [])).join('')}
    </div>
  `;
}

function renderColumn(column, leads) {
  return `
    <div class="kanban-column" data-status="${column.id}">
      <div class="kanban-column-header">
        <div class="column-title">
          <div class="column-dot" style="background-color: ${column.color}"></div>
          <h3>${column.title}</h3>
        </div>
        <span class="column-count">${leads.length}</span>
      </div>
      
      <div class="kanban-cards" data-status="${column.id}">
        ${leads.length > 0 
          ? leads.map(lead => renderCard(lead)).join('') 
          : '<div class="kanban-empty">Arraste aqui</div>'
        }
      </div>
    </div>
  `;
}

function renderCard(lead) {
  const tempClass = `temp-${lead.temperatura_lead}`;
  const formattedDate = new Date(lead.data_cadastro).toLocaleDateString('pt-BR');

  return `
    <div class="kanban-card" 
         draggable="true" 
         data-lead-id="${lead.id}"
         data-status="${lead.status_venda}">
      <div class="card-temp-stripe" style="background-color: ${getTemperatureColor(lead.temperatura_lead)}"></div>
      
      <div class="card-header">
        <span class="card-temp-badge ${tempClass}">${lead.temperatura_lead}</span>
        ${lead.score_fechamento > 0 ? `<span class="card-score">${lead.score_fechamento}/10</span>` : ''}
      </div>
      
      <h4 class="card-title" title="${lead.nome_estabelecimento}">${lead.nome_estabelecimento}</h4>
      
      <div class="card-info">
        ${lead.cidade ? `
          <div class="card-info-item">
            <i data-lucide="map-pin"></i>
            <span>${lead.cidade}</span>
          </div>
        ` : ''}
        ${lead.telefone_principal ? `
          <div class="card-info-item">
            <i data-lucide="phone"></i>
            <span>${lead.telefone_principal}</span>
          </div>
        ` : ''}
      </div>

      <div class="card-footer">${formattedDate}</div>
    </div>
  `;
}

function getTemperatureColor(temp) {
  const colors = {
    'HOT': '#f87171',
    'WARM': '#fb923c',
    'COLD': '#60a5fa'
  };
  return colors[temp] || colors['COLD'];
}

export function initDragAndDrop(onStatusChange) {
  document.addEventListener('dragstart', (e) => {
    if (e.target.classList.contains('kanban-card')) {
      currentDraggedCard = e.target;
      e.target.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    }
  });

  document.addEventListener('dragend', (e) => {
    if (e.target.classList.contains('kanban-card')) {
      e.target.classList.remove('dragging');
      currentDraggedCard = null;
    }
  });

  document.addEventListener('dragover', (e) => {
    e.preventDefault();
    const cardsContainer = e.target.closest('.kanban-cards');
    if (cardsContainer && currentDraggedCard) {
      cardsContainer.classList.add('drag-over');
    }
  });

  document.addEventListener('dragleave', (e) => {
    const cardsContainer = e.target.closest('.kanban-cards');
    if (cardsContainer) {
      cardsContainer.classList.remove('drag-over');
    }
  });

  document.addEventListener('drop', async (e) => {
    e.preventDefault();
    const cardsContainer = e.target.closest('.kanban-cards');
    
    if (cardsContainer && currentDraggedCard) {
      cardsContainer.classList.remove('drag-over');
      
      const newStatus = cardsContainer.dataset.status;
      const leadId = currentDraggedCard.dataset.leadId;
      const oldStatus = currentDraggedCard.dataset.status;

      if (newStatus !== oldStatus) {
        // Update in Supabase
        const { error } = await supabase
          .from('leads_pipeline')
          .update({ status_venda: newStatus })
          .eq('id', leadId);

        if (!error) {
          onStatusChange();
        } else {
          console.error('Error updating status:', error);
        }
      }
    }
  });

  // Handle card clicks
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.kanban-card');
    if (card && onCardClickCallback) {
      const leadId = card.dataset.leadId;
      onCardClickCallback(leadId);
    }
  });
}
