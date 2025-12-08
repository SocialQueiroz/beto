// =====================================================
// USER GUIDE - ONBOARDING TOUR
// Tutorial interativo para novos usuários
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';

const GUIDE_STEPS = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao Beto CRM! 🎉',
    content: `
      <p>Olá! Sou o <strong>Beto</strong>, seu assistente de vendas pessoal.</p>
      <p>Vou te mostrar rapidinho como tirar o máximo do sistema. Dura menos de 2 minutos!</p>
      <img src="/src/assets/beto_icon.png" alt="Beto" style="width: 80px; margin: 1rem auto; display: block;">
    `,
    position: 'center'
  },
  {
    id: 'leads',
    title: '📋 Gestão de Leads',
    content: `
      <p>Aqui você gerencia todos os seus leads:</p>
      <ul>
        <li>Importe por CSV ou adicione manualmente</li>
        <li>Ordene clicando nos cabeçalhos</li>
        <li>Filtre por status, temperatura ou score</li>
        <li>Veja detalhes expandindo a linha</li>
      </ul>
    `,
    target: '.nav-link[href="#/"]',
    position: 'right'
  },
  {
    id: 'pipeline',
    title: '🎯 Pipeline Visual',
    content: `
      <p>Arraste leads entre as etapas do funil:</p>
      <ul>
        <li>Crie múltiplas pipelines personalizadas</li>
        <li>Defina suas próprias etapas</li>
        <li>Veja o valor total por etapa</li>
      </ul>
    `,
    target: '.nav-link[href="#/pipeline"]',
    position: 'right'
  },
  {
    id: 'beto-ai',
    title: '🤖 Beto AI - Seu Assistente',
    content: `
      <p>Esse é meu maior poder! Converse comigo para:</p>
      <ul>
        <li>"Manda mensagem pro lead #123"</li>
        <li>"Me lembra de ligar pro João em 3 dias"</li>
        <li>"Quais leads estão esfriando?"</li>
        <li>"Dispara pro top 15"</li>
      </ul>
      <p><strong>Eu faço tudo por você!</strong></p>
    `,
    target: '.nav-link[href="#/beto"]',
    position: 'right'
  },
  {
    id: 'campaigns',
    title: '🚀 Campanhas de Disparo',
    content: `
      <p>Automação de contatos em massa:</p>
      <ul>
        <li>Crie campanhas para grupos de leads</li>
        <li>Mensagens personalizadas com {{nome}}, {{cidade}}</li>
        <li>Controle intervalos entre disparos</li>
        <li>Acompanhe taxas de resposta</li>
      </ul>
    `,
    target: '.nav-link[href="#/campaigns"]',
    position: 'right'
  },
  {
    id: 'analytics',
    title: '📊 Analytics Inteligente',
    content: `
      <p>Métricas que importam:</p>
      <ul>
        <li>Taxa de conversão por período</li>
        <li>Distribuição por temperatura</li>
        <li>BETO Score médio</li>
        <li>Top performers</li>
      </ul>
    `,
    target: '.nav-link[href="#/analytics"]',
    position: 'right'
  },
  {
    id: 'integrations',
    title: '🔗 Integrações',
    content: `
      <p>Conecte suas ferramentas:</p>
      <ul>
        <li><strong>WhatsApp</strong> - Escaneie QR Code</li>
        <li><strong>Email</strong> - Configure SMTP</li>
        <li><strong>Google</strong> - Agenda e Contatos</li>
      </ul>
    `,
    target: '.nav-link[href="#/integrations"]',
    position: 'right'
  },
  {
    id: 'settings',
    title: '⚙️ Personalize',
    content: `
      <p>Deixe o Beto do seu jeitinho:</p>
      <ul>
        <li>Temas: Claro, Escuro, Azul</li>
        <li>Densidade da interface</li>
        <li>Notificações e alertas</li>
        <li>Templates de mensagem</li>
      </ul>
    `,
    target: '.nav-link[href="#/settings"]',
    position: 'right'
  },
  {
    id: 'finish',
    title: 'Pronto! 🎯',
    content: `
      <p>Agora você já sabe o básico!</p>
      <p><strong>Dica:</strong> Comece conversando comigo no <strong>Beto AI</strong>. Me conta sobre seu negócio e eu vou calibrar tudo pra você.</p>
      <p>Se precisar de ajuda, pode perguntar qualquer coisa pro Beto! 😉</p>
    `,
    position: 'center'
  }
];

