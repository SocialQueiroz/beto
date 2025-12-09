import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';
import { renderKanbanBoard, initDragAndDrop } from '../components/KanbanBoard.js';
import { renderModal, initModalEvents } from '../components/LeadModal.js';

let allLeads = [];

export async function renderDashboard() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="layout-dashboard"></i>
            Dashboard
          </h2>
          <p class="page-subtitle">Visão geral do seu pipeline de vendas</p>
        </div>
      </div>
      
      <div id="kanban-container">
        <div class="loader-container">
          <div class="spinner"></div>
        </div>
      </div>
    </div>
  `;

  await loadLeads();
}

async function loadLeads() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .select('*')
      .eq('company_id', companyId)
      .order('data_cadastro', { ascending: false });
    
    if (error) throw error;
    
    allLeads = data || [];
    renderKanban();
  } catch (error) {
    console.error('Error fetching leads:', error);
    document.getElementById('kanban-container').innerHTML = `
      <div class="text-center text-danger p-8">
        Erro ao carregar leads. Verifique a conexão com o banco de dados.
      </div>
    `;
  }
}


function renderKanban() {
  const container = document.getElementById('kanban-container');
  container.innerHTML = renderKanbanBoard(allLeads, handleCardClick);
  
  // Initialize icons after rendering
  lucide.createIcons();
  
  // Initialize drag and drop
  initDragAndDrop(loadLeads);
}

function handleCardClick(leadId) {
  const lead = allLeads.find(l => l.id === leadId);
  if (lead) {
    showModal(lead);
  }
}

function showModal(lead) {
  // Remove existing modal if any
  const existingModal = document.getElementById('lead-modal');
  if (existingModal) {
    existingModal.remove();
  }

  // Add modal to body
  document.body.insertAdjacentHTML('beforeend', renderModal(lead));
  
  // Initialize icons
  lucide.createIcons();
  
  // Initialize events
  initModalEvents();
}
