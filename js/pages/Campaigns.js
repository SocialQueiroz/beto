// =====================================================
// BETO AGENT - CAMPANHAS E DISPAROS AUTOMÁTICOS
// Sistema de automação de contato com leads
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';
import { CONFIG } from '../lib/config.js';

let campaigns = [];
let allLeads = [];

export async function renderCampaigns() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="campaigns-page">
      <div class="campaigns-header">
        <div>
          <h1 class="campaigns-title">
            <i data-lucide="rocket"></i>
            Beto Agent
          </h1>
          <p class="campaigns-subtitle">Campanhas e disparos automáticos</p>
        </div>
        <div class="campaigns-actions">
          <button class="btn btn-primary" id="new-campaign-btn">
            <i data-lucide="plus"></i>
            Nova Campanha
          </button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="campaign-stats" id="campaign-stats">
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(139, 92, 246, 0.2); color: #8b5cf6;">
            <i data-lucide="send"></i>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-total">0</span>
            <span class="stat-label">Campanhas</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(16, 185, 129, 0.2); color: #10b981;">
            <i data-lucide="check-circle"></i>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-sent">0</span>
            <span class="stat-label">Mensagens Enviadas</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(59, 130, 246, 0.2); color: #3b82f6;">
            <i data-lucide="users"></i>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-leads">0</span>
            <span class="stat-label">Leads Impactados</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background: rgba(245, 158, 11, 0.2); color: #f59e0b;">
            <i data-lucide="message-circle"></i>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-response">0%</span>
            <span class="stat-label">Taxa de Resposta</span>
          </div>
        </div>
      </div>

      <!-- Campaigns List -->
      <div class="campaigns-list" id="campaigns-list">
        <div class="loader-container">
          <div class="spinner"></div>
          <p>Carregando campanhas...</p>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  
  await loadData();
  renderCampaignsList();
  attachEventListeners();
}

async function loadData() {
  const user = AuthService.getCurrentUser();
  
  try {
    // Carregar campanhas
    const { data: campaignsData } = await supabase
      .from('campaigns')
      .select('*')
      .eq('company_id', user?.company?.id)
      .order('created_at', { ascending: false });
    
    campaigns = campaignsData || [];
    
    // Carregar leads (filtrados por empresa)
    const { data: leadsData } = await supabase
      .from('leads_pipeline')
      .select('*')
      .eq('company_id', user?.company?.id);
    
    allLeads = leadsData || [];

    
    // Atualizar stats
    updateStats();
  } catch (error) {
    console.error('Erro ao carregar dados:', error);
    campaigns = [];
    allLeads = [];
  }
}

function updateStats() {
  const totalCampaigns = campaigns.length;
  const totalSent = campaigns.reduce((sum, c) => sum + (c.messages_sent || 0), 0);
  const totalLeads = campaigns.reduce((sum, c) => sum + (c.leads_count || 0), 0);
  const totalResponses = campaigns.reduce((sum, c) => sum + (c.responses || 0), 0);
  const responseRate = totalSent > 0 ? ((totalResponses / totalSent) * 100).toFixed(1) : 0;
  
  document.getElementById('stat-total').textContent = totalCampaigns;
  document.getElementById('stat-sent').textContent = totalSent;
  document.getElementById('stat-leads').textContent = totalLeads;
  document.getElementById('stat-response').textContent = `${responseRate}%`;
}

