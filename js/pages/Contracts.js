import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let contracts = [];
let templates = [];
let leads = [];

export async function renderContracts() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in contracts-page">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="file-text"></i>
            Gestão de Contratos
          </h2>
          <p class="page-subtitle">Crie, gerencie e acompanhe contratos de clientes</p>
        </div>
        <div class="page-actions">
          <button class="btn-secondary" id="manage-templates-btn">
            <i data-lucide="file-code"></i>
            Modelos
          </button>
          <button class="btn-primary" id="new-contract-btn">
            <i data-lucide="plus-circle"></i>
            Novo Contrato
          </button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="contracts-stats">
        <div class="stat-card">
          <div class="stat-icon pending">
            <i data-lucide="clock"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Pendentes</span>
            <span class="stat-value" id="count-pending">0</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon signed">
            <i data-lucide="check-circle"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Assinados</span>
            <span class="stat-value" id="count-signed">0</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon value">
            <i data-lucide="dollar-sign"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Valor Total</span>
            <span class="stat-value" id="total-value">R$ 0,00</span>
          </div>
        </div>
      </div>

      <!-- Contracts List -->
      <div class="contracts-list-container glass-card">
        <div class="list-header">
          <h3>Documentos Recentes</h3>
          <div class="search-box">
            <i data-lucide="search"></i>
            <input type="text" placeholder="Buscar contratos..." id="search-contracts">
          </div>
        </div>
        
        <div class="contracts-table-wrapper">
          <table class="contracts-table">
            <thead>
              <tr>
                <th>Documento</th>
                <th>Cliente (Lead)</th>
                <th>Status</th>
                <th>Valor</th>
                <th>Data</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody id="contracts-tbody">
              <tr><td colspan="6" class="loading-cell">Carregando...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  await Promise.all([loadContracts(), loadTemplates(), loadLeads()]);
  initContractEvents();
  lucide.createIcons();
}

async function loadContracts() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    const { data, error } = await supabase
      .from('contracts')
      .select(`
        *,
        leads_pipeline (title)
      `)
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    contracts = data || [];
    renderContractsTable();
    updateStats();
  } catch (error) {
    console.error('Error loading contracts:', error);
  }
}

async function loadTemplates() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  const { data } = await supabase
    .from('contract_templates')
    .select('*')
    .eq('company_id', companyId);
  templates = data || [];

  if (templates.length === 0) {
    // Create a default template for this company
    const defaultTemplate = {
      company_id: companyId,
      nome: 'Contrato Padrão',
      conteudo_base: `
        <h1>CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h1>
        <p><strong>CONTRATANTE:</strong> {{nome_cliente}}</p>
        <p><strong>CIDADE:</strong> {{cidade}}</p>
        <p><strong>DATA:</strong> {{data}}</p>
        <hr>
        <h3>OBJETO</h3>
        <p>O presente contrato tem por objeto a prestação de serviços conforme acordado.</p>
        <h3>VALOR</h3>
        <p>Pelos serviços prestados, o CONTRATANTE pagará ao CONTRATADO a quantia de <strong>{{valor}}</strong>.</p>
        <br>
        <p>__________________________</p>
        <p>Assinatura do Contratante</p>
      `
    };
    
    await supabase.from('contract_templates').insert(defaultTemplate);
    const { data: newData } = await supabase.from('contract_templates').select('*').eq('company_id', companyId);
    templates = newData || [];
  }
}

async function loadLeads() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  const { data } = await supabase
    .from('leads_pipeline')
    .select('id, title, city, ticket_estimado')
    .eq('company_id', companyId);
  leads = data || [];
}

