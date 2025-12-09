import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let allCharges = [];
let allLeads = [];
let asaasConfig = null; // API key e configuração da empresa

export async function renderFinance() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in finance-page">
      <div class="finance-header">
        <h2 class="finance-title">📊 Painel Financeiro</h2>
        <button class="btn-primary" id="new-charge-btn" style="display: none;">
          <i data-lucide="plus-circle"></i>
          Nova Cobrança
        </button>
      </div>

      <div id="finance-container">
        <div class="loader-container">
          <div class="spinner"></div>
          <p>Verificando integração Asaas...</p>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  await checkAsaasIntegration();
}

// Verificar se a empresa tem Asaas vinculado
async function checkAsaasIntegration() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) {
    showSetupRequired('Faça login para acessar o painel financeiro.');
    return;
  }
  
  try {
    // Buscar integração do Asaas na tabela company_integrations
    const { data: integration, error } = await supabase
      .from('company_integrations')
      .select('*')
      .eq('company_id', companyId)
      .eq('integration_type', 'asaas')
      .single();
    
    if (error || !integration || !integration.is_active) {
      showSetupRequired();
      return;
    }
    
    // Verificar se tem API key configurada
    const apiKey = integration.settings?.api_key;
    if (!apiKey) {
      showSetupRequired('A integração com Asaas está ativa mas falta configurar a API Key.');
      return;
    }
    
    // Salvar config para uso nas funções
    asaasConfig = {
      apiKey: apiKey,
      sandbox: integration.settings?.sandbox || false,
      baseUrl: integration.settings?.sandbox 
        ? 'https://sandbox.asaas.com/api/v3'
        : 'https://www.asaas.com/api/v3'
    };
    
    // Mostrar botão de nova cobrança
    document.getElementById('new-charge-btn').style.display = 'flex';
    
    // Carregar dados financeiros
    await loadFinanceData();
    
  } catch (error) {
    console.error('Erro ao verificar integração:', error);
    showSetupRequired('Erro ao verificar integração: ' + error.message);
  }
}

// Mostrar tela de setup quando Asaas não está vinculado
function showSetupRequired(customMessage = null) {
  const container = document.getElementById('finance-container');
  
  container.innerHTML = `
    <div class="asaas-setup-card">
      <div class="setup-icon">
        <i data-lucide="credit-card" style="width: 48px; height: 48px; color: #00C853;"></i>
      </div>
      <h3>Conecte sua conta Asaas</h3>
      <p>${customMessage || 'Para usar o painel financeiro, você precisa vincular sua conta Asaas.'}</p>
      <p class="setup-hint">O Asaas é a plataforma que processa suas cobranças via PIX, Boleto e Cartão.</p>
      
      <button class="btn-primary" onclick="window.location.hash = '#/settings'" style="margin-top: 1.5rem; background: #00C853;">
        <i data-lucide="link"></i>
        Ir para Configurações → Integrações
      </button>
      
      <div class="setup-steps">
        <h4>Como vincular:</h4>
        <ol>
          <li>Acesse <strong>Configurações</strong> → <strong>Integrações</strong></li>
          <li>Clique em <strong>Conectar</strong> no Asaas</li>
          <li>Cole sua <strong>API Key</strong> do Asaas</li>
          <li>Pronto! Volte aqui para gerenciar suas cobranças</li>
        </ol>
      </div>
    </div>
  `;
  
  lucide.createIcons();
}

async function loadFinanceData() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    // Load charges from Supabase (filtrado por company_id)
    const { data: charges, error: chargesError } = await supabase
      .from('charges')
      .select('*, leads_pipeline(title, mtc_id)')
      .eq('company_id', companyId)
      .order('due_date', { ascending: false });

    // If table doesn't exist, show setup message
    if (chargesError && chargesError.code === '42P01') {
      document.getElementById('finance-container').innerHTML = `
        <div class="setup-message">
          <i data-lucide="info"></i>
          <h3>Configure o Módulo Financeiro</h3>
          <p>Você precisa criar a tabela <code>charges</code> no Supabase primeiro.</p>
          <p>Vá até o <strong>SQL Editor</strong> do Supabase e execute o script que está no arquivo <code>supabase_schema.sql</code></p>
          <button class="btn-primary" onclick="location.reload()">Recarregar após criar</button>
        </div>
      `;
      lucide.createIcons();
      return;
    }

    if (chargesError) throw chargesError;

    // Load leads for creating new charges (filtrado por company_id)
    const { data: leads, error: leadsError } = await supabase
      .from('leads_pipeline')
      .select('id, title, mtc_id, phone')
      .eq('company_id', companyId);

    if (leadsError) throw leadsError;

    allCharges = charges || [];
    allLeads = leads || [];
    
    renderDashboard();
  } catch (error) {
    console.error('Error loading finance data:', error);
    document.getElementById('finance-container').innerHTML = `
      <div class="error-state">
        <i data-lucide="alert-circle"></i>
        <p>Erro ao carregar dados financeiros</p>
        <small>${error.message}</small>
        <button class="btn-secondary" onclick="location.reload()">Tentar Novamente</button>
      </div>
    `;
    lucide.createIcons();
  }
}


