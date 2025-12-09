// =====================================================
// BETO - INTEGRATIONS HUB
// Página de gerenciamento de integrações
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

const INTEGRATIONS = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: 'message-circle',
    description: 'Conecte seu WhatsApp para enviar mensagens automáticas',
    color: '#25D366',
    plan: 'growth'
  },
  {
    id: 'email',
    name: 'Gmail',
    icon: 'mail',
    description: 'Conecte seu Gmail para emails automáticos',
    color: '#EA4335',
    plan: 'growth'
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    icon: 'calendar',
    description: 'Sincronize reuniões e agendamentos',
    color: '#4285F4',
    plan: 'growth'
  }
];


export async function renderIntegrations() {
  const container = document.getElementById('page-container');
  const user = AuthService.getCurrentUser();
  
  // O login já retorna user.company com os dados (id, name, plan, etc)
  const company = user?.company;
  const companyId = company?.id;
  const userPlan = company?.plan || 'basic';
  
  console.log('Empresa:', company?.name, '| Plano:', userPlan, '| ID:', companyId);
  
  // Buscar integrações ativas
  let activeIds = [];
  if (companyId) {
    const { data: activeIntegrations } = await supabase
      .from('company_integrations')
      .select('*')
      .eq('company_id', companyId);
    activeIds = (activeIntegrations || []).map(i => i.integration_type);
  }
  
  container.innerHTML = `
    <div class="finance-page">
      <div class="finance-header">
        <h1 class="finance-title">
          <i data-lucide="plug"></i>
          Integrações
        </h1>
      </div>
      
      <div class="integrations-grid">
        ${INTEGRATIONS.map(integration => {
          const isActive = activeIds.includes(integration.id);
          const isAvailable = isPlanAvailable(userPlan, integration.plan);
          
          return `
            <div class="integration-card ${isActive ? 'active' : ''} ${!isAvailable ? 'locked' : ''}">
              <div class="integration-icon" style="background: ${integration.color}20; color: ${integration.color};">
                <i data-lucide="${integration.icon}"></i>
              </div>
              <div class="integration-info">
                <h3>${integration.name}</h3>
                <p>${integration.description}</p>
                ${!isAvailable ? `<span class="plan-required">${integration.plan.toUpperCase()} ou superior</span>` : ''}
              </div>
              <div class="integration-action">
                ${isActive ? `
                  <span class="status-badge paid">Conectado</span>
                  <button class="btn-secondary" onclick="Integrations.disconnect('${integration.id}')">Desconectar</button>
                ` : isAvailable ? `
                  <button class="btn-primary" onclick="Integrations.connect('${integration.id}')">
                    <i data-lucide="plug-2" style="width: 16px; height: 16px;"></i>
                    Conectar
                  </button>
                ` : `
                  <button class="btn-secondary" onclick="Integrations.upgrade()">
                    <i data-lucide="lock" style="width: 16px; height: 16px;"></i>
                    Upgrade
                  </button>
                `}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
}

function isPlanAvailable(userPlan, requiredPlan) {
  const levels = { basic: 1, growth: 2, pro: 3, enterprise: 4 };
  return levels[userPlan] >= levels[requiredPlan];
}

window.Integrations = {
  async connect(type) {
    if (type === 'whatsapp') {
      showWhatsAppModal();
    } else if (type === 'email') {
      showEmailModal();
    } else if (type === 'calendar') {
      showGoogleCalendarModal();
    } else {
      alert(`Integração ${type} em desenvolvimento!`);
    }
  },


  
  async disconnect(type) {
    if (!confirm('Deseja desconectar esta integração?')) return;
    
    const user = AuthService.getCurrentUser();
    
    if (type === 'whatsapp') {
      try {
        // Buscar instância antes de deletar
        const { data: integration } = await supabase
          .from('company_integrations')
          .select('settings')
          .eq('company_id', user.company.id)
          .eq('integration_type', 'whatsapp')
          .single();
        
        if (integration?.settings?.instance_name) {
          const { CONFIG } = await import('../lib/config.js');
          
          // Deletar instância na Evolution API
          await fetch(`${CONFIG.evolution.baseUrl}/instance/delete/${integration.settings.instance_name}`, {
            method: 'DELETE',
            headers: { 'apikey': CONFIG.evolution.apiKey }
          }).catch(err => console.log('Erro ao deletar instância:', err));
        }
      } catch (err) {
        console.log('Erro ao buscar integração:', err);
      }
    }
    
    await supabase.from('company_integrations').delete().eq('company_id', user.company.id).eq('integration_type', type);
    
    renderIntegrations();
  },

  
  upgrade() {
    if (window.FeatureGate) {
      window.FeatureGate.check('has_integrations');
    } else {
      alert('Faça upgrade do seu plano para acessar esta integração!');
    }
  }
};