function renderCampaignsList() {
  const container = document.getElementById('campaigns-list');
  
  if (campaigns.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="rocket" style="width: 64px; height: 64px; color: var(--accent-primary); opacity: 0.5;"></i>
        <h3>Nenhuma campanha ainda</h3>
        <p>Crie sua primeira campanha para começar a automatizar seus contatos!</p>
        <button class="btn btn-primary" onclick="document.getElementById('new-campaign-btn').click()">
          <i data-lucide="plus"></i>
          Criar Campanha
        </button>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  container.innerHTML = `
    <div class="campaigns-table">
      <table>
        <thead>
          <tr>
            <th>Campanha</th>
            <th>Canal</th>
            <th>Status</th>
            <th>Leads</th>
            <th>Enviados</th>
            <th>Respostas</th>
            <th>Criada em</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${campaigns.map(campaign => renderCampaignRow(campaign)).join('')}
        </tbody>
      </table>
    </div>
  `;
  
  lucide.createIcons();
}

function renderCampaignRow(campaign) {
  const statusColors = {
    'draft': 'secondary',
    'scheduled': 'warning',
    'running': 'info',
    'completed': 'success',
    'paused': 'secondary'
  };
  
  const statusLabels = {
    'draft': 'Rascunho',
    'scheduled': 'Agendada',
    'running': 'Em andamento',
    'completed': 'Concluída',
    'paused': 'Pausada'
  };
  
  const channelIcons = {
    'whatsapp': 'message-circle',
    'email': 'mail',
    'sms': 'smartphone'
  };
  
  return `
    <tr data-campaign-id="${campaign.id}">
      <td>
        <strong>${campaign.name}</strong>
        <br><small style="color: var(--text-muted);">${campaign.description || ''}</small>
      </td>
      <td>
        <span class="channel-badge ${campaign.channel}">
          <i data-lucide="${channelIcons[campaign.channel] || 'send'}"></i>
          ${campaign.channel?.toUpperCase() || 'N/A'}
        </span>
      </td>
      <td>
        <span class="status-badge ${statusColors[campaign.status]}">
          ${statusLabels[campaign.status] || campaign.status}
        </span>
      </td>
      <td>${campaign.leads_count || 0}</td>
      <td>${campaign.messages_sent || 0}</td>
      <td>${campaign.responses || 0}</td>
      <td>${new Date(campaign.created_at).toLocaleDateString('pt-BR')}</td>
      <td>
        <div class="action-buttons">
          ${campaign.status === 'draft' ? `
            <button class="action-btn start-btn" data-id="${campaign.id}" title="Iniciar">
              <i data-lucide="play"></i>
            </button>
          ` : campaign.status === 'running' ? `
            <button class="action-btn pause-btn" data-id="${campaign.id}" title="Pausar">
              <i data-lucide="pause"></i>
            </button>
          ` : ''}
          <button class="action-btn edit-btn" data-id="${campaign.id}" title="Editar">
            <i data-lucide="edit-2"></i>
          </button>
          <button class="action-btn delete delete-btn" data-id="${campaign.id}" title="Excluir">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `;
}

function attachEventListeners() {
  // Nova campanha
  document.getElementById('new-campaign-btn')?.addEventListener('click', showNewCampaignModal);
  
  // Ações nas campanhas
  document.querySelectorAll('.start-btn').forEach(btn => {
    btn.addEventListener('click', () => startCampaign(btn.dataset.id));
  });
  
  document.querySelectorAll('.pause-btn').forEach(btn => {
    btn.addEventListener('click', () => pauseCampaign(btn.dataset.id));
  });
  
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => editCampaign(btn.dataset.id));
  });
  
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteCampaign(btn.dataset.id));
  });
}

