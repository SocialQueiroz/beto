import { supabase } from '../lib/supabase.js';

let conversationHistory = [];
let allLeads = [];
let allMeetings = [];

export async function renderBeto() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="beto-page">
      <!-- Header -->
      <div class="beto-header">
        <div class="beto-header-content">
          <img src="/src/assets/icone_beto.png" alt="Beto AI" class="beto-avatar-large">
          <div>
            <h2 class="beto-title">Beto AI Assistant</h2>
            <p class="beto-subtitle">Seu assistente inteligente de CRM</p>
          </div>
        </div>
        <button class="btn btn-secondary" id="clear-chat">
          <i data-lucide="trash-2"></i>
          Limpar Conversa
        </button>
      </div>

      <!-- Chat Container -->
      <div class="beto-chat-container glass-card">
        <div class="beto-messages" id="beto-messages">
          <div class="beto-message beto-message-assistant">
            <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar">
            <div class="message-content">
              <p>Olá! 👋 Sou o Beto, seu assistente inteligente de CRM!</p>
              <p>Posso te ajudar com:</p>
              <ul>
                <li>📊 Informações sobre seus leads</li>
                <li>📅 Consultar reuniões agendadas</li>
                <li>🔥 Análise de temperatura e conversão</li>
                <li>📈 Estatísticas e métricas</li>
                <li>🔍 Buscar leads específicos</li>
              </ul>
              <p><strong>Experimente perguntar:</strong></p>
              <ul>
                <li>"Quantos leads quentes eu tenho?"</li>
                <li>"Quais reuniões tenho hoje?"</li>
                <li>"Me mostre os leads da cidade de Cotia"</li>
                <li>"Qual a taxa de conversão atual?"</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Input Area -->
        <div class="beto-input-area">
          <div class="beto-suggestions" id="beto-suggestions">
            <button class="suggestion-chip" data-question="Quantos leads eu tenho?">
              Quantos leads eu tenho?
            </button>
            <button class="suggestion-chip" data-question="Quais são os leads quentes?">
              Leads quentes
            </button>
            <button class="suggestion-chip" data-question="Tenho reuniões hoje?">
              Reuniões hoje
            </button>
            <button class="suggestion-chip" data-question="Qual a taxa de conversão?">
              Taxa de conversão
            </button>
          </div>
          
          <form class="beto-input-form" id="beto-form">
            <input 
              type="text" 
              id="beto-input" 
              placeholder="Pergunte algo ao Beto..."
              autocomplete="off"
              required
            >
            <button type="submit" class="beto-send-btn" id="send-btn">
              <i data-lucide="send"></i>
            </button>
          </form>
        </div>
      </div>
    </div>
  `;

  await loadData();
  initEventListeners();
  lucide.createIcons();
}

async function loadData() {
  try {
    // Load all leads
    const { data: leadsData, error: leadsError } = await supabase
      .from('leads_pipeline')
      .select('*');
    
    if (leadsError) throw leadsError;
    allLeads = leadsData || [];

    // Load meetings
    const { data: meetingsData, error: meetingsError } = await supabase
      .from('leads_pipeline')
      .select('id, title, data_proximo_contato')
      .not('data_proximo_contato', 'is', null);
    
    if (meetingsError) throw meetingsError;
    allMeetings = (meetingsData || []).map(m => ({
      ...m,
      date: new Date(m.data_proximo_contato)
    }));
  } catch (error) {
    console.error('Error loading data:', error);
  }
}

function initEventListeners() {
  // Clear chat
  document.getElementById('clear-chat')?.addEventListener('click', () => {
    conversationHistory = [];
    const messagesContainer = document.getElementById('beto-messages');
    messagesContainer.innerHTML = `
      <div class="beto-message beto-message-assistant">
        <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar">
        <div class="message-content">
          <p>Conversa limpa! Como posso te ajudar?</p>
        </div>
      </div>
    `;
    lucide.createIcons();
  });

  // Form submission
  document.getElementById('beto-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('beto-input');
    const question = input.value.trim();
    
    if (!question) return;
    
    input.value = '';
    await processQuestion(question);
  });

  // Suggestion chips
  document.querySelectorAll('.suggestion-chip').forEach(chip => {
    chip.addEventListener('click', async () => {
      const question = chip.dataset.question;
      await processQuestion(question);
    });
  });
}

async function processQuestion(question) {
  // Add user message
  addMessage(question, 'user');
  
  // Show typing indicator
  showTypingIndicator();
  
  // Process with AI
  setTimeout(async () => {
    const answer = await generateAnswer(question);
    hideTypingIndicator();
    addMessage(answer, 'assistant');
  }, 800);
}

function addMessage(content, role) {
  const messagesContainer = document.getElementById('beto-messages');
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `beto-message beto-message-${role}`;
  
  if (role === 'assistant') {
    messageDiv.innerHTML = `
      <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar">
      <div class="message-content">${content}</div>
    `;
  } else {
    messageDiv.innerHTML = `
      <div class="message-content">${content}</div>
    `;
  }
  
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
  
  lucide.createIcons();
}

function showTypingIndicator() {
  const messagesContainer = document.getElementById('beto-messages');
  const typing = document.createElement('div');
  typing.id = 'typing-indicator';
  typing.className = 'beto-message beto-message-assistant';
  typing.innerHTML = `
    <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar">
    <div class="message-content typing-indicator">
      <span></span><span></span><span></span>
    </div>
  `;
  messagesContainer.appendChild(typing);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.remove();
}

async function generateAnswer(question) {
  const q = question.toLowerCase();
  
  // Build context for Grok
  const total = allLeads.length;
  const hotLeads = allLeads.filter(l => l.temperatura_lead === 'HOT');
  const warmLeads = allLeads.filter(l => l.temperatura_lead === 'WARM');
  const coldLeads = allLeads.filter(l => l.temperatura_lead === 'COLD');
  const closed = allLeads.filter(l => l.status_contato === 'Fechado');
  const conversionRate = total > 0 ? ((closed.length / total) * 100).toFixed(1) : 0;
  
  const today = new Date();
  const meetingsToday = allMeetings.filter(m => 
    m.date.getDate() === today.getDate() &&
    m.date.getMonth() === today.getMonth() &&
    m.date.getFullYear() === today.getFullYear()
  );

  const stats = { total, hotLeads, warmLeads, coldLeads, closed, conversionRate, meetingsToday };

  // Create context summary
  const context = `