async function showWhatsAppModal() {
  const user = AuthService.getCurrentUser();
  const companySlug = user?.company?.slug || 'beto';
  
  // Gerar nome da instância baseado na empresa
  const instanceName = `beto_${companySlug}_${Date.now()}`;
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'whatsapp-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 500px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">📱 Conectar WhatsApp</h2>
        <button class="modal-close-btn" onclick="document.getElementById('whatsapp-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content" style="text-align: center;">
        <div id="qr-code-area" style="min-height: 280px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
          <div class="spinner"></div>
          <p style="margin-top: 1rem; color: var(--text-secondary);">Criando instância do WhatsApp...</p>
        </div>
        <p id="qr-status" style="color: var(--text-secondary); margin-top: 1rem;">
          Aguarde enquanto geramos o QR Code...
        </p>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();
  
  try {
    // 1. Importar CONFIG
    const { CONFIG } = await import('../lib/config.js');
    
    // 2. Criar instância na Evolution API
    const createResponse = await fetch(`${CONFIG.evolution.baseUrl}/instance/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': CONFIG.evolution.apiKey
      },
      body: JSON.stringify({
        instanceName: instanceName,
        integration: 'WHATSAPP-BAILEYS',
        qrcode: true
      })
    });
    
    if (!createResponse.ok) {
      const errorData = await createResponse.json().catch(() => ({}));
      console.error('Erro ao criar instância:', errorData);
      throw new Error(errorData.message || 'Erro ao criar instância');
    }
    
    const createData = await createResponse.json();
    console.log('Instância criada:', createData);
    
    // 3. Buscar QR Code
    await getAndDisplayQRCode(CONFIG, instanceName, user);
    
  } catch (error) {
    console.error('Erro na integração WhatsApp:', error);
    const qrArea = document.getElementById('qr-code-area');
    if (qrArea) {
      qrArea.innerHTML = `
        <div style="color: #ef4444; text-align: center;">
          <i data-lucide="alert-circle" style="width: 48px; height: 48px;"></i>
          <p style="margin-top: 1rem;"><strong>Erro ao conectar</strong></p>
          <p style="font-size: 0.9rem;">${error.message}</p>
          <button class="btn btn-primary" onclick="document.getElementById('whatsapp-modal').remove(); Integrations.connect('whatsapp');" style="margin-top: 1rem;">
            Tentar novamente
          </button>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
    }
  }
}

async function getAndDisplayQRCode(CONFIG, instanceName, user) {
  const qrArea = document.getElementById('qr-code-area');
  const qrStatus = document.getElementById('qr-status');
  
  // Tentar buscar QR code algumas vezes
  let attempts = 0;
  const maxAttempts = 30; // 30 tentativas (30 segundos)
  
  const checkConnection = async () => {
    if (attempts >= maxAttempts) {
      if (qrArea) {
        qrArea.innerHTML = `
          <div style="color: #f59e0b; text-align: center;">
            <i data-lucide="clock" style="width: 48px; height: 48px;"></i>
            <p style="margin-top: 1rem;"><strong>Tempo esgotado</strong></p>
            <p style="font-size: 0.9rem;">O QR Code expirou. Tente novamente.</p>
            <button class="btn btn-primary" onclick="document.getElementById('whatsapp-modal').remove(); Integrations.connect('whatsapp');" style="margin-top: 1rem;">
              Gerar novo QR Code
            </button>
          </div>
        `;
        if (window.lucide) window.lucide.createIcons();
      }
      return;
    }
    
    attempts++;
    
    try {
      // Verificar status da conexão
      const statusResponse = await fetch(`${CONFIG.evolution.baseUrl}/instance/connectionState/${instanceName}`, {
        method: 'GET',
        headers: { 'apikey': CONFIG.evolution.apiKey }
      });
      
      const statusData = await statusResponse.json();
      console.log('Status:', statusData);
      
      if (statusData.state === 'open' || statusData.instance?.state === 'open') {
        // Conectado com sucesso!
        if (qrArea) {
          qrArea.innerHTML = `
            <div style="color: #10b981; text-align: center;">
              <i data-lucide="check-circle" style="width: 64px; height: 64px;"></i>
              <p style="margin-top: 1rem; font-size: 1.2rem;"><strong>WhatsApp Conectado!</strong></p>
            </div>
          `;
          if (window.lucide) window.lucide.createIcons();
        }
        if (qrStatus) {
          qrStatus.textContent = 'Integração realizada com sucesso!';
        }
        
        // Salvar no banco
        await saveWhatsAppIntegration(user, instanceName);
        
        // Fechar modal após 2 segundos
        setTimeout(() => {
          document.getElementById('whatsapp-modal')?.remove();
          renderIntegrations();
        }, 2000);
        
        return;
      }
      
      // Buscar QR Code
      const qrResponse = await fetch(`${CONFIG.evolution.baseUrl}/instance/connect/${instanceName}`, {
        method: 'GET',
        headers: { 'apikey': CONFIG.evolution.apiKey }
      });
      
      const qrData = await qrResponse.json();
      console.log('QR Data:', qrData);
      
      if (qrData.base64 || qrData.qrcode?.base64) {
        const qrBase64 = qrData.base64 || qrData.qrcode?.base64;
        if (qrArea) {
          qrArea.innerHTML = `
            <img src="${qrBase64}" alt="QR Code" style="width: 250px; height: 250px; border-radius: 8px;">
          `;
        }
        if (qrStatus) {
          qrStatus.innerHTML = '<strong>Escaneie o QR Code</strong> com seu WhatsApp para conectar';
        }
      } else if (qrData.code) {
        // QR code em texto - criar imagem
        if (qrArea) {
          qrArea.innerHTML = `
            <div style="background: white; padding: 1rem; border-radius: 8px;">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData.code)}" 
                   alt="QR Code" style="width: 250px; height: 250px;">
            </div>
          `;
        }
        if (qrStatus) {
          qrStatus.innerHTML = '<strong>Escaneie o QR Code</strong> com seu WhatsApp para conectar';
        }
      }
      
      // Continuar verificando
      setTimeout(checkConnection, 2000);
      
    } catch (error) {
      console.error('Erro ao verificar:', error);
      setTimeout(checkConnection, 2000);
    }
  };
  
  // Iniciar verificação após 1 segundo
  setTimeout(checkConnection, 1000);
}

