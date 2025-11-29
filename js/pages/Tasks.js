import { supabase } from '../lib/supabase.js';

let allTasks = [];

export async function renderTasks() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in tasks-page">
      <div class="tasks-header">
        <h2 class="tasks-title">Tarefas Operacionais</h2>
        <button class="btn-new-task" id="new-task-btn">
          <i data-lucide="plus-circle"></i>
          Nova Tarefa
        </button>
      </div>

      <div class="tasks-kanban">
        <div class="task-column" data-status="a_fazer">
          <div class="column-header">
            <h3>🔵 A Fazer</h3>
            <span class="task-count" id="count-a_fazer">0</span>
          </div>
          <div class="task-list" id="tasks-a_fazer">
            <div class="loading-placeholder">Carregando...</div>
          </div>
        </div>

        <div class="task-column" data-status="fazendo">
          <div class="column-header">
            <h3>🟡 Fazendo</h3>
            <span class="task-count" id="count-fazendo">0</span>
          </div>
          <div class="task-list" id="tasks-fazendo">
            <div class="loading-placeholder">Carregando...</div>
          </div>
        </div>

        <div class="task-column" data-status="concluido">
          <div class="column-header">
            <h3>✅ Concluído</h3>
            <span class="task-count" id="count-concluido">0</span>
          </div>
          <div class="task-list" id="tasks-concluido">
            <div class="loading-placeholder">Carregando...</div>
          </div>
        </div>

        <div class="task-column" data-status="bloqueado">
          <div class="column-header">
            <h3>🔴 Bloqueado</h3>
            <span class="task-count" id="count-bloqueado">0</span>
          </div>
          <div class="task-list" id="tasks-bloqueado">
            <div class="loading-placeholder">Carregando...</div>
          </div>
        </div>
      </div>
    </div>
  `;

  await loadTasks();
  initTaskEvents();
  lucide.createIcons();
}

async function loadTasks() {
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    allTasks = data || [];
    renderTasksToColumns();
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

function renderTasksToColumns() {
  const statuses = ['a_fazer', 'fazendo', 'concluido', 'bloqueado'];
  
  statuses.forEach(status => {
    const tasks = allTasks.filter(t => t.status === status);
    const container = document.getElementById(`tasks-${status}`);
    const countEl = document.getElementById(`count-${status}`);
    
    countEl.textContent = tasks.length;
    
    if (tasks.length === 0) {
      container.innerHTML = '<p class="empty-column">Nenhuma tarefa</p>';
      return;
    }
    
    container.innerHTML = tasks.map(task => renderTaskCard(task)).join('');
  });
  
  lucide.createIcons();
}

function renderTaskCard(task) {
  const priorityColors = {
    'alta': '#ef4444',
    'media': '#f59e0b',
    'baixa': '#3b82f6'
  };
  
  const priorityColor = priorityColors[task.prioridade] || '#6b7280';
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'concluido';
  
  return `
    <div class="task-card" data-task-id="${task.id}">
      <div class="task-card-header">
        <div class="task-priority" style="background: ${priorityColor}" title="${task.prioridade}"></div>
        <h4>${task.titulo}</h4>
      </div>
      
      ${task.descricao ? `<p class="task-description">${task.descricao}</p>` : ''}
      
      <div class="task-meta">
        ${task.due_date ? `
          <div class="task-due ${isOverdue ? 'overdue' : ''}">
            <i data-lucide="calendar"></i>
            ${formatDueDate(task.due_date)}
          </div>
        ` : ''}
        
        ${task.responsavel_id ? `
          <div class="task-assignee">
            <i data-lucide="user"></i>
            Responsável
          </div>
        ` : ''}
      </div>
      
      <div class="task-actions">
        <button class="task-btn" onclick="editTask('${task.id}')">
          <i data-lucide="edit-3"></i>
        </button>
        <button class="task-btn" onclick="deleteTask('${task.id}')">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>
  `;
}

function formatDueDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = date - now;
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  
  if (days < 0) return `Atrasado ${Math.abs(days)}d`;
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Amanhã';
  
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function initTaskEvents() {
  document.getElementById('new-task-btn')?.addEventListener('click', () => openTaskModal());
}

function openTaskModal(taskId = null) {
  const task = taskId ? allTasks.find(t => t.id === taskId) : null;
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  modal.id = 'task-modal';
  
  modal.innerHTML = `
    <div class="modal-content glass-card" style="max-width: 600px;">
      <div class="modal-header">
        <h3>${task ? 'Editar Tarefa' : 'Nova Tarefa'}</h3>
        <button class="modal-close" onclick="closeTaskModal()">
          <i data-lucide="x"></i>
        </button>
      </div>
      
      <form id="task-form">
        <div class="form-group">
          <label>Título da Tarefa</label>
          <input type="text" id="task-titulo" value="${task?.titulo || ''}" required>
        </div>
        
        <div class="form-group">
          <label>Descrição</label>
          <textarea id="task-descricao" rows="3">${task?.descricao || ''}</textarea>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label>Prioridade</label>
            <select id="task-prioridade">
              <option value="baixa" ${task?.prioridade === 'baixa' ? 'selected' : ''}>Baixa</option>
              <option value="media" ${task?.prioridade === 'media' ? 'selected' : ''}>Média</option>
              <option value="alta" ${task?.prioridade === 'alta' ? 'selected' : ''}>Alta</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Status</label>
            <select id="task-status">
              <option value="a_fazer" ${task?.status === 'a_fazer' ? 'selected' : ''}>A Fazer</option>
              <option value="fazendo" ${task?.status === 'fazendo' ? 'selected' : ''}>Fazendo</option>
              <option value="bloqueado" ${task?.status === 'bloqueado' ? 'selected' : ''}>Bloqueado</option>
              <option value="concluido" ${task?.status === 'concluido' ? 'selected' : ''}>Concluído</option>
            </select>
          </div>
        </div>
        
        <div class="form-group">
          <label>Data de Vencimento</label>
          <input type="date" id="task-due-date" value="${task?.due_date ? task.due_date.split('T')[0] : ''}">
        </div>
        
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" onclick="closeTaskModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar</button>
        </div>
      </form>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  document.getElementById('task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveTask(taskId);
  });
}

window.closeTaskModal = function() {
  document.getElementById('task-modal')?.remove();
};

window.editTask = function(taskId) {
  openTaskModal(taskId);
};

window.deleteTask = async function(taskId) {
  if (!confirm('Deseja realmente excluir esta tarefa?')) return;
  
  try {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);
    
    if (error) throw error;
    
    await loadTasks();
  } catch (error) {
    console.error('Error deleting task:', error);
    alert('Erro ao excluir tarefa');
  }
};

async function saveTask(taskId) {
  const taskData = {
    titulo: document.getElementById('task-titulo').value,
    descricao: document.getElementById('task-descricao').value,
    prioridade: document.getElementById('task-prioridade').value,
    status: document.getElementById('task-status').value,
    due_date: document.getElementById('task-due-date').value || null
  };
  
  try {
    if (taskId) {
      const { error } = await supabase
        .from('tasks')
        .update(taskData)
        .eq('id', taskId);
      
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('tasks')
        .insert([taskData]);
      
      if (error) throw error;
    }
    
    closeTaskModal();
    await loadTasks();
  } catch (error) {
    console.error('Error saving task:', error);
    alert('Erro ao salvar tarefa');
  }
}