function renderContractsTable() {
  const tbody = document.getElementById('contracts-tbody');
  
  if (contracts.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          <i data-lucide="file-x"></i>
          <p>Nenhum contrato gerado ainda</p>
        </td>
      </tr>
    `;
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = contracts.map(contract => `
    <tr>
      <td>
        <div class="doc-info">
          <div class="doc-icon">
            <i data-lucide="file-text"></i>
          </div>
          <span>${contract.titulo || 'Contrato sem título'}</span>
        </div>
      </td>
      <td>${contract.leads_pipeline?.title || 'Cliente Removido'}</td>
      <td>
        <span class="status-badge ${contract.status}">
          ${formatStatus(contract.status)}
        </span>
      </td>
      <td>${contract.valor ? `R$ ${contract.valor.toLocaleString('pt-BR')}` : '-'}</td>
      <td>${new Date(contract.created_at).toLocaleDateString('pt-BR')}</td>
      <td>
        <div class="actions-cell">
          <button class="action-btn" onclick="viewContract('${contract.id}')" title="Visualizar">
            <i data-lucide="eye"></i>
          </button>
          <button class="action-btn" onclick="downloadContract('${contract.id}')" title="Baixar PDF">
            <i data-lucide="download"></i>
          </button>
          <button class="action-btn delete" onclick="deleteContract('${contract.id}')" title="Excluir">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
  
  lucide.createIcons();
}

function updateStats() {
  const pending = contracts.filter(c => c.status === 'pendente' || c.status === 'rascunho').length;
  const signed = contracts.filter(c => c.status === 'assinado').length;
  const total = contracts.reduce((sum, c) => sum + (c.valor || 0), 0);

  document.getElementById('count-pending').textContent = pending;
  document.getElementById('count-signed').textContent = signed;
  document.getElementById('total-value').textContent = `R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
}

function formatStatus(status) {
  const map = {
    'rascunho': 'Rascunho',
    'pendente': 'Pendente',
    'enviado': 'Enviado',
    'assinado': 'Assinado',
    'cancelado': 'Cancelado'
  };
  return map[status] || status;
}

function initContractEvents() {
  document.getElementById('new-contract-btn').addEventListener('click', openNewContractModal);
  document.getElementById('manage-templates-btn').addEventListener('click', openTemplatesModal);
}

// --- Modals ---

function openNewContractModal() {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'new-contract-modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 600px;">
      <div class="modal-header">
        <h3>Gerar Novo Contrato</h3>
        <button class="modal-close" onclick="closeModal('new-contract-modal')">
          <i data-lucide="x"></i>
        </button>
      </div>
      <form id="generate-contract-form">
        <div class="form-group">
          <label>Buscar Cliente (Lead)</label>
          <div class="search-input-wrapper">
            <input type="text" list="leads-list" id="contract-lead-input" placeholder="Digite o nome ou ID..." required class="form-control">
            <datalist id="leads-list">
              ${leads.map(l => `<option value="${l.title} (ID: ${l.id})" data-id="${l.id}" data-ticket="${l.ticket_estimado}">`).join('')}
            </datalist>
          </div>
          <small class="text-muted">Selecione o cliente na lista acima.</small>
        </div>
        
        <div class="form-group">
          <label>Modelo de Contrato</label>
          <select id="contract-template" required class="form-control">
            <option value="">Selecione um modelo...</option>
            ${templates.map(t => `<option value="${t.id}">${t.nome}</option>`).join('')}
          </select>
          <small class="text-muted">O modelo define a estrutura base do documento.</small>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Valor Total (R$)</label>
            <input type="number" id="contract-value" step="0.01" class="form-control" placeholder="0,00">
          </div>
          <div class="form-group">
            <label>Forma de Pagamento</label>
            <select id="contract-payment" class="form-control">
              <option value="vista">À Vista</option>
              <option value="parcelado">Parcelado</option>
              <option value="recorrente">Recorrente (Mensal)</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>Cláusulas Adicionais</label>
          <div class="checkbox-group">
            <label class="checkbox-item">
              <input type="checkbox" id="clause-pilot"> Projeto Piloto (30 dias)
            </label>
            <label class="checkbox-item">
              <input type="checkbox" id="clause-immediate"> Início Imediato
            </label>
            <label class="checkbox-item">
              <input type="checkbox" id="clause-multa"> Multa de Rescisão (10%)
            </label>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-secondary" onclick="closeModal('new-contract-modal')">Cancelar</button>
          <button type="submit" class="btn-primary">
            <i data-lucide="file-plus"></i>
            Gerar Rascunho
          </button>
        </div>
      </form>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();

  // Auto-fill value when lead is selected (using input event for datalist)
  document.getElementById('contract-lead-input').addEventListener('change', (e) => {
    const val = e.target.value;
    const lead = leads.find(l => `${l.title} (ID: ${l.id})` === val);
    
    if (lead && lead.ticket_estimado) {
      document.getElementById('contract-value').value = lead.ticket_estimado;
    }
  });

  document.getElementById('generate-contract-form').addEventListener('submit', handleGenerateContract);
}

async function handleGenerateContract(e) {
  e.preventDefault();
  
  const leadInputVal = document.getElementById('contract-lead-input').value;
  // Extract ID from string "Name (ID: 123)"
  const leadIdMatch = leadInputVal.match(/\(ID: (.*)\)$/);
  const leadId = leadIdMatch ? leadIdMatch[1] : null;

  if (!leadId) {
    alert('Por favor, selecione um lead válido da lista.');
    return;
  }

  const templateId = document.getElementById('contract-template').value;
  const valor = document.getElementById('contract-value').value;
  const pagamento = document.getElementById('contract-payment').value;
  
  const clauses = [];
  if (document.getElementById('clause-pilot').checked) clauses.push('PROJETO PILOTO: Este contrato tem validade inicial de 30 dias como prova de conceito.');
  if (document.getElementById('clause-immediate').checked) clauses.push('INÍCIO: As atividades terão início imediato após a assinatura.');
  if (document.getElementById('clause-multa').checked) clauses.push('RESCISÃO: Em caso de rescisão antecipada, será aplicada multa de 10% sobre o valor restante.');

  const lead = leads.find(l => l.id == leadId); // loose equality for string/number
  const template = templates.find(t => t.id == templateId);
  
  // Advanced variable replacement
  let content = template.conteudo_base;
  content = content.replace(/{{nome_cliente}}/g, lead.title);
  content = content.replace(/{{cidade}}/g, lead.city || '________________');
  content = content.replace(/{{valor}}/g, `R$ ${parseFloat(valor).toLocaleString('pt-BR')}`);
  content = content.replace(/{{data}}/g, new Date().toLocaleDateString('pt-BR'));
  
  // Append payment info and clauses
  const paymentText = pagamento === 'vista' ? 'Pagamento à vista.' : 
                      pagamento === 'parcelado' ? 'Pagamento parcelado conforme combinado.' : 
                      'Pagamento recorrente mensal.';
  
  content += `
    <hr>
    <h3>CONDIÇÕES COMERCIAIS</h3>
    <p><strong>Forma de Pagamento:</strong> ${paymentText}</p>
    ${clauses.length > 0 ? `<h3>CLÁUSULAS ADICIONAIS</h3><ul>${clauses.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
  `;

  try {
    const { error } = await supabase.from('contracts').insert({
      lead_id: leadId,
      template_id: templateId,
      titulo: `Contrato - ${lead.title}`,
      conteudo: content,
      valor: valor || 0,
      status: 'rascunho'
    });

    if (error) throw error;
    
    closeModal('new-contract-modal');
    await loadContracts();
    alert('Contrato gerado com sucesso!');
  } catch (error) {
    console.error('Error generating contract:', error);
    alert('Erro ao gerar contrato');
  }
}

// --- Template Manager ---

function openTemplatesModal() {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'templates-modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 900px; height: 90vh; display: flex; flex-direction: column;">
      <div class="modal-header">
        <h3>Gerenciar Modelos de Contrato</h3>
        <button class="modal-close" onclick="closeModal('templates-modal')">
          <i data-lucide="x"></i>
        </button>
      </div>
      
      <div class="templates-layout" style="display: flex; gap: 1.5rem; flex: 1; overflow: hidden; padding: 1rem;">
        <!-- Sidebar List -->
        <div class="templates-list-sidebar" style="width: 250px; border-right: 1px solid rgba(139, 92, 246, 0.1); padding-right: 1rem; overflow-y: auto;">
          <button class="btn-primary w-100 mb-4" onclick="createNewTemplate()" style="width: 100%; margin-bottom: 1rem;">
            <i data-lucide="plus"></i> Novo Modelo
          </button>
          <div id="templates-list-items" style="display: flex; flex-direction: column; gap: 0.5rem;">
            ${templates.map(t => `
              <div class="template-item" onclick="loadTemplateEditor('${t.id}')" style="padding: 0.75rem; border-radius: 8px; cursor: pointer; background: rgba(139, 92, 246, 0.05); border: 1px solid transparent; transition: all 0.2s;">
                <strong>${t.nome}</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Editor Area -->
        <div class="template-editor" style="flex: 1; display: flex; flex-direction: column; gap: 1rem;">
          <div class="form-group">
            <label>Nome do Modelo</label>
            <input type="text" id="template-name" class="form-control" placeholder="Ex: Contrato Prestação de Serviços">
          </div>
          
          <div class="editor-toolbar" style="display: flex; gap: 0.5rem; flex-wrap: wrap; padding: 0.5rem; background: rgba(139, 92, 246, 0.05); border-radius: 8px;">
            <span style="font-size: 0.75rem; color: var(--text-secondary); width: 100%;">Variáveis Disponíveis (clique para inserir):</span>
            <button type="button" class="badge-btn" onclick="insertVar('{{nome_cliente}}')">Nome Cliente</button>
            <button type="button" class="badge-btn" onclick="insertVar('{{cidade}}')">Cidade</button>
            <button type="button" class="badge-btn" onclick="insertVar('{{data}}')">Data Atual</button>
            <button type="button" class="badge-btn" onclick="insertVar('{{valor}}')">Valor</button>
          </div>

          <div class="form-group" style="flex: 1;">
            <label>Conteúdo do Contrato (HTML permitido)</label>
            <textarea id="template-content" style="width: 100%; height: 100%; resize: none; padding: 1rem; border-radius: 8px; border: 1px solid rgba(139, 92, 246, 0.2); font-family: monospace;" placeholder="Escreva seu contrato aqui..."></textarea>
          </div>

          <div class="editor-actions" style="display: flex; justify-content: flex-end; gap: 1rem;">
            <input type="hidden" id="template-id">
            <button class="btn-secondary" onclick="deleteTemplate()">Excluir</button>
            <button class="btn-primary" onclick="saveTemplate()">Salvar Modelo</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
}

window.createNewTemplate = function() {
  document.getElementById('template-id').value = '';
  document.getElementById('template-name').value = '';
  document.getElementById('template-content').value = '';
  
  // Highlight active
  document.querySelectorAll('.template-item').forEach(el => el.style.borderColor = 'transparent');
}

window.loadTemplateEditor = function(id) {
  const template = templates.find(t => t.id === id);
  if (!template) return;

  document.getElementById('template-id').value = template.id;
  document.getElementById('template-name').value = template.nome;
  document.getElementById('template-content').value = template.conteudo_base;

  // Highlight active
  document.querySelectorAll('.template-item').forEach(el => {
    el.style.borderColor = 'transparent';
    el.style.background = 'rgba(139, 92, 246, 0.05)';
  });
  // Find the clicked element (simplified)
  // In a real app we'd pass 'this' or use IDs
}

window.insertVar = function(variable) {
  const textarea = document.getElementById('template-content');
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  const before = text.substring(0, start);
  const after = text.substring(end, text.length);
  
  textarea.value = before + variable + after;
  textarea.selectionStart = textarea.selectionEnd = start + variable.length;
  textarea.focus();
}

window.saveTemplate = async function() {
  const id = document.getElementById('template-id').value;
  const nome = document.getElementById('template-name').value;
  const conteudo = document.getElementById('template-content').value;

  if (!nome || !conteudo) {
    alert('Preencha nome e conteúdo');
    return;
  }

  try {
    if (id) {
      const { error } = await supabase.from('contract_templates').update({ nome, conteudo_base: conteudo }).eq('id', id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('contract_templates').insert({ nome, conteudo_base: conteudo });
      if (error) throw error;
    }
    
    await loadTemplates(); // Reload templates list
    closeModal('templates-modal');
    openTemplatesModal(); // Re-open to show updated list
    alert('Modelo salvo!');
  } catch (error) {
    console.error('Error saving template:', error);
    alert('Erro ao salvar modelo');
  }
}

window.deleteTemplate = async function() {
  const id = document.getElementById('template-id').value;
  if (!id) return;
  
  if (!confirm('Excluir este modelo?')) return;

  try {
    const { error } = await supabase.from('contract_templates').delete().eq('id', id);
    if (error) throw error;
    
    await loadTemplates();
    closeModal('templates-modal');
    openTemplatesModal();
  } catch (error) {
    console.error('Error deleting template:', error);
    alert('Erro ao excluir');
  }
}

window.closeModal = function(id) {
  document.getElementById(id)?.remove();
}

window.viewContract = function(id) {
  const contract = contracts.find(c => c.id === id);
  if (!contract) return;
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'view-contract-modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 800px; height: 90vh; display: flex; flex-direction: column;">
      <div class="modal-header">
        <h3>${contract.titulo}</h3>
        <button class="modal-close" onclick="closeModal('view-contract-modal')">
          <i data-lucide="x"></i>
        </button>
      </div>
      <div class="contract-preview" style="flex: 1; overflow-y: auto; padding: 2rem; background: white; color: black; margin: 1rem; border-radius: 8px; box-shadow: inset 0 0 10px rgba(0,0,0,0.1);">
        ${contract.conteudo}
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="closeModal('view-contract-modal')">Fechar</button>
        <button class="btn-primary" onclick="alert('Em breve: Enviar por email')">Enviar para Assinatura</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
}

window.deleteContract = async function(id) {
  if (!confirm('Tem certeza que deseja excluir este contrato?')) return;
  
  try {
    const { error } = await supabase.from('contracts').delete().eq('id', id);
    if (error) throw error;
    await loadContracts();
  } catch (error) {
    console.error('Error deleting contract:', error);
    alert('Erro ao excluir');
  }
}
