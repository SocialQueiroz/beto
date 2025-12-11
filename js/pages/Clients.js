// =====================================================
// CLIENTES - Gestão de clientes ativos
// Foco em relacionamento e satisfação
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let allClients = [];

export async function renderClients() {
  const container = document.getElementById('page-container');
  const user = AuthService.getCurrentUser();
  
  container.innerHTML = `
    <div class="animate-fade-in">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="heart-handshake"></i>
            Meus Clientes
          </h2>
          <p class="page-subtitle">Gestão de clientes ativos e relacionamento</p>
        </div>
        <div class="page-actions">
          <div class="search-box-modern">
            <i class="search-icon" data-lucide="search"></i>
            <input 
              type="text" 
              class="search-input-modern" 
              placeholder="Buscar cliente..."
              id="client-search"
            />
          </div>
          <div class="action-buttons">
            <button class="btn-action btn-primary-soft" id="new-client-btn">
              <i data-lucide="plus"></i>
              Novo Cliente
            </button>
          </div>
        </div>
      </div>
      
      <!-- Métricas -->
      <div class="client-metrics">
        <div class="metric-card total">
          <div class="metric-icon"><i data-lucide="users"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="total-clients">0</span>
            <span class="metric-label">Clientes Ativos</span>
          </div>
        </div>
        <div class="metric-card satisfaction">
          <div class="metric-icon"><i data-lucide="smile"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="avg-satisfaction">-</span>
            <span class="metric-label">Satisfação Média</span>
          </div>
        </div>
        <div class="metric-card revenue">
          <div class="metric-icon"><i data-lucide="trending-up"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="total-revenue">R$ 0</span>
            <span class="metric-label">Receita Total</span>
          </div>
        </div>
        <div class="metric-card retention">
          <div class="metric-icon"><i data-lucide="repeat"></i></div>
          <div class="metric-info">
            <span class="metric-value" id="retention-rate">-</span>
            <span class="metric-label">Taxa de Retenção</span>
          </div>
        </div>
      </div>
      
      <!-- Info: Tabela não existe -->
      <div class="info-banner">
        <i data-lucide="info"></i>
        <div>
          <strong>Módulo em Configuração</strong>
          <p>Execute a migração SQL para ativar este módulo: <code>database/V2_SECTORS_MIGRATION.sql</code></p>
        </div>
      </div>
      
      <!-- Lista de Clientes -->
      <div class="clients-grid" id="clients-grid">
        <div class="empty-state">
          <i data-lucide="users-round"></i>
          <h3>Nenhum cliente cadastrado</h3>
          <p>Clientes ativos aparecerão aqui após a configuração.</p>
        </div>
      </div>
    </div>
  `;
  
  lucide.createIcons();
  initClientEvents();
  
  // Tentar carregar clientes (pode falhar se tabela não existir)
  try {
    await loadClients();
  } catch (err) {
    console.log('Tabela clients ainda não existe:', err.message);
  }
}

async function loadClients() {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) return;
  
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  allClients = data || [];
  updateMetrics();
  renderClientsList();
}

function updateMetrics() {
  const total = allClients.length;
  const withSatisfaction = allClients.filter(c => c.satisfaction_score);
  const avgSatisfaction = withSatisfaction.length > 0 
    ? (withSatisfaction.reduce((sum, c) => sum + c.satisfaction_score, 0) / withSatisfaction.length).toFixed(1)
    : '-';
  const revenue = allClients.reduce((sum, c) => sum + (parseFloat(c.total_spent) || 0), 0);
  
  document.getElementById('total-clients').textContent = total;
  document.getElementById('avg-satisfaction').textContent = avgSatisfaction !== '-' ? `${avgSatisfaction}/5` : '-';
  document.getElementById('total-revenue').textContent = formatCurrency(revenue);
  document.getElementById('retention-rate').textContent = total > 0 ? '85%' : '-'; // Placeholder
}

