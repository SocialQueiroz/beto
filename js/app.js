import { AuthService } from './services/AuthService.js';
import { renderLogin } from './pages/Login.js';
import { renderSidebar } from './components/Sidebar.js?v=31';
import { renderLeadsList } from './pages/LeadsList.js?v=31';
import { renderPipeline } from './pages/Pipeline.js?v=31';
import { renderTasks } from './pages/Tasks.js?v=31';
import { renderContracts } from './pages/Contracts.js?v=31';
import { renderFinance } from './pages/Finance.js?v=31';
import { renderCalendar } from './pages/Calendar.js?v=31';
import { renderAnalytics } from './pages/Analytics.js?v=31';
import { renderBeto } from './pages/Beto.js?v=31';
import { renderSettings } from './pages/Settings.js?v=31';
import { renderTeam } from './pages/Team.js?v=31';
import { renderIntegrations } from './pages/Integrations.js';
import { checkImpersonation } from './components/ImpersonationBanner.js';
import { renderOnboarding, checkNeedsOnboarding } from './pages/Onboarding.js';
import { renderGoalInterview, needsGoalInterview } from './pages/GoalInterview.js';
import { renderCampaigns } from './pages/Campaigns.js';

// Router Configuration (Rotas normais)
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
  '/settings': renderSettings,
  '/integrations': renderIntegrations,
  '/goal-interview': renderGoalInterview,
  '/campaigns': renderCampaigns
};



async function router() {
  const appContainer = document.getElementById('app-container');
  const app = document.getElementById('app');
  const path = window.location.hash.slice(1) || '/';
  
  // =====================================================
  // ROTAS DE ADMIN (Super Admin)
  // =====================================================
  if (path.startsWith('/admin')) {
    try {
      const user = AuthService.getCurrentUser();
      const isSuperAdmin = user?.email?.toLowerCase() === 'social.queirozz@gmail.com';
      
      if (!isSuperAdmin) {
        window.location.hash = '#/';
        return;
      }
      
      appContainer.style.display = 'none';
      app.style.display = 'flex';
      renderSidebar();
      
      // Sempre carregar o dashboard (tudo é feito com modais)
      const { renderAdminDashboard } = await import('./pages/admin/AdminDashboard.js');
      await renderAdminDashboard();
      
      if (window.lucide) window.lucide.createIcons();
      return;
    } catch (error) {
      console.error('Erro ao carregar módulo admin:', error);
      window.location.hash = '#/';
    }
  }
  
  // =====================================================
  // AUTH GUARD: Se não estiver autenticado, força o Login
  // =====================================================
  const isAuthenticated = AuthService.isAuthenticated();
  
  if (!isAuthenticated) {
    if (path !== '/login') {
      window.history.replaceState(null, null, ' ');
    }

    appContainer.style.display = 'block';
    app.style.display = 'none';
    renderLogin();
    return;
  }

  // =====================================================
  // VERIFICAR SE PRECISA DE ONBOARDING
  // =====================================================
  if (checkNeedsOnboarding() && path !== '/onboarding') {
    appContainer.style.display = 'block';
    app.style.display = 'none';
    renderOnboarding();
    return;
  }

  // =====================================================
  // VERIFICAR SETUP DE EMPRESA (Multi-tenant)
  // =====================================================
  try {
    const { checkNeedsCompanySetup, checkFirstLogin, showPasswordChangeModal, startCompanySetup } = await import('./components/CompanySetup.js');
    
    // Primeiro login - trocar senha
    const needsPasswordChange = await checkFirstLogin();
    if (needsPasswordChange) {
      showPasswordChangeModal(async () => {
        // Após trocar senha, verificar setup
        const needsSetup = await checkNeedsCompanySetup();
        if (needsSetup) {
          await startCompanySetup();
        }
        router(); // Recarregar
      });
      return;
    }
    
    // Empresa precisa de setup inicial
    const needsSetup = await checkNeedsCompanySetup();
    if (needsSetup) {
      await startCompanySetup();
    }
  } catch (error) {
    console.log('Setup check error (ignorável se não for primeiro login):', error);
  }

  // =====================================================
  // USUÁRIO AUTENTICADO
  // =====================================================
  appContainer.style.display = 'none';
  app.style.display = 'flex';

  // Verificar banner de impersonação
  checkImpersonation();

  // Roteamento normal
  const renderPage = routes[path] || routes['/'];
  
  renderSidebar();
  await renderPage();
  
  // =====================================================
  // GUIA DE USUÁRIO (primeiro acesso)
  // =====================================================
  try {
    const { shouldShowGuide, startUserGuide } = await import('./components/UserGuide.js');
    if (shouldShowGuide()) {
      setTimeout(() => startUserGuide(), 1000); // Pequeno delay para página carregar
    }
  } catch (error) {
    console.log('User guide não disponível:', error);
  }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  router();
  
  // Listen to hash changes (Navegação)
  window.addEventListener('hashchange', router);
});
