// =====================================================
// ENTREVISTA DO GOL - Define o Score Match Profile
// Chat conversacional com o Beto para calibrar o score
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from '../services/AuthService.js';
import { AIService } from '../services/AIService.js';

// Perguntas da entrevista
const INTERVIEW_QUESTIONS = [
  {
    id: 'welcome',
    type: 'message',
    text: `Olá! 👋 Sou o Beto, sua IA de vendas.

Para eu entender como posso te ajudar melhor, preciso conhecer seu negócio e seus objetivos.

Vamos fazer uma entrevista rápida de ~5 minutos?`,
    options: ['Vamos lá! 🚀', 'Agora não']
  },
  {
    id: 'company_name',
    type: 'input',
    text: 'Primeiro, qual é o **nome da sua empresa**?',
    placeholder: 'Ex: Studio Beauty, Escritório Contábil Silva...',
    field: 'company_name'
  },
  {
    id: 'product_service',
    type: 'input',
    text: 'O que vocês **vendem** ou **oferecem**? Descreva seu produto/serviço principal.',
    placeholder: 'Ex: Tratamentos estéticos faciais, Consultoria contábil...',
    field: 'product_service'
  },
  {
    id: 'target_audience',
    type: 'input',
    text: 'Quem é seu **cliente ideal**? Descreva o perfil.',
    placeholder: 'Ex: Mulheres 30-50 anos, classe A/B, região de SP...',
    field: 'target_audience'
  },
  {
    id: 'main_goal',
    type: 'choice',
    text: `Qual é seu **objetivo principal** ao contatar um lead?`,
    options: [
      { label: '📅 Agendar reunião/visita', value: 'meeting' },
      { label: '📋 Enviar proposta/portfólio', value: 'proposal' },
      { label: '💬 Iniciar conversa/relacionamento', value: 'conversation' },
      { label: '🛒 Venda direta', value: 'direct_sale' }
    ],
    field: 'main_goal'
  },
  {
    id: 'preferred_channel',
    type: 'choice',
    text: 'Qual **canal de contato** você mais usa?',
    options: [
      { label: '📱 WhatsApp', value: 'whatsapp' },
      { label: '📧 Email', value: 'email' },
      { label: '📞 Telefone', value: 'phone' },
      { label: '🔀 Todos igualmente', value: 'all' }
    ],
    field: 'preferred_channel'
  },
  {
    id: 'ticket_range',
    type: 'choice',
    text: 'Qual faixa de **ticket médio** do seu serviço/produto?',
    options: [
      { label: '💵 Até R$ 500', value: 'low' },
      { label: '💰 R$ 500 - R$ 2.000', value: 'medium' },
      { label: '💎 R$ 2.000 - R$ 10.000', value: 'high' },
      { label: '👑 Acima de R$ 10.000', value: 'premium' }
    ],
    field: 'ticket_range'
  },
  {
    id: 'contract_type',
    type: 'choice',
    text: 'Seu modelo de negócio é mais...',
    options: [
      { label: '🔄 Recorrente (mensalidade, assinatura)', value: 'recurring' },
      { label: '📌 Pontual (projetos, serviços únicos)', value: 'one_time' },
      { label: '🎯 Misto', value: 'mixed' }
    ],
    field: 'contract_type'
  },
  {
    id: 'region_focus',
    type: 'choice',
    text: 'Você atende clientes de qual região?',
    options: [
      { label: '📍 Apenas local (minha cidade)', value: 'local' },
      { label: '🗺️ Regional (meu estado)', value: 'regional' },
      { label: '🇧🇷 Nacional', value: 'national' },
      { label: '🌎 Internacional', value: 'international' }
    ],
    field: 'region_focus'
  },
  {
    id: 'preferred_niches',
    type: 'input',
    text: 'Quais **nichos** você prefere atender? (separe por vírgula)',
    placeholder: 'Ex: salões de beleza, clínicas, academias...',
    field: 'preferred_niches'
  },
  {
    id: 'deal_breakers',
    type: 'input',
    text: 'Existe algum tipo de lead que você **NÃO quer** atender? (opcional)',
    placeholder: 'Ex: empresas com menos de 1 ano, cidades distantes...',
    field: 'deal_breakers',
    optional: true
  },
  {
    id: 'communication_tone',
    type: 'choice',
    text: 'Como você prefere se comunicar com leads?',
    options: [
      { label: '👔 Formal e profissional', value: 'formal' },
      { label: '😊 Amigável e descontraído', value: 'friendly' },
      { label: '🎯 Direto e objetivo', value: 'direct' },
      { label: '💡 Consultivo e educativo', value: 'consultive' }
    ],
    field: 'communication_tone'
  },
  {
    id: 'followup_frequency',
    type: 'choice',
    text: 'Com que frequência você costuma fazer **follow-up**?',
    options: [
      { label: '⚡ Todo dia', value: 'daily' },
      { label: '📆 A cada 2-3 dias', value: 'frequent' },
      { label: '📅 Semanalmente', value: 'weekly' },
      { label: '🐢 Quando lembro', value: 'rare' }
    ],
    field: 'followup_frequency'
  },
  {
    id: 'team_size',
    type: 'choice',
    text: 'Quantas pessoas fazem **vendas/comercial** na sua empresa?',
    options: [
      { label: '👤 Só eu', value: 'solo' },
      { label: '👥 2-5 pessoas', value: 'small' },
      { label: '👨‍👩‍👧‍👦 6-15 pessoas', value: 'medium' },
      { label: '🏢 Mais de 15', value: 'large' }
    ],
    field: 'team_size'
  },
  {
    id: 'priority_criteria',
    type: 'multi_choice',
    text: 'Quais critérios são **mais importantes** para você em um lead? (escolha até 3)',
    options: [
      { label: '💰 Capacidade financeira', value: 'budget' },
      { label: '📍 Localização próxima', value: 'location' },
      { label: '🏢 Tamanho da empresa', value: 'company_size' },
      { label: '📱 Presença digital forte', value: 'digital_presence' },
      { label: '⚡ Urgência/necessidade imediata', value: 'urgency' },
      { label: '🎯 Nicho específico', value: 'niche' }
    ],
    field: 'priority_criteria',
    maxSelect: 3
  }
];

