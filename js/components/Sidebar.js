import { AuthService } from '../services/AuthService.js';

// Lista de emails de super admins (ÚNICO email autorizado)
const SUPER_ADMIN_EMAIL = 'social.queirozz@gmail.com';

// Verificação simples de super admin
function checkIsSuperAdmin() {
  const user = AuthService.getCurrentUser();
  if (!user || !user.email) return false;
  
  // APENAS este email específico
  return user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}

export async function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  const user = AuthService.getCurrentUser();
  
  // Verificar se é super admin (síncrono, sem cache compartilhado)
  const isSuperAdmin = checkIsSuperAdmin();
  
  const navItems = [
    { path: '/', icon: 'list', label: 'Leads' },
    { path: '/pipeline', icon: 'git-branch', label: 'Pipeline' },
    { path: '/team', icon: 'users', label: 'Equipe' },
    { path: '/tasks', icon: 'check-square', label: 'Tarefas' },
    { path: '/contracts', icon: 'file-text', label: 'Contratos' },
    { path: '/finance', icon: 'dollar-sign', label: 'Financeiro' },
    { path: '/calendar', icon: 'calendar', label: 'Agenda' },
    { path: '/analytics', icon: 'bar-chart-3', label: 'Análise' },
    { path: '/beto', icon: 'bot', label: 'Beto AI' },
    { path: '/campaigns', icon: 'rocket', label: 'Campanhas' },
    { path: '/integrations', icon: 'plug', label: 'Integrações' },
    { path: '/settings', icon: 'settings', label: 'Configurações' }
  ];




  const currentPath = window.location.hash.slice(1) || '/';
  
  const initials = (user?.full_name || user?.email || 'U').substring(0, 2).toUpperCase();
  const today = new Date().toLocaleDateString('pt-BR', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric' 
  });

  const roleLabels = {
    'admin': 'Administrador',
    'manager': 'Gerente',
    'member': 'Membro'
  };

  sidebar.innerHTML = `
    <div class="sidebar-header">
      <img src="/src/assets/logo_completa.png" alt="Beto CRM" class="sidebar-logo-img">
    </div>
    
    <nav class="sidebar-nav">
      ${navItems.map(item => `
        <a href="#${item.path}" class="nav-link ${currentPath === item.path ? 'active' : ''}" data-path="${item.path}">
          <i data-lucide="${item.icon}"></i>
          <span>${item.label}</span>
        </a>
      `).join('')}
      
      ${isSuperAdmin ? `
        <a href="#/admin" class="nav-link ${currentPath.startsWith('/admin') ? 'active' : ''}">
          <i data-lucide="shield"></i>
          <span>Admin</span>
        </a>
      ` : ''}
    </nav>

    <div class="sidebar-user">
      <div class="user-card">
        <div class="user-avatar-container">
          ${user?.avatar_url 
            ? `<img src="${user.avatar_url}" class="user-avatar" alt="${user.full_name}">` 
            : `<div class="user-avatar-placeholder">${initials}</div>`
          }
        </div>
        <div class="user-info">
          <h4>Bem-vindo</h4>
          <p class="user-name">${user?.full_name || user?.email || 'Usuário'}</p>
          <span class="user-role">${roleLabels[user?.role] || 'Membro'}</span>
          <span class="today-date">Hoje é ${today}</span>
        </div>
      </div>
      <button class="btn-logout" onclick="handleLogout()">
        <i data-lucide="log-out"></i>
        Sair
      </button>
    </div>

    <div class="sidebar-footer">v2.0.0</div>
  `;

  // Initialize Lucide icons
  lucide.createIcons();
}

// Função global para logout
window.handleLogout = async () => {
  await AuthService.logout();
  window.location.reload();
};
