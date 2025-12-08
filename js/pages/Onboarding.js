// =====================================================
// BETO - ONBOARDING CONVERSACIONAL
// Chat para definir DNA da empresa
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    bot: '👋 Olá! Eu sou o Beto, seu assistente de vendas com IA. Vou te ajudar a configurar tudo em menos de 2 minutos!',
    next: 'company_name'
  },
  {
    id: 'company_name',
    bot: '🏢 Para começar, qual é o nome da sua empresa?',
    field: 'company_name',
    next: 'business_type'
  },
  {
    id: 'business_type',
    bot: '💼 Legal! E o que vocês vendem? (Ex: serviços de estética, consultoria, produtos físicos...)',
    field: 'business_type',
    next: 'goal'
  },
  {
    id: 'goal',
    bot: '🎯 Qual é o principal objetivo que você quer alcançar? (Ex: mais agendamentos, mais vendas, qualificar leads...)',
    field: 'main_goal',
    next: 'channels'
  },
  {
    id: 'channels',
    bot: '📱 Por quais canais você costuma entrar em contato com seus clientes? (Ex: WhatsApp, Email, Telefone...)',
    field: 'channels',
    next: 'finish'
  },
  {
    id: 'finish',
    bot: '✅ Perfeito! Agora eu já sei tudo que preciso para te ajudar. Vou configurar o sistema para você!',
    action: 'complete'
  }
];

let currentStep = 0;
let dnaData = {};

export async function renderOnboarding() {
  const container = document.getElementById('page-container') || document.getElementById('app-container');
  
  container.innerHTML = `
    <div class="onboarding-page">
      <div class="onboarding-container">
        <div class="onboarding-header">
          <div class="beto-avatar">
            <img src="assets/beto-avatar.png" alt="Beto" onerror="this.innerHTML='🤖'">
          </div>
          <div class="onboarding-title">
            <h1>Beto AI</h1>
            <span class="status-online">● Online</span>
          </div>
        </div>
        
        <div class="onboarding-chat" id="onboarding-chat">
          <!-- Mensagens aparecem aqui -->
        </div>
        
        <div class="onboarding-input-area">
          <input 
            type="text" 
            id="onboarding-input" 
            placeholder="Digite sua resposta..."
            autocomplete="off"
          >
          <button id="onboarding-send" class="btn-primary">
            <i data-lucide="send" style="width: 20px; height: 20px;"></i>
          </button>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
  
  // Setup
  setupOnboardingEvents();
  
  // Iniciar conversa
  setTimeout(() => showBotMessage(ONBOARDING_STEPS[0].bot), 500);
}

function setupOnboardingEvents() {
  const input = document.getElementById('onboarding-input');
  const send = document.getElementById('onboarding-send');
  
  send.addEventListener('click', handleUserMessage);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleUserMessage();
  });
}

function showBotMessage(text) {
  const chat = document.getElementById('onboarding-chat');
  const msg = document.createElement('div');
  msg.className = 'chat-message bot';
  msg.innerHTML = `
    <div class="message-avatar">🤖</div>
    <div class="message-content">${text}</div>
  `;
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

function showUserMessage(text) {
  const chat = document.getElementById('onboarding-chat');
  const msg = document.createElement('div');
  msg.className = 'chat-message user';
  msg.innerHTML = `
    <div class="message-content">${text}</div>
  `;
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

async function handleUserMessage() {
  const input = document.getElementById('onboarding-input');
  const text = input.value.trim();
  
  if (!text) return;
  
  // Mostrar mensagem do usuário
  showUserMessage(text);
  input.value = '';
  
  // Salvar resposta
  const step = ONBOARDING_STEPS[currentStep];
  if (step.field) {
    dnaData[step.field] = text;
  }
  
  // Avançar
  currentStep++;
  
  if (currentStep < ONBOARDING_STEPS.length) {
    const nextStep = ONBOARDING_STEPS[currentStep];
    
    setTimeout(() => {
      showBotMessage(nextStep.bot);
      
      if (nextStep.action === 'complete') {
        completeOnboarding();
      }
    }, 800);
  }
}

async function completeOnboarding() {
  const user = AuthService.getCurrentUser();
  
  try {
    // Salvar DNA da empresa
    await supabase.from('companies').update({
      dna: dnaData,
      onboarding_completed: true
    }).eq('id', user.company_id);
    
    // Atualizar localStorage
    const updatedUser = { ...user, company: { ...user.company, onboarding_completed: true } };
    localStorage.setItem('beto_user', JSON.stringify(updatedUser));
    
    // Mostrar sucesso
    setTimeout(() => {
      showBotMessage('🚀 Tudo pronto! Redirecionando você para o dashboard...');
      
      setTimeout(() => {
        window.location.hash = '#/';
        window.location.reload();
      }, 2000);
    }, 1000);
    
  } catch (error) {
    console.error('Erro ao salvar onboarding:', error);
    showBotMessage('❌ Ops, tive um probleminha. Mas não se preocupe, você pode configurar isso depois nas configurações!');
    
    setTimeout(() => {
      window.location.hash = '#/';
    }, 3000);
  }
}

export function checkNeedsOnboarding() {
  const user = JSON.parse(localStorage.getItem('beto_user') || 'null');
  // Se não tiver usuário ou empresa, não precisa de onboarding
  if (!user || !user.company) return false;
  // Se empresa já completou onboarding, não precisa
  return !user.company.onboarding_completed;
}
