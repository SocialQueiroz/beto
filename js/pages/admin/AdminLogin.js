// =====================================================
// BETO V1.3 - ADMIN LOGIN PAGE
// Página de login exclusiva para Super Admins
// =====================================================

import { AuthService } from '../../services/AuthService.js';

export function renderAdminLogin() {
  const container = document.getElementById('app-container');
  
  container.innerHTML = `
    <div class="login-page admin-login-page">
      <div class="login-card glass-card">
        <div class="login-header">
          <div class="login-logo">
            <span class="logo-text">BETO</span>
            <span class="logo-badge">ADMIN</span>
          </div>
          <p class="login-subtitle">Painel de Administração</p>
        </div>
        
        <form id="admin-login-form" class="login-form">
          <div class="form-group">
            <label for="admin-email">Email do Admin</label>
            <input 
              type="email" 
              id="admin-email" 
              name="email"
              placeholder="admin@beto.app"
              required
            >
          </div>
          
          <div class="form-group">
            <label for="admin-password">Senha</label>
            <input 
              type="password" 
              id="admin-password" 
              name="password"
              placeholder="••••••••"
              required
            >
          </div>
          
          <div id="admin-login-error" class="login-error" style="display: none;"></div>
          
          <button type="submit" class="btn-primary btn-block">
            <i data-lucide="shield"></i>
            Acessar Painel Admin
          </button>
        </form>
        
        <div class="login-footer">
          <a href="#/login" class="back-link">
            <i data-lucide="arrow-left"></i>
            Voltar para login normal
          </a>
        </div>
      </div>
    </div>
  `;
  
  // Aplicar estilos admin
  const style = document.createElement('style');
  style.textContent = `
    .admin-login-page {
      background: linear-gradient(135deg, #0d0d0d 0%, #1a1a2e 100%);
    }
    
    .admin-login-page .login-card {
      border: 1px solid rgba(139, 92, 246, 0.3);
    }
    
    .logo-badge {
      display: inline-block;
      margin-left: 8px;
      padding: 4px 10px;
      background: linear-gradient(135deg, #8b5cf6, #6366f1);
      border-radius: 6px;
      font-size: 12px;
      font-weight: 700;
      color: white;
      vertical-align: middle;
    }
    
    .login-footer {
      margin-top: 24px;
      text-align: center;
    }
    
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #6b7280;
      font-size: 14px;
      text-decoration: none;
    }
    
    .back-link:hover {
      color: #8b5cf6;
    }
  `;
  document.head.appendChild(style);
  
  // Re-criar ícones
  if (window.lucide) {
    window.lucide.createIcons();
  }
  
  // Handler do form
  document.getElementById('admin-login-form').addEventListener('submit', handleAdminLogin);
}

async function handleAdminLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  const errorDiv = document.getElementById('admin-login-error');
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
  errorDiv.style.display = 'none';
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i data-lucide="loader"></i> Verificando...';
  
  try {
    await AuthService.loginSuperAdmin(email, password);
    
    // Redirecionar para dashboard admin
    window.location.hash = '#/admin';
    
  } catch (error) {
    errorDiv.textContent = error.message;
    errorDiv.style.display = 'block';
    
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i data-lucide="shield"></i> Acessar Painel Admin';
    
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }
}