let currentQuestionIndex = 0;
let answers = {};
let selectedMulti = [];

export async function renderGoalInterview() {
  const container = document.getElementById('page-container') || document.getElementById('app-container');
  
  container.innerHTML = `
    <div class="goal-interview-page">
      <div class="interview-container">
        <div class="interview-header">
          <div class="beto-avatar-lg">
            <img src="assets/beto-avatar.png" alt="Beto" onerror="this.outerHTML='<div class=\\'beto-icon\\'>🤖</div>'">
          </div>
          <div class="interview-title">
            <h1>Entrevista do Gol</h1>
            <p>Calibrando seu BETO Score</p>
          </div>
          <div class="interview-progress">
            <span id="progress-text">1/${INTERVIEW_QUESTIONS.length}</span>
            <div class="progress-bar-mini">
              <div class="progress-fill" id="progress-fill"></div>
            </div>
          </div>
        </div>

        <div class="chat-container" id="chat-container">
          <div class="chat-messages" id="chat-messages"></div>
        </div>

        <div class="chat-input-area" id="input-area">
          <!-- Renderizado dinamicamente -->
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  
  // Reset state
  currentQuestionIndex = 0;
  answers = {};
  selectedMulti = [];
  
  // Iniciar entrevista
  await showQuestion(0);
}

async function showQuestion(index) {
  if (index >= INTERVIEW_QUESTIONS.length) {
    await finishInterview();
    return;
  }

  const question = INTERVIEW_QUESTIONS[index];
  currentQuestionIndex = index;
  
  // Atualizar progresso
  updateProgress(index + 1, INTERVIEW_QUESTIONS.length);
  
  // Adicionar mensagem do Beto
  addBetoMessage(question.text);
  
  // Renderizar área de input baseado no tipo
  renderInputArea(question);
}

function updateProgress(current, total) {
  document.getElementById('progress-text').textContent = `${current}/${total}`;
  const percent = (current / total) * 100;
  document.getElementById('progress-fill').style.width = `${percent}%`;
}

function addBetoMessage(text) {
  const messagesContainer = document.getElementById('chat-messages');
  
  const messageEl = document.createElement('div');
  messageEl.className = 'chat-message beto-message animate-slide-in';
  messageEl.innerHTML = `
    <div class="message-avatar">🤖</div>
    <div class="message-content">
      <div class="message-bubble">${formatMessage(text)}</div>
    </div>
  `;
  
  messagesContainer.appendChild(messageEl);
  scrollToBottom();
}

function addUserMessage(text) {
  const messagesContainer = document.getElementById('chat-messages');
  
  const messageEl = document.createElement('div');
  messageEl.className = 'chat-message user-message animate-slide-in';
  messageEl.innerHTML = `
    <div class="message-content">
      <div class="message-bubble">${text}</div>
    </div>
  `;
  
  messagesContainer.appendChild(messageEl);
  scrollToBottom();
}

function formatMessage(text) {
  // Converter markdown básico
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function scrollToBottom() {
  const container = document.getElementById('chat-container');
  setTimeout(() => {
    container.scrollTop = container.scrollHeight;
  }, 100);
}

function renderInputArea(question) {
  const inputArea = document.getElementById('input-area');
  
  switch (question.type) {
    case 'message':
      inputArea.innerHTML = `
        <div class="quick-options">
          ${question.options.map(opt => `
            <button class="quick-option-btn" data-value="${opt}">${opt}</button>
          `).join('')}
        </div>
      `;
      
      inputArea.querySelectorAll('.quick-option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const value = btn.dataset.value;
          if (value === 'Agora não') {
            window.location.hash = '#/dashboard';
            return;
          }
          addUserMessage(value);
          setTimeout(() => showQuestion(currentQuestionIndex + 1), 500);
        });
      });
      break;
      
    case 'input':
      inputArea.innerHTML = `
        <div class="text-input-container">
          <input 
            type="text" 
            id="user-input" 
            placeholder="${question.placeholder || 'Digite sua resposta...'}"
            class="chat-text-input"
          >
          <button class="send-btn" id="send-btn">
            <i data-lucide="send"></i>
          </button>
        </div>
        ${question.optional ? '<button class="skip-btn" id="skip-btn">Pular</button>' : ''}
      `;
      
      lucide.createIcons();
      
      const input = document.getElementById('user-input');
      const sendBtn = document.getElementById('send-btn');
      
      const submit = () => {
        const value = input.value.trim();
        if (!value && !question.optional) return;
        
        answers[question.field] = value;
        addUserMessage(value || '(pulado)');
        setTimeout(() => showQuestion(currentQuestionIndex + 1), 500);
      };
      
      sendBtn.addEventListener('click', submit);
      input.addEventListener('keypress', e => {
        if (e.key === 'Enter') submit();
      });
      
      document.getElementById('skip-btn')?.addEventListener('click', () => {
        addUserMessage('(pulado)');
        setTimeout(() => showQuestion(currentQuestionIndex + 1), 500);
      });
      
      input.focus();
      break;
      
    case 'choice':
      inputArea.innerHTML = `
        <div class="choice-options">
          ${question.options.map(opt => `
            <button class="choice-btn" data-value="${opt.value}">
              ${opt.label}
            </button>
          `).join('')}
        </div>
      `;
      
      inputArea.querySelectorAll('.choice-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const value = btn.dataset.value;
          const label = btn.textContent.trim();
          answers[question.field] = value;
          addUserMessage(label);
          setTimeout(() => showQuestion(currentQuestionIndex + 1), 500);
        });
      });
      break;
      
    case 'multi_choice':
      selectedMulti = [];
      inputArea.innerHTML = `
        <div class="choice-options multi">
          ${question.options.map(opt => `
            <button class="choice-btn multi-btn" data-value="${opt.value}" data-label="${opt.label}">
              ${opt.label}
            </button>
          `).join('')}
        </div>
        <button class="confirm-multi-btn" id="confirm-multi" disabled>
          Confirmar seleção (0/${question.maxSelect})
        </button>
      `;
      
      const confirmBtn = document.getElementById('confirm-multi');
      
      inputArea.querySelectorAll('.multi-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const value = btn.dataset.value;
          const label = btn.dataset.label;
          
          if (selectedMulti.find(s => s.value === value)) {
            selectedMulti = selectedMulti.filter(s => s.value !== value);
            btn.classList.remove('selected');
          } else if (selectedMulti.length < question.maxSelect) {
            selectedMulti.push({ value, label });
            btn.classList.add('selected');
          }
          
          confirmBtn.disabled = selectedMulti.length === 0;
          confirmBtn.textContent = `Confirmar seleção (${selectedMulti.length}/${question.maxSelect})`;
        });
      });
      
      confirmBtn.addEventListener('click', () => {
        if (selectedMulti.length === 0) return;
        answers[question.field] = selectedMulti.map(s => s.value);
        addUserMessage(selectedMulti.map(s => s.label).join(', '));
        setTimeout(() => showQuestion(currentQuestionIndex + 1), 500);
      });
      break;
  }
}

async function finishInterview() {
  const inputArea = document.getElementById('input-area');
  inputArea.innerHTML = '';
  
  // Mensagem de processamento
  addBetoMessage(`Perfeito! 🎉 

Agora vou processar suas respostas e criar seu **Score Match Profile** personalizado.

Aguarde um momento...`);
  
  // Mostrar loading
  inputArea.innerHTML = `
    <div class="processing-indicator">
      <div class="spinner-lg"></div>
      <p>Gerando seu perfil de score...</p>
    </div>
  `;
  
  try {
    // Processar respostas com IA
    const dna = await processAnswersWithAI(answers);
    
    // Salvar no banco
    await saveDNA(dna);
    
    // Mostrar resultado
    showResult(dna);
    
  } catch (error) {
    console.error('Erro ao processar entrevista:', error);
    addBetoMessage('Ops! Ocorreu um erro ao processar. Mas não se preocupe, suas respostas foram salvas e você pode tentar novamente.');
    inputArea.innerHTML = `
      <button class="choice-btn" onclick="window.location.reload()">Tentar novamente</button>
    `;
  }
}

async function processAnswersWithAI(answers) {
  // Gerar pesos baseados nas respostas
  const weights = {
    // Peso base dos pilares
    weight_niche_match: 200,
    weight_company_size: 200,
    weight_digital_maturity: 200,
    weight_pain_signals: 200,
    weight_growth_signals: 200,
  };
  
  // Ajustar pesos baseado em prioridades selecionadas
  if (answers.priority_criteria) {
    for (const criteria of answers.priority_criteria) {
      switch (criteria) {
        case 'budget':
          weights.weight_pain_signals += 50;
          break;
        case 'location':
          weights.region_weight = 100;
          break;
        case 'company_size':
          weights.weight_company_size += 50;
          break;
        case 'digital_presence':
          weights.weight_digital_maturity += 50;
          break;
        case 'urgency':
          weights.weight_pain_signals += 30;
          break;
        case 'niche':
          weights.weight_niche_match += 50;
          break;
      }
    }
  }
  
  // Ajustar por ticket
  const ticketWeights = {
    low: { min_ticket: 0, max_ticket: 500 },
    medium: { min_ticket: 500, max_ticket: 2000 },
    high: { min_ticket: 2000, max_ticket: 10000 },
    premium: { min_ticket: 10000, max_ticket: 999999 }
  };
  
  // Ajustar por canal preferido
  const channelPriority = {
    whatsapp: { priority_whatsapp: 200, priority_email: 50, priority_phone: 100 },
    email: { priority_whatsapp: 100, priority_email: 200, priority_phone: 50 },
    phone: { priority_whatsapp: 100, priority_email: 50, priority_phone: 200 },
    all: { priority_whatsapp: 150, priority_email: 150, priority_phone: 150 }
  };
  
  // Ajustar por objetivo
  const goalPriority = {
    meeting: { priority_meeting: 250 },
    proposal: { priority_proposal: 250 },
    conversation: { priority_conversation: 250 },
    direct_sale: { priority_sale: 250 }
  };
  
  // Processar nichos preferidos
  const preferredNiches = answers.preferred_niches 
    ? answers.preferred_niches.split(',').map(n => n.trim().toLowerCase())
    : [];
  
  // Montar DNA completo
  const dna = {
    // Dados da empresa
    company_name: answers.company_name,
    product_service: answers.product_service,
    target_audience: answers.target_audience,
    
    // Objetivos
    main_goal: answers.main_goal,
    preferred_channel: answers.preferred_channel,
    
    // Configurações de negócio
    ticket_range: answers.ticket_range,
    ...ticketWeights[answers.ticket_range],
    contract_type: answers.contract_type,
    region_focus: answers.region_focus,
    
    // Preferências
    preferred_niches: preferredNiches,
    deal_breakers: answers.deal_breakers,
    communication_tone: answers.communication_tone,
    followup_frequency: answers.followup_frequency,
    team_size: answers.team_size,
    
    // Critérios prioritários
    priority_criteria: answers.priority_criteria,
    
    // Pesos calculados
    ...weights,
    ...channelPriority[answers.preferred_channel],
    ...goalPriority[answers.main_goal],
    
    // Metadados
    interview_completed_at: new Date().toISOString(),
    version: '1.0',
    learned_weights: {}
  };
  
  return dna;
}

async function saveDNA(dna) {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) {
    throw new Error('Empresa não encontrada');
  }
  
  const { error } = await supabase
    .from('companies')
    .update({ 
      dna: dna,
      onboarding_completed: true
    })
    .eq('id', companyId);
  
  if (error) throw error;
  
  // Atualizar localStorage
  const updatedUser = { ...user };
  updatedUser.company.dna = dna;
  updatedUser.company.onboarding_completed = true;
  localStorage.setItem('beto_user', JSON.stringify(updatedUser));
}

function showResult(dna) {
  const inputArea = document.getElementById('input-area');
  
  addBetoMessage(`Pronto! Seu **Score Match Profile** foi criado! 🎯

Agora o BETO Score vai analisar leads especificamente para seu negócio:

✅ **Objetivo:** ${getGoalLabel(dna.main_goal)}
✅ **Canal:** ${getChannelLabel(dna.preferred_channel)}
✅ **Ticket:** ${getTicketLabel(dna.ticket_range)}
✅ **Região:** ${getRegionLabel(dna.region_focus)}
${dna.preferred_niches?.length ? `✅ **Nichos:** ${dna.preferred_niches.join(', ')}` : ''}

Quanto mais leads você converter, mais preciso o BETO Score fica!`);
  
  inputArea.innerHTML = `
    <div class="result-actions">
      <button class="btn btn-primary" onclick="window.location.hash='#/leads'">
        <i data-lucide="users"></i>
        Ver Meus Leads
      </button>
      <button class="btn btn-secondary" onclick="window.location.hash='#/dashboard'">
        <i data-lucide="layout-dashboard"></i>
        Ir para Dashboard
      </button>
    </div>
  `;
  
  lucide.createIcons();
}

// Helpers para labels
function getGoalLabel(value) {
  const labels = {
    meeting: 'Agendar reunião/visita',
    proposal: 'Enviar proposta',
    conversation: 'Iniciar relacionamento',
    direct_sale: 'Venda direta'
  };
  return labels[value] || value;
}

function getChannelLabel(value) {
  const labels = {
    whatsapp: 'WhatsApp',
    email: 'Email',
    phone: 'Telefone',
    all: 'Todos'
  };
  return labels[value] || value;
}

function getTicketLabel(value) {
  const labels = {
    low: 'Até R$ 500',
    medium: 'R$ 500 - R$ 2.000',
    high: 'R$ 2.000 - R$ 10.000',
    premium: 'Acima de R$ 10.000'
  };
  return labels[value] || value;
}

function getRegionLabel(value) {
  const labels = {
    local: 'Local',
    regional: 'Regional',
    national: 'Nacional',
    international: 'Internacional'
  };
  return labels[value] || value;
}

// Verificar se empresa precisa fazer entrevista
export function needsGoalInterview() {
  const user = AuthService.getCurrentUser();
  const dna = user?.company?.dna;
  
  // Se não tem DNA ou não completou entrevista
  return !dna || !dna.interview_completed_at;
}

// Expor globalmente
window.GoalInterview = { render: renderGoalInterview, needsInterview: needsGoalInterview };
