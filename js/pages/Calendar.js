import { supabase } from '../lib/supabase.js';

let currentDate = new Date();
let allMeetings = [];
let allLeads = [];

export async function renderCalendar() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in calendar-page">
      <div class="page-header">
        <div class="page-title-wrapper">
          <h2 class="page-title">
            <i data-lucide="check-square"></i>
            Tarefas Operacionais
          </h2>
          <p class="page-subtitle">Gerencie sua agenda e compromissos</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="new-meeting-btn">
            <i data-lucide="plus"></i>
            Nova Tarefa
          </button>
        </div>
      </div>

      <div class="calendar-layout">
        <!-- Calendar Grid -->
        <div class="calendar-container glass-card">
          <div class="calendar-controls">
            <button class="calendar-nav-btn" id="prev-month">
              <i data-lucide="chevron-left"></i>
            </button>
            <h3 id="current-month"></h3>
            <button class="calendar-nav-btn" id="next-month">
              <i data-lucide="chevron-right"></i>
            </button>
          </div>
          <div id="calendar-grid"></div>
        </div>

        <!-- Sidebar: Upcoming Meetings -->
        <div class="meetings-sidebar glass-card">
          <h3 class="sidebar-title">Próximas Reuniões</h3>
          <div id="upcoming-meetings"></div>
        </div>
      </div>
    </div>

    <!-- Modal: New Meeting -->
    <div id="meeting-modal" class="modal" style="display: none;">
      <div class="modal-content glass-card">
        <div class="modal-header">
          <h3>Nova Reunião</h3>
          <button class="modal-close" id="close-modal">
            <i data-lucide="x"></i>
          </button>
        </div>
        <form id="meeting-form">
          <div class="form-group">
            <label>Lead</label>
            <select id="meeting-lead" required>
              <option value="">Selecione um lead...</option>
            </select>
          </div>
          <div class="form-group">
            <label>Data</label>
            <input type="date" id="meeting-date" required>
          </div>
          <div class="form-group">
            <label>Horário</label>
            <input type="time" id="meeting-time" required>
          </div>
          <div class="form-group">
            <label>Tipo</label>
            <select id="meeting-type" required>
              <option value="Reunião">Reunião</option>
              <option value="Ligação">Ligação</option>
              <option value="Apresentação">Apresentação</option>
              <option value="Follow-up">Follow-up</option>
            </select>
          </div>
          <div class="form-group">
            <label>Observações</label>
            <textarea id="meeting-notes" rows="3"></textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="cancel-modal">Cancelar</button>
            <button type="submit" class="btn btn-primary">Criar Reunião</button>
          </div>
        </form>
      </div>
    </div>
  `;

  await loadData();
  renderCalendarGrid();
  renderUpcomingMeetings();
  initEventListeners();
  lucide.createIcons();
}

async function loadData() {
  try {
    // Load leads
    const { data: leadsData, error: leadsError } = await supabase
      .from('leads_pipeline')
      .select('id, title, mtc_id');
    
    if (leadsError) throw leadsError;
    allLeads = leadsData || [];

    // Load meetings from data_proximo_contato
    const { data: meetingsData, error: meetingsError } = await supabase
      .from('leads_pipeline')
      .select('id, title, data_proximo_contato, notas')
      .not('data_proximo_contato', 'is', null);
    
    if (meetingsError) throw meetingsError;
    
    allMeetings = (meetingsData || []).map(m => ({
      id: m.id,
      lead_title: m.title,
      date: new Date(m.data_proximo_contato),
      notes: m.notas,
      type: 'Reunião',
      completed: false
    }));

    // Populate lead select
    const leadSelect = document.getElementById('meeting-lead');
    if (leadSelect) {
      leadSelect.innerHTML = `
        <option value="">Selecione um lead...</option>
        ${allLeads.map(lead => `
          <option value="${lead.id}">${lead.title} (${lead.mtc_id})</option>
        `).join('')}
      `;
    }
  } catch (error) {
    console.error('Error loading data:', error);
  }
}

function renderCalendarGrid() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  // Update month label
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  document.getElementById('current-month').textContent = `${monthNames[month]} ${year}`;

  // Calculate calendar days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const grid = document.getElementById('calendar-grid');
  
  let html = '<div class="calendar-weekdays">';
  ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].forEach(day => {
    html += `<div class="weekday">${day}</div>`;
  });
  html += '</div><div class="calendar-days">';

  // Previous month days
  for (let i = firstDay - 1; i >= 0; i--) {
    html += `<div class="calendar-day other-month">${daysInPrevMonth - i}</div>`;
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const isToday = isSameDay(date, new Date());
    const meetings = getMeetingsForDate(date);
    
    html += `
      <div class="calendar-day ${isToday ? 'today' : ''} ${meetings.length > 0 ? 'has-meetings' : ''}" data-date="${date.toISOString()}">
        <div class="day-number">${day}</div>
        ${meetings.length > 0 ? `<div class="meeting-indicator">${meetings.length}</div>` : ''}
      </div>
    `;
  }

  // Next month days to complete the grid
  const totalCells = firstDay + daysInMonth;
  const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remainingCells; i++) {
    html += `<div class="calendar-day other-month">${i}</div>`;
  }

  html += '</div>';
  grid.innerHTML = html;
}

function renderUpcomingMeetings() {
  const container = document.getElementById('upcoming-meetings');
  const upcoming = allMeetings
    .filter(m => m.date >= new Date() && !m.completed)
    .sort((a, b) => a.date - b.date)
    .slice(0, 10);

  if (upcoming.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="calendar-x"></i>
        <p>Nenhuma reunião agendada</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  container.innerHTML = upcoming.map(meeting => `
    <div class="meeting-item">
      <div class="meeting-date-badge">
        <div class="meeting-day">${meeting.date.getDate()}</div>
        <div class="meeting-month">${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][meeting.date.getMonth()]}</div>
      </div>
      <div class="meeting-details">
        <h4>${meeting.lead_title}</h4>
        <p class="meeting-time">
          <i data-lucide="clock"></i>
          ${meeting.date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </p>
        ${meeting.notes ? `<p class="meeting-notes">${meeting.notes}</p>` : ''}
      </div>
      <button class="meeting-complete-btn" data-meeting-id="${meeting.id}">
        <i data-lucide="check"></i>
      </button>
    </div>
  `).join('');

  lucide.createIcons();
}

function initEventListeners() {
  // Month navigation
  document.getElementById('prev-month')?.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendarGrid();
  });

  document.getElementById('next-month')?.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendarGrid();
  });

  // New meeting modal
  document.getElementById('new-meeting-btn')?.addEventListener('click', openModal);
  document.getElementById('close-modal')?.addEventListener('click', closeModal);
  document.getElementById('cancel-modal')?.addEventListener('click', closeModal);

  // Form submission
  document.getElementById('meeting-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await createMeeting();
  });

  // Complete meeting buttons
  document.querySelectorAll('.meeting-complete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      await completeMeeting(btn.dataset.meetingId);
    });
  });
}

function openModal() {
  const modal = document.getElementById('meeting-modal');
  modal.style.display = 'flex';
  lucide.createIcons();
}

function closeModal() {
  const modal = document.getElementById('meeting-modal');
  modal.style.display = 'none';
  document.getElementById('meeting-form').reset();
}

async function createMeeting() {
  const leadId = document.getElementById('meeting-lead').value;
  const date = document.getElementById('meeting-date').value;
  const time = document.getElementById('meeting-time').value;
  const type = document.getElementById('meeting-type').value;
  const notes = document.getElementById('meeting-notes').value;

  const datetime = new Date(`${date}T${time}`);

  try {
    const { error } = await supabase
      .from('leads_pipeline')
      .update({ 
        data_proximo_contato: datetime.toISOString(),
        notas: notes 
      })
      .eq('id', leadId);

    if (error) throw error;

    closeModal();
    await loadData();
    renderCalendarGrid();
    renderUpcomingMeetings();
    lucide.createIcons();
  } catch (error) {
    console.error('Error creating meeting:', error);
    alert('Erro ao criar reunião');
  }
}

async function completeMeeting(meetingId) {
  try {
    const { error } = await supabase
      .from('leads_pipeline')
      .update({ data_proximo_contato: null })
      .eq('id', meetingId);

    if (error) throw error;

    await loadData();
    renderCalendarGrid();
    renderUpcomingMeetings();
    lucide.createIcons();
  } catch (error) {
    console.error('Error completing meeting:', error);
  }
}

function getMeetingsForDate(date) {
  return allMeetings.filter(m => isSameDay(m.date, date));
}

function isSameDay(date1, date2) {
  return date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear();
}