function showNewCampaignModal() {
  const user = AuthService.getCurrentUser();
  
  // Filtrar leads não contatados
  const pendingLeads = allLeads.filter(l => 
    l.status_contato === 'NÃO CONTATADO' || l.status_contato === 'Lead'
  );
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'campaign-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 600px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">🚀 Nova Campanha</h2>
        <button class="modal-close-btn" onclick="document.getElementById('campaign-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content">
        <form id="campaign-form">
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Nome da Campanha</label>
            <input type="text" id="campaign-name" required placeholder="Ex: Follow-up de Dezembro"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Canal</label>
            <select id="campaign-channel" required
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
              <option value="whatsapp">📱 WhatsApp</option>
              <option value="email">📧 Email</option>
            </select>
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Selecionar Leads</label>
            <select id="campaign-filter" 
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
              <option value="pending">Não Contatados (${pendingLeads.length})</option>
              <option value="cold">Leads COLD (${allLeads.filter(l => l.temperatura_lead === 'COLD').length})</option>
              <option value="warm">Leads WARM (${allLeads.filter(l => l.temperatura_lead === 'WARM').length})</option>
              <option value="hot">Leads HOT (${allLeads.filter(l => l.temperatura_lead === 'HOT').length})</option>
              <option value="all">Todos os leads (${allLeads.length})</option>
            </select>
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Mensagem</label>
            <textarea id="campaign-message" required rows="5" placeholder="Olá {{nome}}, tudo bem? Vi que você é de {{cidade}}..."
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary); resize: vertical;"></textarea>
            <small style="color: var(--text-muted);">Variáveis: {{nome}}, {{cidade}}, {{empresa}}</small>
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Intervalo entre mensagens</label>
            <select id="campaign-interval"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
              <option value="10">10 segundos</option>
              <option value="30">30 segundos</option>
              <option value="60" selected>1 minuto</option>
              <option value="120">2 minutos</option>
              <option value="300">5 minutos</option>
            </select>
          </div>
          
          <div class="form-actions" style="display: flex; gap: 1rem; margin-top: 1.5rem;">
            <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="document.getElementById('campaign-modal').remove()">
              Cancelar
            </button>
            <button type="submit" class="btn btn-primary" style="flex: 1;">
              <i data-lucide="save"></i>
              Salvar Campanha
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  // Form submit
  document.getElementById('campaign-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveCampaign();
  });
}

async function saveCampaign() {
  const user = AuthService.getCurrentUser();
  
  const name = document.getElementById('campaign-name').value;
  const channel = document.getElementById('campaign-channel').value;
  const filter = document.getElementById('campaign-filter').value;
  const message = document.getElementById('campaign-message').value;
  const interval = parseInt(document.getElementById('campaign-interval').value);
  
  // Filtrar leads baseado na seleção
  let selectedLeads = [];
  switch (filter) {
    case 'pending':
      selectedLeads = allLeads.filter(l => l.status_contato === 'NÃO CONTATADO' || l.status_contato === 'Lead');
      break;
    case 'cold':
      selectedLeads = allLeads.filter(l => l.temperatura_lead === 'COLD');
      break;
    case 'warm':
      selectedLeads = allLeads.filter(l => l.temperatura_lead === 'WARM');
      break;
    case 'hot':
      selectedLeads = allLeads.filter(l => l.temperatura_lead === 'HOT');
      break;
    default:
      selectedLeads = allLeads;
  }
  
  try {
    const { data, error } = await supabase.from('campaigns').insert({
      company_id: user.company.id,
      name,
      channel,
      message_template: message,
      lead_filter: filter,
      leads_count: selectedLeads.length,
      lead_ids: selectedLeads.map(l => l.id),
      interval_seconds: interval,
      status: 'draft',
      messages_sent: 0,
      responses: 0,
      created_by: user.id
    }).select().single();
    
    if (error) throw error;
    
    document.getElementById('campaign-modal').remove();
    campaigns.unshift(data);
    renderCampaignsList();
    updateStats();
    attachEventListeners();
    
    alert('Campanha criada com sucesso!');
  } catch (error) {
    console.error('Erro ao criar campanha:', error);
    alert('Erro ao criar campanha: ' + error.message);
  }
}

