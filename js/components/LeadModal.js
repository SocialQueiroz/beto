export function renderModal(lead) {
  if (!lead) return '';

  const formattedDate = new Date(lead.data_cadastro).toLocaleDateString('pt-BR');

  return `
    <div class="modal-overlay" id="lead-modal">
      <div class="modal-container">
        <div class="modal-header">
          <div class="modal-header-content">
            <h2>${lead.nome_estabelecimento}</h2>
            <div class="modal-header-meta">
              <span class="modal-status-badge">${lead.status_venda}</span>
              <span>•</span>
              <span>Cadastrado em ${formattedDate}</span>
            </div>
          </div>
          <button class="modal-close-btn" id="modal-close">
            <i data-lucide="x" style="width: 24px; height: 24px;"></i>
          </button>
        </div>

        <div class="modal-tabs">
          <button class="modal-tab active" data-tab="details">Detalhes</button>
          <button class="modal-tab" data-tab="history">Histórico</button>
        </div>

        <div class="modal-content">
          <div id="modal-details-content" class="modal-details-grid">
            <div class="modal-field">
              <label class="modal-field-label">Telefone</label>
              <div class="modal-field-value">
                <i data-lucide="phone"></i>
                <span>${lead.telefone_principal || '-'}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Email</label>
              <div class="modal-field-value">
                <i data-lucide="mail"></i>
                <span>${lead.email_principal || '-'}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Cidade</label>
              <div class="modal-field-value">
                <i data-lucide="map-pin"></i>
                <span>${lead.cidade || '-'}</span>
              </div>
            </div>

            <div class="modal-field">
              <label class="modal-field-label">Temperatura</label>
              <div class="modal-field-value">
                <span style="font-weight: 700; color: ${getTemperatureColor(lead.temperatura_lead)}">
                  ${lead.temperatura_lead}
                </span>
              </div>
            </div>
          </div>

          <div id="modal-history-content" class="modal-history hidden">
            ${renderHistory(lead.historico_atividades)}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderHistory(history) {
  if (!history || history.length === 0) {
    return `
      <div class="history-empty">
        Nenhum histórico registrado.
      </div>
    `;
  }

  return history.map(item => `
    <div class="history-item">
      <div class="history-dot"></div>
      <div class="history-content">
        <p>${item.descricao || 'Atividade registrada'}</p>
        <span>${item.data ? new Date(item.data).toLocaleString('pt-BR') : '-'}</span>
      </div>
    </div>
  `).join('');
}

function getTemperatureColor(temp) {
  const colors = {
    'HOT': '#f87171',
    'WARM': '#fb923c',
    'COLD': '#60a5fa'
  };
  return colors[temp] || colors['COLD'];
}

export function initModalEvents() {
  // Close button
  document.getElementById('modal-close')?.addEventListener('click', closeModal);

  // Click outside to close
  document.getElementById('lead-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'lead-modal') {
      closeModal();
    }
  });

  // Tab switching
  document.querySelectorAll('.modal-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;
      
      // Update active tab
      document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Show/hide content
      if (targetTab === 'details') {
        document.getElementById('modal-details-content').classList.remove('hidden');
        document.getElementById('modal-history-content').classList.add('hidden');
      } else {
        document.getElementById('modal-details-content').classList.add('hidden');
        document.getElementById('modal-history-content').classList.remove('hidden');
      }
    });
  });
}

function closeModal() {
  const modal = document.getElementById('lead-modal');
  if (modal) {
    modal.remove();
  }
}