function renderClientsList() {
  const container = document.getElementById('clients-grid');
  
  if (allClients.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="users-round"></i>
        <h3>Nenhum cliente cadastrado</h3>
        <p>Adicione seus clientes ativos para gerenciá-los.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  container.innerHTML = allClients.map(client => `
    <div class="client-card" data-id="${client.id}">
      <div class="client-header">
        <div class="client-avatar">
          ${getInitials(client.name)}
        </div>
        <div class="client-info">
          <h4 class="client-name">${client.name}</h4>
          <span class="client-company">${client.company_name || 'Pessoa física'}</span>
        </div>
        ${client.satisfaction_score ? `
          <div class="satisfaction-badge ${getSatisfactionClass(client.satisfaction_score)}">
            ${getSatisfactionEmoji(client.satisfaction_score)} ${client.satisfaction_score}/5
          </div>
        ` : ''}
      </div>
      
      <div class="client-body">
        <div class="client-stat">
          <i data-lucide="mail"></i>
          <span>${client.email || '-'}</span>
        </div>
        <div class="client-stat">
          <i data-lucide="phone"></i>
          <span>${client.phone || '-'}</span>
        </div>
        <div class="client-stat">
          <i data-lucide="wallet"></i>
          <span>${formatCurrency(client.total_spent || 0)}</span>
        </div>
      </div>
      
      <div class="client-footer">
        <button class="btn-sm btn-outline" onclick="editClient('${client.id}')">
          <i data-lucide="edit"></i> Editar
        </button>
        <button class="btn-sm btn-outline" onclick="contactClient('${client.id}')">
          <i data-lucide="message-circle"></i> Contato
        </button>
        <button class="btn-sm btn-outline" onclick="rateSatisfaction('${client.id}')">
          <i data-lucide="star"></i> Avaliar
        </button>
      </div>
    </div>
  `).join('');
  
  lucide.createIcons();
}

function getSatisfactionClass(score) {
  if (score >= 4) return 'high';
  if (score >= 3) return 'medium';
  return 'low';
}

function getSatisfactionEmoji(score) {
  if (score >= 4) return '😊';
  if (score >= 3) return '😐';
  return '😟';
}

function initClientEvents() {
  document.getElementById('new-client-btn')?.addEventListener('click', openNewClientModal);
  
  document.getElementById('client-search')?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const cards = document.querySelectorAll('.client-card');
    cards.forEach(card => {
      const name = card.querySelector('.client-name')?.textContent.toLowerCase() || '';
      const company = card.querySelector('.client-company')?.textContent.toLowerCase() || '';
      card.style.display = (name.includes(query) || company.includes(query)) ? '' : 'none';
    });
  });
}

function openNewClientModal() {
  const modalHTML = `
    <div class="modal-overlay" id="new-client-modal">
      <div class="modal-container modal-md">
        <div class="modal-header">
          <h3><i data-lucide="user-plus"></i> Novo Cliente</h3>
          <button class="modal-close-btn" onclick="document.getElementById('new-client-modal').remove()">
            <i data-lucide="x"></i>
          </button>
        </div>
        
        <form id="new-client-form" class="modal-content">
          <div class="form-grid">
            <div class="form-group">
              <label>Nome *</label>
              <input type="text" name="name" class="form-input" required>
            </div>
            <div class="form-group">
              <label>Empresa</label>
              <input type="text" name="company_name" class="form-input">
            </div>
            <div class="form-group">
              <label>Email</label>
              <input type="email" name="email" class="form-input">
            </div>
            <div class="form-group">
              <label>Telefone</label>
              <input type="text" name="phone" class="form-input">
            </div>
            <div class="form-group">
              <label>Satisfação Inicial</label>
              <select name="satisfaction_score" class="form-input">
                <option value="">Não avaliado</option>
                <option value="5">😊 5 - Muito satisfeito</option>
                <option value="4">🙂 4 - Satisfeito</option>
                <option value="3">😐 3 - Neutro</option>
                <option value="2">🙁 2 - Insatisfeito</option>
                <option value="1">😟 1 - Muito insatisfeito</option>
              </select>
            </div>
            <div class="form-group">
              <label>Categoria</label>
              <input type="text" name="category" class="form-input" placeholder="Ex: Premium, Regular...">
            </div>
          </div>
          
          <div class="form-group">
            <label>Observações</label>
            <textarea name="notes" class="form-input" rows="3"></textarea>
          </div>
        </form>
        
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('new-client-modal').remove()">
            Cancelar
          </button>
          <button class="btn btn-primary" onclick="saveNewClient()">
            <i data-lucide="save"></i> Salvar
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  lucide.createIcons();
}

window.saveNewClient = async function() {
  const form = document.getElementById('new-client-form');
  const formData = new FormData(form);
  const user = AuthService.getCurrentUser();
  
  const clientData = {
    company_id: user?.company?.id,
    name: formData.get('name'),
    company_name: formData.get('company_name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    satisfaction_score: formData.get('satisfaction_score') ? parseInt(formData.get('satisfaction_score')) : null,
    category: formData.get('category'),
    notes: formData.get('notes'),
    responsible_id: user?.id
  };
  
  try {
    const { error } = await supabase.from('clients').insert([clientData]);
    if (error) throw error;
    
    document.getElementById('new-client-modal').remove();
    alert('✅ Cliente criado com sucesso!');
    await loadClients();
  } catch (err) {
    console.error('Erro ao criar cliente:', err);
    alert('❌ Erro: Execute a migração SQL primeiro');
  }
};

window.rateSatisfaction = async function(id) {
  const score = prompt('Avaliação de satisfação (1-5):');
  if (!score || isNaN(score) || score < 1 || score > 5) return;
  
  try {
    await supabase.from('clients').update({ satisfaction_score: parseInt(score) }).eq('id', id);
    await loadClients();
  } catch (err) {
    console.error('Erro ao avaliar:', err);
  }
};

window.editClient = function(id) { console.log('Editar:', id); };
window.contactClient = function(id) { console.log('Contatar:', id); };

function getInitials(name) {
  if (!name) return 'C';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

