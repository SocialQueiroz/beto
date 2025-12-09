import { AuthService } from '../services/AuthService.js';
import { CONFIG } from '../lib/config.js';

export async function renderLogin() {
  const container = document.getElementById('app-container');
  
  container.innerHTML = `
    <div class="login-wrapper">
      <div class="login-background">
        <div class="shape shape-1"></div>
        <div class="shape shape-2"></div>
        <div class="shape shape-3"></div>
      </div>
      
      <div class="login-container animate-fade-in">
        <div class="login-left">
          <a href="landing.html" class="back-to-landing">
            <i data-lucide="arrow-left"></i>
            <span>Voltar</span>
          </a>
          
          <div class="brand-header">
            <img src="src/assets/beto_icon.png" alt="Beto Logo" class="login-logo-img" style="width: 48px; height: 48px; object-fit: contain;">
            <h1>Beto</h1>
          </div>

          <div class="login-welcome">
            <h2>Bem-vindo de volta</h2>
            <p>Acesse sua conta para gerenciar leads e acompanhar o progresso da equipe.</p>
          </div>
          
          <form id="login-form" class="modern-form">
            <div class="input-group">
              <label for="email">E-mail Corporativo</label>
              <div class="input-wrapper">
                <i data-lucide="mail"></i>
                <input 
                  type="email" 
                  id="email" 
                  placeholder="nome@exemplo.com" 
                  required 
                  autocomplete="email"
                />
              </div>
            </div>

            <div class="input-group">
              <label for="password">Senha</label>
              <div class="input-wrapper">
                <i data-lucide="lock"></i>
                <input 
                  type="password" 
                  id="password" 
                  placeholder="••••••••" 
                  required 
                  autocomplete="current-password"
                />
              </div>
            </div>

            <button type="submit" class="btn-login">
              <span>Acessar Sistema</span>
              <i data-lucide="arrow-right"></i>
            </button>

            <div id="login-error" class="error-message" style="display: none;">
              <i data-lucide="alert-circle"></i>
              <span></span>
            </div>
          </form>
          
          <!-- Divider -->
          <div class="login-divider">
            <span>ou</span>
          </div>
          
          <!-- Google Login Button -->
          <button type="button" class="btn-google" id="google-login-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>Continuar com Google</span>
          </button>
          
          <div class="login-register-link">
            <p>Não tem uma conta? <a href="#" id="show-register-btn">Criar conta grátis</a></p>
          </div>

          <div class="login-footer">
            <p>© 2024 Master Technologies. Todos os direitos reservados.</p>
          </div>
        </div>

        
        <div class="login-right">
          <div class="glass-showcase">
            <h3>Gestão Inteligente</h3>
            <p>Automatize processos, acompanhe métricas e feche mais negócios com o poder da IA.</p>
          </div>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();

  // Event listener - Login normal
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('login-error');
    const errorSpan = errorDiv.querySelector('span');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalBtnContent = submitBtn.innerHTML;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner-sm"></div> Acessando...';
    errorDiv.style.display = 'none';

    try {
      const user = await AuthService.login(email, password);
      
      if (user.must_change_password) {
        showChangePasswordModal(user);
      } else {
        window.location.reload();
      }
    } catch (error) {
      errorSpan.textContent = error.message;
      errorDiv.style.display = 'flex';
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnContent;
      lucide.createIcons();
    }
  });
  
  // Event listener - Login com Google
  document.getElementById('google-login-btn').addEventListener('click', handleGoogleLogin);
  
  // Event listener - Criar conta
  document.getElementById('show-register-btn').addEventListener('click', (e) => {
    e.preventDefault();
    showRegisterModal();
  });
}


// Função para login com Google OAuth
function handleGoogleLogin() {
  const { clientId, redirectUri, scopes } = CONFIG.google;
  
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scopes.join(' '))}` +
    `&access_type=offline` +
    `&prompt=consent`;
  
  // Redirecionar para Google OAuth
  window.location.href = authUrl;
}


