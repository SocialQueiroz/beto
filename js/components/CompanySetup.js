// =====================================================
// COMPANY SETUP - MULTI-TENANT INITIALIZATION
// Configura banco de dados e estrutura para nova empresa
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

let setupOverlay = null;
let currentProgress = 0;

const SETUP_STEPS = [
  { id: 'pipeline', label: 'Criando pipeline padrão...', weight: 20 },
  { id: 'settings', label: 'Configurando preferências...', weight: 15 },
  { id: 'team', label: 'Preparando estrutura de equipe...', weight: 15 },
  { id: 'integrations', label: 'Preparando integrações...', weight: 15 },
  { id: 'leads', label: 'Configurando sistema de leads...', weight: 20 },
  { id: 'beto', label: 'Ativando o Beto AI...', weight: 15 }
];

// Verifica se a empresa precisa de setup inicial
export async function checkNeedsCompanySetup() {
  const user = AuthService.getCurrentUser();
  if (!user?.company?.id) return false;
  
  try {
    // Verificar se empresa já foi configurada
    const { data, error } = await supabase
      .from('companies')
      .select('setup_completed, settings')
      .eq('id', user.company.id)
      .limit(1);
    
    if (error) {
      console.log('Erro ao verificar setup da empresa:', error.message);
      return false;
    }
    
    const company = data?.[0];
    return company && !company.setup_completed;
  } catch (err) {
    console.log('Erro em checkNeedsCompanySetup:', err);
    return false;
  }
}



// Verifica primeiro login (precisa trocar senha)
export async function checkFirstLogin() {
  const user = AuthService.getCurrentUser();
  if (!user) return false;
  
  try {
    // Verificar se é o primeiro login
    const { data, error } = await supabase
      .from('profiles')
      .select('first_login, password_changed')
      .eq('id', user.id)
      .limit(1);
    
    // Se a tabela não existir ou der erro, retornar false
    if (error) {
      console.log('Tabela profiles não existe ou erro:', error.message);
      return false;
    }
    
    const profile = data?.[0];
    return profile?.first_login && !profile?.password_changed;
  } catch (err) {
    console.log('Erro ao verificar primeiro login:', err);
    return false;
  }
}



// Mostra modal de troca de senha
export function showPasswordChangeModal(callback) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'password-change-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 400px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">🔐 Bem-vindo!</h2>
      </div>
      <div class="modal-content">
        <p style="margin-bottom: 1.5rem; color: var(--text-secondary);">
          Este é seu primeiro acesso. Por segurança, crie uma nova senha.
        </p>
        <form id="password-form">
          <div class="form-group" style="margin-bottom: 1rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Nova Senha</label>
            <input type="password" id="new-password" required minlength="6" placeholder="Mínimo 6 caracteres"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
          </div>
          <div class="form-group" style="margin-bottom: 1.5rem;">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Confirmar Senha</label>
            <input type="password" id="confirm-password" required minlength="6" placeholder="Digite novamente"
              style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid rgba(139,92,246,0.3); background: var(--bg-secondary); color: var(--text-primary);">
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            Continuar
          </button>
        </form>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  document.getElementById('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const newPass = document.getElementById('new-password').value;
    const confirmPass = document.getElementById('confirm-password').value;
    
    if (newPass !== confirmPass) {
      alert('As senhas não conferem!');
      return;
    }
    
    try {
      // Atualizar senha no Supabase Auth
      const { error } = await supabase.auth.updateUser({ password: newPass });
      if (error) throw error;
      
      // Marcar como password_changed
      const user = AuthService.getCurrentUser();
      await supabase.from('profiles').update({
        password_changed: true,
        first_login: false
      }).eq('id', user.id);
      
      modal.remove();
      if (callback) callback();
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      alert('Erro ao alterar senha: ' + error.message);
    }
  });
}

