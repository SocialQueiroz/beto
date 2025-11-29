import { AuthService } from './services/AuthService.js';
import { renderLogin } from './pages/Login.js';
import { renderSidebar } from './components/Sidebar.js?v=29';
import { renderLeadsList } from './pages/LeadsList.js?v=29';
import { renderPipeline } from './pages/Pipeline.js?v=29';
import { renderTasks } from './pages/Tasks.js?v=29';
import { renderContracts } from './pages/Contracts.js?v=29';
import { renderFinance } from './pages/Finance.js?v=29';
import { renderCalendar } from './pages/Calendar.js?v=29';
import { renderAnalytics } from './pages/Analytics.js?v=29';
import { renderBeto } from './pages/Beto.js?v=29';
import { renderSettings } from './pages/Settings.js?v=29';
import { renderTeam } from './pages/Team.js?v=29';

// Router Configuration
const routes = {
  '/': renderLeadsList,
  '/pipeline': renderPipeline,
  '/tasks': renderTasks,
  '/contracts': renderContracts,
  '/finance': renderFinance,
  '/calendar': renderCalendar,
  '/analytics': renderAnalytics,
  '/team': renderTeam,
  '/beto': renderBeto,
  '/settings': renderSettings
};

function router() {
  const appContainer = document.getElementById('app-container');
  const app = document.getElementById('app');
  const isAuthenticated = AuthService.isAuthenticated();
  
  // 🔒 AUTH GUARD: Se não estiver autenticado, força o Login
  if (!isAuthenticated) {
    // Se tentar acessar qualquer rota interna, limpa o hash
    if (window.location.hash && window.location.hash !== '#/login') {
      window.history.replaceState(null, null, ' '); // Remove o hash da URL
    }

    appContainer.style.display = 'block';
    app.style.display = 'none';
    renderLogin();
    return;
  }

  // Se estiver autenticado, mostra o App
  appContainer.style.display = 'none';
  app.style.display = 'flex';

  // Roteamento
  const path = window.location.hash.slice(1) || '/';
  
  // Se tentar acessar rota inválida, vai para Home
  const renderPage = routes[path] || routes['/'];
  
  // Renderiza Sidebar e Página
  renderSidebar();
  renderPage();
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  router();
  
  // Listen to hash changes (Navegação)
  window.addEventListener('hashchange', router);
});
