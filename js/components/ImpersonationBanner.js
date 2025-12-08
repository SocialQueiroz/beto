// =====================================================
// BETO - IMPERSONATION BANNER
// Banner que aparece quando Super Admin está impersonando
// =====================================================

import { supabase } from '../lib/supabase.js';

export function checkImpersonation() {
  const user = JSON.parse(localStorage.getItem('beto_user') || '{}');
  const superAdmin = JSON.parse(sessionStorage.getItem('beto_super_admin') || 'null');
  
  if (user.isImpersonating && superAdmin) {
    renderBanner(user);
  }
}

function renderBanner(user) {
  // Remove banner existente
  const existing = document.getElementById('impersonation-banner');
  if (existing) existing.remove();
  
  const banner = document.createElement('div');
  banner.id = 'impersonation-banner';
  banner.className = 'impersonation-banner';
  banner.innerHTML = `
    <i data-lucide="user-check" style="width: 20px; height: 20px;"></i>
    <span>Você está visualizando como: <strong>${user.company?.name || 'Empresa'}</strong> (${user.email})</span>
    <button onclick="ImpersonationBanner.exit()">
      <i data-lucide="log-out" style="width: 16px; height: 16px;"></i>
      Voltar ao Admin
    </button>
  `;
  
  document.body.prepend(banner);
  
  // Ajustar padding do app
  const app = document.getElementById('app');
  if (app) app.style.paddingTop = '50px';
  
  if (window.lucide) window.lucide.createIcons();
}

window.ImpersonationBanner = {
  exit() {
    // Limpar impersonação
    localStorage.removeItem('beto_user');
    sessionStorage.removeItem('beto_super_admin');
    
    // Redirecionar para admin
    window.location.hash = '#/admin';
    window.location.reload();
  }
};