Você é o Beto, assistente inteligente de CRM.

DADOS ATUAIS DO CRM:
- Total de leads: ${total}
- Leads HOT (quentes): ${hotLeads.length}
- Leads WARM (mornos): ${warmLeads.length}
- Leads COLD (frios): ${coldLeads.length}
- Leads fechados: ${closed.length}
- Taxa de conversão: ${conversionRate}%
- Reuniões hoje: ${meetingsToday.length}

TOP 5 LEADS QUENTES:
${hotLeads.slice(0, 5).map(l => `- ${l.title} (${l.city || 'sem cidade'})`).join('\n')}

REUNIÕES HOJE:
${meetingsToday.length > 0 ? meetingsToday.map(m => `- ${m.title} às ${m.date.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}`).join('\n') : 'Nenhuma reunião agendada'}

Responda à pergunta do usuário de forma amigável, útil e objetiva. Use emojis quando apropriado.
Se a pergunta for sobre dados específicos que você não tem, sugira como o usuário pode encontrar essas informações no CRM.

PERGUNTA DO USUÁRIO: ${question}
`;

  try {
    // Import CONFIG dinamically to avoid circular dependencies
    const { CONFIG } = await import('../lib/config.js');
    
    // Call Grok API with retry
    let attempt = 0;
    const maxAttempts = 2;
    
    while (attempt < maxAttempts) {
      try {
        const response = await fetch(CONFIG.grok.baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CONFIG.grok.apiKey}`
          },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: context },
              { role: 'user', content: question }
            ],
            model: CONFIG.grok.model,
            temperature: 0.7,
            max_tokens: 500
          })
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('Grok API error:', response.status, errorData);
          
          if (response.status === 429) {
            throw new Error('rate_limit');
          }
          if (response.status === 401) {
            throw new Error('invalid_api_key');
          }
          throw new Error('api_error');
        }

        const data = await response.json();
        const answer = data.choices[0].message.content;
        
        // Format answer as HTML
        return formatAnswer(answer);
      } catch (err) {
        attempt++;
        if (attempt >= maxAttempts || err.message === 'invalid_api_key') {
          throw err;
        }
        // Wait 1s before retry
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

  } catch (error) {
    console.error('Error calling Grok API:', error);
    
    // Better error messages
    if (error.message === 'rate_limit') {
      return `<p>⚠️ Limite de requisições ao Grok atingido. Usando modo local...</p>` + generateLocalAnswer(question, stats);
    }
    if (error.message === 'invalid_api_key') {
      return `<p>⚠️ Chave da API Grok inválida. Usando modo local...</p>` + generateLocalAnswer(question, stats);
    }
    
    // Fallback to local pattern matching
    return generateLocalAnswer(question, stats);
  }
}