function renderDashboard() {
  const container = document.getElementById('finance-container');
  const metrics = calculateMetrics(allCharges);
  
  container.innerHTML = `
    <!-- KPI Cards -->
    <div class="finance-kpi-grid">
      <div class="finance-kpi-card success">
        <div class="kpi-icon">
          <i data-lucide="check-circle"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Total Recebido</span>
          <span class="kpi-value">R$ ${metrics.received.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
          <span class="kpi-count">${metrics.receivedCount} pagamentos</span>
        </div>
      </div>

      <div class="finance-kpi-card pending">
        <div class="kpi-icon">
          <i data-lucide="clock"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">A Receber</span>
          <span class="kpi-value">R$ ${metrics.pending.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
          <span class="kpi-count">${metrics.pendingCount} pendentes</span>
        </div>
      </div>

      <div class="finance-kpi-card overdue">
        <div class="kpi-icon">
          <i data-lucide="alert-triangle"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Atrasado</span>
          <span class="kpi-value">R$ ${metrics.overdue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
          <span class="kpi-count">${metrics.overdueCount} vencidos</span>
        </div>
      </div>

      <div class="finance-kpi-card total">
        <div class="kpi-icon">
          <i data-lucide="trending-up"></i>
        </div>
        <div class="kpi-content">
          <span class="kpi-label">Total Esperado</span>
          <span class="kpi-value">R$ ${metrics.total.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
          <span class="kpi-count">${allCharges.length} cobranças</span>
        </div>
      </div>
    </div>

    <!-- Charges List -->
    <div class="charges-card">
      <div class="charges-header">
        <h3>Cobranças Recentes</h3>
        <div class="charges-filters">
          <button class="filter-btn active" data-filter="all">Todas</button>
          <button class="filter-btn" data-filter="pending">Pendentes</button>
          <button class="filter-btn" data-filter="received">Pagas</button>
          <button class="filter-btn" data-filter="overdue">Atrasadas</button>
        </div>
      </div>

      <div class="charges-table-wrapper">
        <table class="charges-table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Valor</th>
              <th>Vencimento</th>
              <th>Status</th>
              <th>Método</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody id="charges-tbody">
            ${renderChargesRows(allCharges)}
          </tbody>
        </table>
      </div>
    </div>
  `;

  lucide.createIcons();
  initFinanceEvents();
}

function calculateMetrics(charges) {
  const now = new Date();
  
  const received = charges
    .filter(c => c.status === 'RECEIVED')
    .reduce((sum, c) => sum + parseFloat(c.value), 0);
  
  const pending = charges
    .filter(c => c.status === 'PENDING' && new Date(c.due_date) >= now)
    .reduce((sum, c) => sum + parseFloat(c.value), 0);
  
  const overdue = charges
    .filter(c => c.status === 'PENDING' && new Date(c.due_date) < now)
    .reduce((sum, c) => sum + parseFloat(c.value), 0);
  
  const total = charges.reduce((sum, c) => sum + parseFloat(c.value), 0);

  return {
    received,
    receivedCount: charges.filter(c => c.status === 'RECEIVED').length,
    pending,
    pendingCount: charges.filter(c => c.status === 'PENDING' && new Date(c.due_date) >= now).length,
    overdue,
    overdueCount: charges.filter(c => c.status === 'PENDING' && new Date(c.due_date) < now).length,
    total
  };
}

