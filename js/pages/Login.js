import { AuthService } from '../services/AuthService.js';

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
          <div class="brand-header">
            <img src="src/assets/beto_icon.png" alt="Beto Logo" class="login-logo-img" style="width: 48px; height: 48px; object-fit: contain;">
            <h1>Beto CRM</h1>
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

  // Event listener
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