function showChangePasswordModal(user) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  
  modal.innerHTML = `
    <div class="modal-card glass-effect animate-scale-in">
      <div class="modal-header-center">
        <div class="icon-circle">
          <i data-lucide="shield-check"></i>
        </div>
        <h3>Segurança da Conta</h3>
        <p>Para sua segurança, defina uma nova senha para continuar.</p>
      </div>

      <form id="change-password-form" class="modern-form">
        <div class="input-group">
          <label for="new-password">Nova Senha</label>
          <div class="input-wrapper">
            <i data-lucide="key"></i>
            <input 
              type="password" 
              id="new-password" 
              placeholder="Mínimo 8 caracteres" 
              required 
              minlength="8"
            />
          </div>
        </div>

        <div class="input-group">
          <label for="confirm-password">Confirmar Senha</label>
          <div class="input-wrapper">
            <i data-lucide="check-circle"></i>
            <input 
              type="password" 
              id="confirm-password" 
              placeholder="Repita a nova senha" 
              required 
              minlength="8"
            />
          </div>
        </div>

        <button type="submit" class="btn-primary-lg">
          Atualizar Senha
        </button>

        <div id="change-error" class="error-message" style="display: none;">
          <i data-lucide="alert-circle"></i>
          <span></span>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();

  document.getElementById('change-password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const errorDiv = document.getElementById('change-error');
    const errorSpan = errorDiv.querySelector('span');

    if (newPassword !== confirmPassword) {
      errorSpan.textContent = 'As senhas não coincidem';
      errorDiv.style.display = 'flex';
      return;
    }

    try {
      await AuthService.changePassword(user.id, newPassword);
      user.must_change_password = false;
      AuthService.setCurrentUser(user);
      window.location.reload();
    } catch (error) {
      errorSpan.textContent = error.message;
      errorDiv.style.display = 'flex';
    }
  });
}

// Modal de Registro
function showRegisterModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'register-modal';
  
  modal.innerHTML = `
    <div class="modal-card glass-effect animate-scale-in" style="max-width: 480px;">
      <button class="modal-close-x" onclick="document.getElementById('register-modal').remove()">
        <i data-lucide="x"></i>
      </button>
      
      <div class="modal-header-center">
        <div class="icon-circle" style="background: rgba(139, 92, 246, 0.1);">
          <i data-lucide="rocket" style="color: #8b5cf6;"></i>
        </div>
        <h3>Criar Conta Grátis</h3>
        <p>Comece a usar o Beto agora mesmo</p>
      </div>

      <form id="register-form" class="modern-form">
        <div class="input-group">
          <label for="reg-company">Nome da Empresa</label>
          <div class="input-wrapper">
            <i data-lucide="building-2"></i>
            <input 
              type="text" 
              id="reg-company" 
              placeholder="Sua empresa" 
              required 
            />
          </div>
        </div>
        
        <div class="input-group">
          <label for="reg-name">Seu Nome</label>
          <div class="input-wrapper">
            <i data-lucide="user"></i>
            <input 
              type="text" 
              id="reg-name" 
              placeholder="Seu nome completo" 
              required 
            />
          </div>
        </div>

        <div class="input-group">
          <label for="reg-email">E-mail</label>
          <div class="input-wrapper">
            <i data-lucide="mail"></i>
            <input 
              type="email" 
              id="reg-email" 
              placeholder="seu@email.com" 
              required 
            />
          </div>
        </div>

        <div class="input-group">
          <label for="reg-password">Senha</label>
          <div class="input-wrapper">
            <i data-lucide="lock"></i>
            <input 
              type="password" 
              id="reg-password" 
              placeholder="Mínimo 8 caracteres" 
              required 
              minlength="8"
            />
          </div>
        </div>

        <button type="submit" class="btn-login" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
          <span>Criar Minha Conta</span>
          <i data-lucide="arrow-right"></i>
        </button>

        <div id="register-error" class="error-message" style="display: none;">
          <i data-lucide="alert-circle"></i>
          <span></span>
        </div>
        
        <div id="register-success" class="success-message" style="display: none;">
          <i data-lucide="check-circle"></i>
          <span></span>
        </div>
      </form>
      
      <p style="text-align: center; margin-top: 1rem; font-size: 0.9rem; color: #64748b;">
        Já tem conta? <a href="#" onclick="document.getElementById('register-modal').remove();" style="color: #8b5cf6; font-weight: 600;">Fazer login</a>
      </p>
    </div>
  `;

  document.body.appendChild(modal);
  lucide.createIcons();

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const companyName = document.getElementById('reg-company').value;
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const errorDiv = document.getElementById('register-error');
    const successDiv = document.getElementById('register-success');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalBtnContent = submitBtn.innerHTML;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner-sm"></div> Criando...';
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';

    try {
      await AuthService.register(companyName, name, email, password);
      
      successDiv.querySelector('span').textContent = 'Conta criada! Redirecionando...';
      successDiv.style.display = 'flex';
      
      setTimeout(() => {
        document.getElementById('register-modal').remove();
        window.location.reload();
      }, 1500);
      
    } catch (error) {
      errorDiv.querySelector('span').textContent = error.message;
      errorDiv.style.display = 'flex';
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnContent;
      lucide.createIcons();
    }
  });
}