function renderChargesRows(charges) {
  if (charges.length === 0) {
    return `
      <tr>
        <td colspan="6" class="empty-charges">
          <i data-lucide="inbox"></i>
          <p>Nenhuma cobrança encontrada</p>
          <button class="btn-primary" onclick="document.getElementById('new-charge-btn').click()">
            Criar Primeira Cobrança
          </button>
        </td>
      </tr>
    `;
  }

  return charges.map(charge => {
    const isOverdue = charge.status === 'PENDING' && new Date(charge.due_date) < new Date();
    const statusClass = charge.status === 'RECEIVED' ? 'paid' : isOverdue ? 'overdue' : 'pending';
    const statusText = charge.status === 'RECEIVED' ? 'Pago' : isOverdue ? 'Atrasado' : 'Pendente';

    return `
      <tr>
        <td>
          <div class="customer-info">
            <strong>${charge.leads_pipeline?.title || 'Cliente Removido'}</strong>
            <small>#${charge.leads_pipeline?.mtc_id || 'N/A'}</small>
          </div>
        </td>
        <td class="amount">R$ ${parseFloat(charge.value).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
        <td>${new Date(charge.due_date).toLocaleDateString('pt-BR')}</td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>${formatPaymentMethod(charge.billing_type)}</td>
        <td>
          <div class="actions-cell">
            ${charge.status === 'PENDING' ? `
              <button class="action-btn" onclick="viewPaymentLink('${charge.id}')" title="Ver Link">
                <i data-lucide="link"></i>
              </button>
              <button class="action-btn" onclick="sendPaymentReminder('${charge.id}')" title="Enviar Lembrete">
                <i data-lucide="send"></i>
              </button>
            ` : ''}
            <button class="action-btn" onclick="viewChargeDetails('${charge.id}')" title="Detalhes">
              <i data-lucide="eye"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function formatPaymentMethod(type) {
  const methods = {
    'BOLETO': 'Boleto',
    'CREDIT_CARD': 'Cartão',
    'PIX': 'PIX',
    'UNDEFINED': 'Indefinido'
  };
  return methods[type] || type;
}

function initFinanceEvents() {
  document.getElementById('new-charge-btn').addEventListener('click', openNewChargeModal);

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const filter = btn.dataset.filter;
      filterCharges(filter);
    });
  });
}

function filterCharges(filter) {
  let filtered = allCharges;
  const now = new Date();

  if (filter === 'pending') {
    filtered = allCharges.filter(c => c.status === 'PENDING' && new Date(c.due_date) >= now);
  } else if (filter === 'received') {
    filtered = allCharges.filter(c => c.status === 'RECEIVED');
  } else if (filter === 'overdue') {
    filtered = allCharges.filter(c => c.status === 'PENDING' && new Date(c.due_date) < now);
  }

  document.getElementById('charges-tbody').innerHTML = renderChargesRows(filtered);
  lucide.createIcons();
}

// Create New Charge Modal
function openNewChargeModal() {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'new-charge-modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 600px;">
      <div class="modal-header">
        <h3>💳 Nova Cobrança</h3>
        <button class="modal-close" onclick="closeModal('new-charge-modal')">
          <i data-lucide="x"></i>
        </button>
      </div>
      
      <form id="new-charge-form">
        <div class="form-group">
          <label>Cliente</label>
          <select id="charge-customer" required class="form-control">
            <option value="">Selecione um cliente...</option>
            ${allLeads.map(l => `<option value="${l.id}" data-phone="${l.phone}">${l.title} - #${l.mtc_id}</option>`).join('')}
          </select>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Valor (R$)</label>
            <input type="number" id="charge-value" step="0.01" required class="form-control" placeholder="0,00">
          </div>
          <div class="form-group">
            <label>Vencimento</label>
            <input type="date" id="charge-due-date" required class="form-control">
          </div>
        </div>

        <div class="form-group">
          <label>Forma de Pagamento</label>
          <select id="charge-billing-type" required class="form-control">
            <option value="UNDEFINED">Cliente Escolhe</option>
            <option value="BOLETO">Boleto</option>
            <option value="CREDIT_CARD">Cartão de Crédito</option>
            <option value="PIX">PIX</option>
          </select>
        </div>

        <div class="form-group">
          <label>Descrição</label>
          <textarea id="charge-description" class="form-control" rows="3" placeholder="Ex: Serviço de consultoria - Mês de Janeiro"></textarea>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-secondary" onclick="closeModal('new-charge-modal')">Cancelar</button>
          <button type="submit" class="btn-primary">
            <i data-lucide="check"></i>
            Criar Cobrança
          </button>
        </div>
      </form>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();

  // Set default due date (7 days from now)
  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 7);
  document.getElementById('charge-due-date').valueAsDate = defaultDate;

  document.getElementById('new-charge-form').addEventListener('submit', handleCreateCharge);
}

async function handleCreateCharge(e) {
  e.preventDefault();
  
  const customerId = document.getElementById('charge-customer').value;
  const value = document.getElementById('charge-value').value;
  const dueDate = document.getElementById('charge-due-date').value;
  const billingType = document.getElementById('charge-billing-type').value;
  const description = document.getElementById('charge-description').value;

  const customer = allLeads.find(l => l.id === customerId);

  try {
    // Create charge on Asaas
    const asaasResponse = await createAsaasCharge({
      customer: customer,
      value: value,
      dueDate: dueDate,
      billingType: billingType,
      description: description
    });

    // Save to Supabase
    const { error } = await supabase.from('charges').insert({
      lead_id: customerId,
      value: value,
      due_date: dueDate,
      billing_type: billingType,
      description: description,
      status: 'PENDING',
      asaas_id: asaasResponse.id,
      invoice_url: asaasResponse.invoiceUrl,
      bank_slip_url: asaasResponse.bankSlipUrl
    });

    if (error) throw error;

    closeModal('new-charge-modal');
    await loadFinanceData();
    alert('✅ Cobrança criada com sucesso!');
  } catch (error) {
    console.error('Error creating charge:', error);
    alert('❌ Erro ao criar cobrança: ' + error.message);
  }
}

async function createAsaasCharge({ customer, value, dueDate, billingType, description }) {
  // Verificar se asaasConfig foi carregado
  if (!asaasConfig) {
    throw new Error('Integração com Asaas não configurada. Vincule sua conta nas Configurações.');
  }
  
  const response = await fetch(`${asaasConfig.baseUrl}/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'access_token': asaasConfig.apiKey
    },
    body: JSON.stringify({
      customer: customer.id, // This would need to be an Asaas customer ID - we'll create one if needed
      billingType: billingType,
      value: parseFloat(value),
      dueDate: dueDate,
      description: description || `Cobrança - ${customer.title}`,
      externalReference: customer.mtc_id
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.errors?.[0]?.description || 'Erro ao criar cobrança no Asaas');
  }

  return await response.json();
}


window.closeModal = function(id) {
  document.getElementById(id)?.remove();
};

window.viewPaymentLink = function(chargeId) {
  const charge = allCharges.find(c => c.id === chargeId);
  if (!charge) return;

  alert(`Link de Pagamento:\n\n${charge.invoice_url || 'Link não disponível'}`);
};

window.sendPaymentReminder = function(chargeId) {
  alert('Em breve: Enviar lembrete via WhatsApp!');
};

window.viewChargeDetails = function(chargeId) {
  const charge = allCharges.find(c => c.id === chargeId);
  if (!charge) return;

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'charge-details-modal';
  modal.style.display = 'flex';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 500px;">
      <div class="modal-header">
        <h3>Detalhes da Cobrança</h3>
        <button class="modal-close" onclick="closeModal('charge-details-modal')">
          <i data-lucide="x"></i>
        </button>
      </div>
      
      <div class="charge-details">
        <div class="detail-row">
          <span class="detail-label">Cliente:</span>
          <span class="detail-value">${charge.leads_pipeline?.title || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Valor:</span>
          <span class="detail-value">R$ ${parseFloat(charge.value).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Vencimento:</span>
          <span class="detail-value">${new Date(charge.due_date).toLocaleDateString('pt-BR')}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span class="detail-value">${charge.status === 'RECEIVED' ? '✅ Pago' : '⏳ Pendente'}</span>
        </div>
        ${charge.invoice_url ? `
          <div class="detail-row">
            <span class="detail-label">Link de Pagamento:</span>
            <a href="${charge.invoice_url}" target="_blank" class="payment-link">Abrir Link</a>
          </div>
        ` : ''}
      </div>

      <div class="modal-actions">
        <button class="btn-secondary" onclick="closeModal('charge-details-modal')">Fechar</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
};