async function startCampaign(campaignId) {
  const campaign = campaigns.find(c => c.id === campaignId);
  if (!campaign) return;
  
  if (!confirm(`Iniciar campanha "${campaign.name}"?\n\nSerão enviadas mensagens para ${campaign.leads_count} leads via ${campaign.channel.toUpperCase()}.`)) {
    return;
  }
  
  try {
    // Atualizar status para running
    await supabase.from('campaigns').update({ status: 'running' }).eq('id', campaignId);
    
    // Buscar leads da campanha
    const leadIds = campaign.lead_ids || [];
    const leadsToContact = allLeads.filter(l => leadIds.includes(l.id));
    
    // Iniciar envio
    executeCampaign(campaign, leadsToContact);
    
    campaign.status = 'running';
    renderCampaignsList();
    attachEventListeners();
    
  } catch (error) {
    console.error('Erro ao iniciar campanha:', error);
    alert('Erro ao iniciar: ' + error.message);
  }
}

async function executeCampaign(campaign, leads) {
  const interval = (campaign.interval_seconds || 60) * 1000;
  let sent = 0;
  
  for (const lead of leads) {
    // Verificar se campanha ainda está rodando
    const { data: currentCampaign } = await supabase
      .from('campaigns')
      .select('status')
      .eq('id', campaign.id)
      .single();
    
    if (currentCampaign?.status !== 'running') {
      console.log('Campanha pausada ou parada');
      break;
    }
    
    // Substituir variáveis
    let message = campaign.message_template
      .replace(/{{nome}}/gi, lead.title || 'Olá')
      .replace(/{{cidade}}/gi, lead.city || 'sua cidade')
      .replace(/{{empresa}}/gi, lead.company || '');
    
    // Enviar mensagem
    if (campaign.channel === 'whatsapp' && lead.phone) {
      await sendWhatsAppForCampaign(lead.phone, message);
    }
    
    sent++;
    
    // Atualizar contador
    await supabase.from('campaigns').update({ messages_sent: sent }).eq('id', campaign.id);
    
    // Aguardar intervalo
    if (sent < leads.length) {
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }
  
  // Marcar como concluída
  await supabase.from('campaigns').update({ status: 'completed' }).eq('id', campaign.id);
  
  // Recarregar
  await loadData();
  renderCampaignsList();
  attachEventListeners();
}

async function sendWhatsAppForCampaign(phone, message) {
  const user = AuthService.getCurrentUser();
  
  try {
    // Buscar instância
    const { data: integration } = await supabase
      .from('company_integrations')
      .select('settings')
      .eq('company_id', user?.company?.id)
      .eq('integration_type', 'whatsapp')
      .eq('is_active', true)
      .single();
    
    if (!integration?.settings?.instance_name) {
      console.log('WhatsApp não conectado');
      return;
    }
    
    // Formatar número
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.length === 11) formattedPhone = '55' + formattedPhone;
    if (formattedPhone.length === 10) formattedPhone = '55' + formattedPhone;
    
    // Enviar
    await fetch(`${CONFIG.evolution.baseUrl}/message/sendText/${integration.settings.instance_name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': CONFIG.evolution.apiKey
      },
      body: JSON.stringify({
        number: formattedPhone,
        text: message
      })
    });
    
    console.log(`Mensagem enviada para ${phone}`);
  } catch (error) {
    console.error('Erro ao enviar WhatsApp:', error);
  }
}

async function pauseCampaign(campaignId) {
  try {
    await supabase.from('campaigns').update({ status: 'paused' }).eq('id', campaignId);
    
    const campaign = campaigns.find(c => c.id === campaignId);
    if (campaign) campaign.status = 'paused';
    
    renderCampaignsList();
    attachEventListeners();
  } catch (error) {
    console.error('Erro ao pausar:', error);
  }
}

async function editCampaign(campaignId) {
  // TODO: Implementar edição
  alert('Edição de campanha em desenvolvimento');
}

async function deleteCampaign(campaignId) {
  if (!confirm('Deseja excluir esta campanha?')) return;
  
  try {
    await supabase.from('campaigns').delete().eq('id', campaignId);
    campaigns = campaigns.filter(c => c.id !== campaignId);
    renderCampaignsList();
    updateStats();
    attachEventListeners();
  } catch (error) {
    console.error('Erro ao excluir:', error);
    alert('Erro ao excluir: ' + error.message);
  }
}
