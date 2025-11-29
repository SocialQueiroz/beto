import { supabase } from '../lib/supabase.js';
import { WhatsAppService } from '../services/WhatsAppService.js';

let allLeads = [];
let filteredLeads = [];
let expandedRows = new Set();

export async function renderLeadsList() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in">
      <div class="leads-header">
        <h2 class="leads-title">Meus Leads</h2>
        <div class="leads-actions">
          <div class="search-box">
            <i class="search-icon" data-lucide="search"></i>
            <input 
              type="text" 
              class="search-input" 
              placeholder="Buscar leads..."
              id="search-input"
            />
          </div>
          <button class="btn btn-primary" id="import-btn">
            <i data-lucide="upload" style="width: 16px; height: 16px;"></i>
            Importar CSV
          </button>
        </div>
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
  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .select('*')
      .order('data_cadastro', { ascending: false });
    
    if (error) throw error;
    
    allLeads = data || [];
    filteredLeads = [...allLeads];
    renderTable();
  } catch (error) {
    console.error('Error fetching leads:', error);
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

  container.innerHTML = `
    <div class="leads-table-container">
      <table class="leads-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Lead</th>
            <th>Status</th>
            <th>Temperatura</th>
            <th>Avaliação</th>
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

function renderLeadRow(lead) {
  const isExpanded = expandedRows.has(lead.id);
  const initials = lead.title.substring(0, 2).toUpperCase();
  const statusClass = lead.status_contato.toLowerCase().replace(/\s+/g, '-');
  // Remove mtc-, MTC-, mtc, MTC (case insensitive)
  const displayId = lead.mtc_id.replace(/^(mtc|MTC)-?/i, '');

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

  // Import button
  document.getElementById('import-btn')?.addEventListener('click', () => {
    window.location.hash = '#/import';
  });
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
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase();
      filteredLeads = allLeads.filter(lead => 
        lead.title.toLowerCase().includes(term) || 
        lead.mtc_id.toLowerCase().includes(term) ||
        (lead.city && lead.city.toLowerCase().includes(term))
      );
      renderTable();
    });
  }
}