async function saveWhatsAppIntegration(user, instanceName) {
  try {
    const { error } = await supabase.from('company_integrations').upsert({
      company_id: user.company.id,
      integration_type: 'whatsapp',
      settings: {
        instance_name: instanceName,
        connected_at: new Date().toISOString()
      },
      is_active: true
    }, {
      onConflict: 'company_id,integration_type'
    });
    
    if (error) {
      console.error('Erro ao salvar integração:', error);
    } else {
      console.log('Integração WhatsApp salva com sucesso!');
    }
  } catch (error) {
    console.error('Erro ao salvar:', error);
  }
}

// =====================================================
// EMAIL INTEGRATION
// =====================================================

function showEmailModal() {
  const user = AuthService.getCurrentUser();
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'email-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 550px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">📧 Conectar Email</h2>
        <button class="modal-close-btn" onclick="document.getElementById('email-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content">
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem; text-align: center;">
          Conecte seu email para enviar mensagens automáticas aos seus leads.
        </p>
        
        <!-- Google OAuth Button -->
        <button type="button" id="google-connect-btn" class="btn-google-connect">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>Continuar com Google</span>
        </button>
        
        <p style="font-size: 0.8rem; color: var(--text-muted); text-align: center; margin-top: 0.75rem;">
          Isso conectará seu Gmail e Google Calendar automaticamente
        </p>
        
        <!-- Divider -->
        <div style="display: flex; align-items: center; margin: 1.5rem 0;">
          <div style="flex: 1; height: 1px; background: rgba(139,92,246,0.2);"></div>
          <span style="padding: 0 1rem; color: var(--text-muted); font-size: 0.85rem;">ou configure manualmente</span>
          <div style="flex: 1; height: 1px; background: rgba(139,92,246,0.2);"></div>
        </div>
        
        <form id="email-config-form">
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Provedor</label>
            <select id="email-provider" style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
              <option value="gmail">Gmail</option>
              <option value="outlook">Outlook / Microsoft 365</option>
              <option value="custom">Outro (SMTP personalizado)</option>
            </select>
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Email</label>
            <input type="email" id="email-address" placeholder="seuemail@dominio.com" required
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
          </div>
          
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Senha de Aplicativo</label>
            <input type="password" id="email-password" placeholder="••••••••••••" required
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
            <small style="color: var(--text-muted); display: block; margin-top: 0.5rem;">
              Para Gmail: use uma <a href="https://support.google.com/accounts/answer/185833" target="_blank" style="color: var(--accent-primary);">senha de aplicativo</a>
            </small>
          </div>
          
          <div id="custom-smtp" style="display: none;">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Servidor SMTP</label>
              <input type="text" id="smtp-host" placeholder="smtp.seudominio.com"
                style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Porta</label>
              <input type="number" id="smtp-port" placeholder="587" value="587"
                style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
            </div>
          </div>
          
          <button type="submit" class="btn btn-secondary" style="width: 100%; margin-top: 1rem;">
            <i data-lucide="check" style="width: 16px; height: 16px;"></i>
            Salvar Configuração Manual
          </button>
        </form>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();
  
  // Google OAuth Button
  document.getElementById('google-connect-btn').addEventListener('click', () => {
    connectWithGoogle('email');
  });
  
  // Toggle custom SMTP fields
  document.getElementById('email-provider').addEventListener('change', (e) => {
    document.getElementById('custom-smtp').style.display = e.target.value === 'custom' ? 'block' : 'none';
  });
  
  // Form submit (manual)
  document.getElementById('email-config-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const provider = document.getElementById('email-provider').value;
    const email = document.getElementById('email-address').value;
    const password = document.getElementById('email-password').value;
    const smtpHost = document.getElementById('smtp-host')?.value;
    const smtpPort = document.getElementById('smtp-port')?.value;
    
    // Determinar configuração SMTP
    let smtpConfig = {};
    switch (provider) {
      case 'gmail':
        smtpConfig = { host: 'smtp.gmail.com', port: 587, secure: false };
        break;
      case 'outlook':
        smtpConfig = { host: 'smtp.office365.com', port: 587, secure: false };
        break;
      case 'custom':
        smtpConfig = { host: smtpHost, port: parseInt(smtpPort), secure: smtpPort === '465' };
        break;
    }
    
    try {
      // Salvar no banco
      const { error } = await supabase.from('company_integrations').upsert({
        company_id: user.company.id,
        integration_type: 'email',
        settings: {
          provider,
          email,
          password, // Em produção, criptografar!
          smtp: smtpConfig,
          connected_at: new Date().toISOString()
        },
        is_active: true
      }, {
        onConflict: 'company_id,integration_type'
      });
      
      if (error) throw error;
      
      alert('Email configurado com sucesso!');
      document.getElementById('email-modal').remove();
      renderIntegrations();
      
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar configuração: ' + error.message);
    }
  });
}