// Inicia o setup da empresa
export async function startCompanySetup() {
  createSetupOverlay();
  
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  try {
    for (let i = 0; i < SETUP_STEPS.length; i++) {
      const step = SETUP_STEPS[i];
      updateProgress(step.label, currentProgress);
      
      await executeSetupStep(step.id, companyId);
      
      currentProgress += step.weight;
      await new Promise(r => setTimeout(r, 500)); // Pequeno delay visual
    }
    
    // Marcar como concluído
    await supabase.from('companies').update({
      setup_completed: true,
      setup_completed_at: new Date().toISOString()
    }).eq('id', companyId);
    
    updateProgress('Tudo pronto! 🎉', 100);
    
    await new Promise(r => setTimeout(r, 1500));
    closeSetupOverlay();
    
    return true;
  } catch (error) {
    console.error('Erro no setup:', error);
    updateProgress('Erro no setup. Recarregue a página.', currentProgress);
    return false;
  }
}

async function executeSetupStep(stepId, companyId) {
  switch (stepId) {
    case 'pipeline':
      // Criar pipeline padrão
      const { data: existingPipeline } = await supabase
        .from('pipelines')
        .select('id')
        .eq('company_id', companyId)
        .limit(1);
      
      if (!existingPipeline || existingPipeline.length === 0) {
        await supabase.from('pipelines').insert({
          company_id: companyId,
          nome: 'Pipeline Principal',
          etapas: ['Lead', 'Contato Inicial', 'Qualificado', 'Proposta', 'Negociação', 'Fechado'],
          color: '#8b5cf6'
        });
      }
      break;
      
    case 'settings':
      // Configurações padrão da empresa
      await supabase.from('companies').update({
        settings: {
          beto_tone: 'friendly',
          notify_hot_leads: true,
          notify_follow_up: true,
          alert_cold_leads: true,
          alert_hot_opportunity: true
        }
      }).eq('id', companyId);
      break;
      
    case 'team':
      // Estrutura de equipe já existe (profiles)
      // Apenas garantir que o owner está marcado
      const user = AuthService.getCurrentUser();
      await supabase.from('profiles').update({
        is_company_admin: true
      }).eq('id', user?.id);
      break;
      
    case 'integrations':
      // Criar registros de integração vazios
      const integrationTypes = ['whatsapp', 'email', 'calendar'];
      for (const type of integrationTypes) {
        const { data: existing } = await supabase
          .from('company_integrations')
          .select('id')
          .eq('company_id', companyId)
          .eq('integration_type', type)
          .limit(1);
        
        if (!existing || existing.length === 0) {
          await supabase.from('company_integrations').insert({
            company_id: companyId,
            integration_type: type,
            is_active: false,
            settings: {}
          });
        }
      }
      break;
      
    case 'leads':
      // Estrutura de leads já existe (leads_pipeline)
      // Apenas garantir RLS está configurado
      break;
      
    case 'beto':
      // Beto AI - inicializar contexto
      await supabase.from('companies').update({
        dna: {
          initialized: true,
          created_at: new Date().toISOString()
        }
      }).eq('id', companyId);
      break;
  }
}

function createSetupOverlay() {
  setupOverlay = document.createElement('div');
  setupOverlay.id = 'company-setup-overlay';
  setupOverlay.className = 'setup-overlay';
  setupOverlay.innerHTML = `
    <div class="setup-container">
      <div class="setup-logo">
        <img src="/src/assets/beto_icon.png" alt="Beto" class="setup-logo-img">
      </div>
      <h1 class="setup-title">Preparando seu ambiente</h1>
      <p class="setup-subtitle" id="setup-status">Iniciando...</p>
      <div class="setup-progress-container">
        <div class="setup-progress-bar" id="setup-progress-bar" style="width: 0%"></div>
      </div>
      <p class="setup-hint">Isso levará apenas alguns segundos...</p>
    </div>
  `;
  
  document.body.appendChild(setupOverlay);
}

function updateProgress(message, percent) {
  const progressBar = document.getElementById('setup-progress-bar');
  const statusText = document.getElementById('setup-status');
  
  if (progressBar) progressBar.style.width = `${percent}%`;
  if (statusText) statusText.textContent = message;
}

function closeSetupOverlay() {
  if (setupOverlay) {
    setupOverlay.remove();
    setupOverlay = null;
  }
}