let currentStep = 0;
let guideOverlay = null;

export function shouldShowGuide() {
  const user = AuthService.getCurrentUser();
  const hasSeenGuide = localStorage.getItem(`beto-guide-seen-${user?.id}`);
  return !hasSeenGuide;
}

export function startUserGuide() {
  currentStep = 0;
  createGuideOverlay();
  showStep(currentStep);
}

export function skipGuide() {
  const user = AuthService.getCurrentUser();
  localStorage.setItem(`beto-guide-seen-${user?.id}`, 'true');
  closeGuide();
}

function createGuideOverlay() {
  guideOverlay = document.createElement('div');
  guideOverlay.id = 'user-guide-overlay';
  guideOverlay.className = 'guide-overlay';
  guideOverlay.innerHTML = `
    <div class="guide-backdrop"></div>
    <div class="guide-modal" id="guide-modal">
      <div class="guide-header">
        <div class="guide-progress">
          <span id="guide-step-num">1</span> / ${GUIDE_STEPS.length}
        </div>
        <button class="guide-close-btn" onclick="window.skipGuide()">
          <i data-lucide="x"></i>
        </button>
      </div>
      <div class="guide-content" id="guide-content"></div>
      <div class="guide-footer">
        <button class="btn btn-secondary" id="guide-prev" onclick="window.prevGuideStep()">
          <i data-lucide="chevron-left"></i> Anterior
        </button>
        <button class="btn btn-primary" id="guide-next" onclick="window.nextGuideStep()">
          Próximo <i data-lucide="chevron-right"></i>
        </button>
      </div>
    </div>
    <div class="guide-highlight" id="guide-highlight"></div>
  `;
  
  document.body.appendChild(guideOverlay);
  lucide.createIcons();
  
  // Expor funções globalmente
  window.skipGuide = skipGuide;
  window.nextGuideStep = nextStep;
  window.prevGuideStep = prevStep;
}

function showStep(stepIndex) {
  const step = GUIDE_STEPS[stepIndex];
  if (!step) return;
  
  const modal = document.getElementById('guide-modal');
  const content = document.getElementById('guide-content');
  const highlight = document.getElementById('guide-highlight');
  const stepNum = document.getElementById('guide-step-num');
  const prevBtn = document.getElementById('guide-prev');
  const nextBtn = document.getElementById('guide-next');
  
  // Atualizar conteúdo
  content.innerHTML = `
    <h2>${step.title}</h2>
    ${step.content}
  `;
  
  stepNum.textContent = stepIndex + 1;
  
  // Mostrar/ocultar botões
  prevBtn.style.display = stepIndex === 0 ? 'none' : 'flex';
  
  if (stepIndex === GUIDE_STEPS.length - 1) {
    nextBtn.innerHTML = '<i data-lucide="check"></i> Começar!';
    nextBtn.onclick = skipGuide;
  } else {
    nextBtn.innerHTML = 'Próximo <i data-lucide="chevron-right"></i>';
    nextBtn.onclick = nextStep;
  }
  
  // Posicionar modal
  if (step.position === 'center') {
    modal.style.top = '50%';
    modal.style.left = '50%';
    modal.style.transform = 'translate(-50%, -50%)';
    highlight.style.display = 'none';
  } else if (step.target) {
    const target = document.querySelector(step.target);
    if (target) {
      const rect = target.getBoundingClientRect();
      
      // Destacar elemento
      highlight.style.display = 'block';
      highlight.style.top = `${rect.top - 5}px`;
      highlight.style.left = `${rect.left - 5}px`;
      highlight.style.width = `${rect.width + 10}px`;
      highlight.style.height = `${rect.height + 10}px`;
      
      // Posicionar modal ao lado
      modal.style.top = `${rect.top}px`;
      modal.style.left = `${rect.right + 20}px`;
      modal.style.transform = 'none';
    }
  }
  
  lucide.createIcons();
}

function nextStep() {
  if (currentStep < GUIDE_STEPS.length - 1) {
    currentStep++;
    showStep(currentStep);
  }
}

function prevStep() {
  if (currentStep > 0) {
    currentStep--;
    showStep(currentStep);
  }
}

function closeGuide() {
  if (guideOverlay) {
    guideOverlay.remove();
    guideOverlay = null;
  }
}