// =====================================================
// GOOGLE OAUTH - CONECTAR GMAIL + CALENDAR
// =====================================================

async function connectWithGoogle(source = 'email') {
  const { CONFIG } = await import('../lib/config.js');
  const user = AuthService.getCurrentUser();
  
  const { clientId, scopes } = CONFIG.google;
  
  // Usar URL atual como redirect
  const redirectUri = `${window.location.origin}/auth/google/callback`;
  
  // Armazenar info no localStorage para recuperar após o callback
  localStorage.setItem('google_oauth_state', JSON.stringify({
    company_id: user.company.id,
    source: source,
    timestamp: Date.now()
  }));
  
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scopes.join(' '))}` +
    `&access_type=offline` +
    `&prompt=consent`;
  
  // Abrir em popup
  const popup = window.open(authUrl, 'google-oauth', 'width=500,height=600,menubar=no,toolbar=no');
  
  if (!popup) {
    // Se popup bloqueado, redireciona
    window.location.href = authUrl;
    return;
  }
  
  // Fechar modal atual
  document.getElementById('email-modal')?.remove();
  document.getElementById('google-calendar-modal')?.remove();
  
  // Mostrar mensagem
  alert('Complete a autorização na janela que abriu.\n\nApós autorizar, volte aqui e a integração estará ativa!');
}



// =====================================================
// GOOGLE CALENDAR INTEGRATION
// =====================================================

async function showGoogleCalendarModal() {
  const user = AuthService.getCurrentUser();
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'google-calendar-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 450px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem;">
          <i data-lucide="calendar" style="color: #4285F4;"></i>
          Google Calendar
        </h2>
        <button class="modal-close-btn" onclick="document.getElementById('google-calendar-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content" style="text-align: center;">
        <div style="width: 80px; height: 80px; background: rgba(66, 133, 244, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem;">
          <i data-lucide="calendar" style="width: 40px; height: 40px; color: #4285F4;"></i>
        </div>
        
        <h3 style="margin-bottom: 0.5rem; color: var(--text-primary);">Sincronize seu Calendário</h3>
        <p style="margin-bottom: 2rem; color: var(--text-secondary);">
          Conecte sua conta Google para sincronizar reuniões e agendamentos automaticamente.
        </p>
        
        <!-- Google OAuth Button -->
        <button type="button" id="calendar-connect-btn" class="btn-google-connect">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>Continuar com Google</span>
        </button>
        
        <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 1rem;">
          Isso dará acesso ao seu Google Calendar para criar e visualizar eventos.
        </p>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  lucide.createIcons();
  
  // Google OAuth Button
  document.getElementById('calendar-connect-btn').addEventListener('click', () => {
    connectWithGoogle('calendar');
  });
}