function formatAnswer(text) {
  // Convert markdown-like formatting to HTML
  let html = text;
  
  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Lists
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
  
  // Line breaks to paragraphs
  const paragraphs = html.split('\n\n');
  html = paragraphs.map(p => {
    if (!p.startsWith('<ul>') && !p.startsWith('<li>')) {
      return `<p>${p}</p>`;
    }
    return p;
  }).join('');
  
  return html;
}

function generateLocalAnswer(question, stats) {
  const q = question.toLowerCase();
  
  if (q.includes('quantos leads') || q.includes('total de leads') || q.includes('total leads')) {
    return `<p>Você tem <strong>${stats.total} leads</strong> no total! 📊</p>
            <p>Distribuição por temperatura:</p>
            <ul>
              <li>🔴 <strong>${stats.hotLeads.length} HOT</strong></li>
              <li>🟠 <strong>${stats.warmLeads.length} WARM</strong></li>
              <li>🔵 <strong>${stats.coldLeads.length} COLD</strong></li>
            </ul>`;
  }
  
  if (q.includes('quentes') || q.includes('hot')) {
    if (stats.hotLeads.length === 0) {
      return `<p>Você não tem leads quentes no momento. 😔</p>
              <p>Considere revisar seus leads WARM!</p>`;
    }
    return `<p>Você tem <strong>${stats.hotLeads.length} leads quentes</strong> 🔥</p>
            <p>Aqui estão alguns:</p>
            <ul>${stats.hotLeads.slice(0, 5).map(l => `<li><strong>${l.title}</strong> - ${l.city || 'Sem cidade'}</li>`).join('')}</ul>
            ${stats.hotLeads.length > 5 ? `<p><small>+ ${stats.hotLeads.length - 5} outros...</small></p>` : ''}`;
  }
  
  if (q.includes('reuniões') || q.includes('reuniao') || q.includes('hoje') || q.includes('agendamentos')) {
    if (stats.meetingsToday.length === 0) {
      return `<p>Você não tem reuniões agendadas para hoje! 📅</p>`;
    }
    return `<p>Você tem <strong>${stats.meetingsToday.length} reunião(ões)</strong> agendada(s) para hoje:</p>
            <ul>${stats.meetingsToday.map(m => 
              `<li><strong>${m.title}</strong> às ${m.date.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</li>`
            ).join('')}</ul>`;
  }

  if (q.includes('conversão') || q.includes('taxa')) {
    return `<p>Sua taxa de conversão atual é de <strong>${stats.conversionRate}%</strong> 📈</p>
            <p><strong>${stats.closed.length}</strong> leads fechados de ${stats.total} totais.</p>`;
  }

  return `<p>Desculpe, tive um problema ao processar sua pergunta. 🤔</p>
          <p>Tente perguntar sobre:</p>
          <ul>
            <li>Quantidade de leads</li>
            <li>Leads quentes/frios</li>
            <li>Reuniões de hoje</li>
            <li>Taxa de conversão</li>
          </ul>`;
}
