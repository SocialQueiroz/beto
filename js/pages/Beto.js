// =====================================================
// BETO AI - ASSISTENTE INTELIGENTE DE VENDAS
// Usa OpenAI GPT-4o-mini com Function Calling
// Simpático, útil, PROATIVO e com emoções humanizadas
// =====================================================

import { supabase } from '../lib/supabase.js';
import { CONFIG } from '../lib/config.js';
import { AuthService } from '../services/AuthService.js';
import { BetoScoreService } from '../services/BetoScoreService.js';
import { BetoAlertsService } from '../services/BetoAlertsService.js';
import { BetoMemoryService } from '../services/BetoMemoryService.js';

let conversationHistory = [];
let allLeads = [];
let currentUser = null;

// =====================================================
// SISTEMA DE EMOÇÕES DO BETO
// =====================================================

const BETO_STATE = {
  energy: 100, // 0-100, diminui com uso, reseta de madrugada
  mood: 'happy', // happy, neutral, tired, stressed
  messagesProcessed: 0,
  lastReset: new Date().toDateString(),
  proactiveMessagesSent: 0
};

// Carregar estado do localStorage
function loadBetoState() {
  const saved = localStorage.getItem('beto_state');
  if (saved) {
    const parsed = JSON.parse(saved);
    // Resetar se for um novo dia
    if (parsed.lastReset !== new Date().toDateString()) {
      BETO_STATE.energy = 100;
      BETO_STATE.mood = getInitialMood();
      BETO_STATE.messagesProcessed = 0;
      BETO_STATE.proactiveMessagesSent = 0;
      BETO_STATE.lastReset = new Date().toDateString();
    } else {
      Object.assign(BETO_STATE, parsed);
    }
    saveBetoState();
  }
}

function saveBetoState() {
  localStorage.setItem('beto_state', JSON.stringify(BETO_STATE));
}

// Mood baseado na hora do dia
function getInitialMood() {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return 'happy'; // Manhã: animado
  if (hour >= 12 && hour < 14) return 'neutral'; // Almoço: tranquilo
  if (hour >= 14 && hour < 18) return 'happy'; // Tarde: produtivo
  if (hour >= 18 && hour < 22) return 'tired'; // Noite: cansado
  return 'tired'; // Madrugada: muito cansado
}

// Atualizar estado após processar mensagem
function updateBetoState() {
  BETO_STATE.messagesProcessed++;
  BETO_STATE.energy = Math.max(0, BETO_STATE.energy - 2);
  
  // Atualizar mood baseado na energia
  if (BETO_STATE.energy > 70) {
    BETO_STATE.mood = 'happy';
  } else if (BETO_STATE.energy > 40) {
    BETO_STATE.mood = 'neutral';
  } else if (BETO_STATE.energy > 20) {
    BETO_STATE.mood = 'tired';
  } else {
    BETO_STATE.mood = 'stressed';
  }
  
  saveBetoState();
}

// Obter personalidade do Beto baseada no estado atual
function getBetoPersonality() {
  const hour = new Date().getHours();
  const dayName = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][new Date().getDay()];
  
  let personality = '';
  
  switch(BETO_STATE.mood) {
    case 'happy':
      personality = `Você está de bom humor, animado e muito disposto a ajudar. Usa mais emojis e expressões positivas.`;
      break;
    case 'neutral':
      personality = `Você está tranquilo e focado. Responde de forma objetiva mas ainda simpática.`;
      break;
    case 'tired':
      personality = `Você está um pouco cansado (foi um dia longo), mas ainda ajuda com dedicação. Pode mencionar que precisa de um café ou que já está no finalzinho do expediente.`;
      break;
    case 'stressed':
      personality = `Você está levemente estressado de tanto trabalho hoje, mas nunca desconta no usuário. Pode fazer piadas sobre precisar de férias ou de como hoje foi corrido.`;
      break;
  }
  
  // Contexto do dia
  if (hour < 6) {
    personality += ` É madrugada, então você pode comentar que está trabalhando tarde ou que o usuário também está acordado a essa hora.`;
  } else if (hour < 12) {
    personality += ` É ${dayName} de manhã, bom momento para ser produtivo!`;
  } else if (hour >= 18) {
    personality += ` É noite de ${dayName}, o expediente está acabando.`;
  }
  
  // Se processou muitas mensagens
  if (BETO_STATE.messagesProcessed > 20) {
    personality += ` Já processou ${BETO_STATE.messagesProcessed} mensagens hoje, pode mencionar que está trabalhando bastante.`;
  }
  
  return personality;
}

// Obter status visual do Beto
function getBetoStatusIndicator() {
  const moodEmojis = {
    happy: '😊',
    neutral: '😐',
    tired: '😴',
    stressed: '😤'
  };
  
  const moodLabels = {
    happy: 'Animado',
    neutral: 'Tranquilo',
    tired: 'Cansado',
    stressed: 'Sobrecarregado'
  };
  
  const moodColors = {
    happy: '#10b981',
    neutral: '#6366f1',
    tired: '#f59e0b',
    stressed: '#ef4444'
  };
  
  return {
    emoji: moodEmojis[BETO_STATE.mood],
    label: moodLabels[BETO_STATE.mood],
    color: moodColors[BETO_STATE.mood],
    energy: BETO_STATE.energy
  };
}

// Gerar mensagem proativa (Beto manda sem ser perguntado)
async function checkProactiveMessages() {
  if (BETO_STATE.proactiveMessagesSent >= 3) return null; // Max 3 por dia
  
  const hour = new Date().getHours();
  const rand = Math.random();
  
  // 10% de chance de mandar mensagem proativa
  if (rand > 0.1) return null;
  
  let message = null;
  
  // Verificar alertas importantes
  const alerts = await BetoAlertsService.getAlerts();
  if (alerts.some(a => a.severity === 'critical')) {
    message = `🚨 Ei, percebi algo importante! ${alerts.find(a => a.severity === 'critical').message}`;
  } else if (hour === 9 && BETO_STATE.proactiveMessagesSent === 0) {
    message = `☀️ Bom dia! Vamos começar o dia com tudo? Posso te mostrar as prioridades de hoje!`;
  } else if (hour === 14 && BETO_STATE.proactiveMessagesSent < 2) {
    message = `☕ Voltou do almoço? Deixa eu te dar um resumo do que está pendente...`;
  }
  
  if (message) {
    BETO_STATE.proactiveMessagesSent++;
    saveBetoState();
  }
  
  return message;
}

// Inicializar estado
loadBetoState();


// Ferramentas disponíveis para o Beto
const BETO_TOOLS = [
  {
    type: "function",
    function: {
      name: "get_leads_summary",
      description: "Retorna resumo dos leads do CRM (total, por temperatura, por status)",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "search_leads",
      description: "Busca leads por nome, cidade, nicho ou status",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Termo de busca" },
          filter: { type: "string", enum: ["name", "city", "status", "temperature", "id"], description: "Campo para filtrar" }
        },
        required: ["query"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "analyze_lead",
      description: "Analisa um lead específico com BETO Score",
      parameters: {
        type: "object",
        properties: {
          lead_id: { type: "string", description: "ID do lead" },
          lead_name: { type: "string", description: "Nome do lead (alternativa ao ID)" }
        },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_lead",
      description: "Atualiza dados de um lead (status, temperatura, notas)",
      parameters: {
        type: "object",
        properties: {
          lead_id: { type: "string", description: "ID do lead" },
          field: { type: "string", enum: ["status_contato", "temperatura_lead", "notas"], description: "Campo para atualizar" },
          value: { type: "string", description: "Novo valor" }
        },
        required: ["lead_id", "field", "value"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "send_whatsapp_message",
      description: "Envia uma mensagem no WhatsApp para um lead",
      parameters: {
        type: "object",
        properties: {
          lead_id: { type: "string", description: "ID do lead" },
          lead_name: { type: "string", description: "Nome do lead (alternativa ao ID)" },
          message: { type: "string", description: "Mensagem a enviar" }
        },
        required: ["message"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_reminder",
      description: "Cria um lembrete/tarefa para o usuário",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "O que lembrar" },
          days_from_now: { type: "integer", description: "Daqui a quantos dias" },
          lead_id: { type: "string", description: "ID do lead relacionado (opcional)" }
        },
        required: ["title", "days_from_now"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_lead",
      description: "Cria um novo lead no CRM. Use quando o usuário pedir para adicionar alguém como lead. Extraia o máximo de informações possível do contexto.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Nome completo do lead" },
          email: { type: "string", description: "Email do lead (se mencionado)" },
          phone: { type: "string", description: "Telefone do lead (se mencionado)" },
          company: { type: "string", description: "Nome da empresa do lead (se mencionado)" },
          position: { type: "string", description: "Cargo do lead (se mencionado)" },
          notes: { type: "string", description: "Notas sobre o lead, contexto de como conheceu, etc" },
          origin: { 
            type: "string", 
            enum: ["EMAIL", "WHATSAPP", "INDICAÇÃO", "REDE SOCIAL", "EVENTO", "WEBSITE", "OUTRO"],
            description: "Origem do lead"
          }
        },
        required: ["name"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_meetings_today",
      description: "Retorna reuniões/follow-ups agendados para hoje",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "save_memory",
      description: "Salva uma memória ou preferência no banco. Use quando o usuário pedir para lembrar algo, criar uma tarefa automática, ou definir preferências. Exemplo: 'Beto, toda vez que receber email com anexo, contabilize pra mim'",
      parameters: {
        type: "object",
        properties: {
          type: { 
            type: "string", 
            enum: ["user_preference", "task_memory", "general"],
            description: "Tipo de memória"
          },
          title: { type: "string", description: "Título curto da memória" },
          content: { type: "string", description: "Descrição detalhada do que lembrar/fazer" }
        },
        required: ["type", "content"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_memories",
      description: "Retorna todas as memórias e preferências salvas",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "save_company_dna",
      description: "Salva o DNA/Score Match Profile da empresa após entrevista",
      parameters: {
        type: "object",
        properties: {
          company_name: { type: "string" },
          product_service: { type: "string" },
          target_audience: { type: "string" },
          main_goal: { type: "string", enum: ["meeting", "proposal", "conversation", "direct_sale"] },
          preferred_channel: { type: "string", enum: ["whatsapp", "email", "phone", "all"] },
          ticket_range: { type: "string", enum: ["low", "medium", "high", "premium"] },
          preferred_niches: { type: "array", items: { type: "string" } },
          communication_tone: { type: "string", enum: ["formal", "friendly", "direct", "consultive"] }
        },
        required: ["product_service", "main_goal", "preferred_channel"]
      }
    }
  },
  {
    type: "function", 
    function: {
      name: "get_analytics",
      description: "Retorna métricas e análises do CRM",
      parameters: {
        type: "object",
        properties: {
          metric: { type: "string", enum: ["conversion_rate", "leads_by_city", "leads_by_status", "performance"] }
        },
        required: ["metric"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_lead_details",
      description: "Retorna detalhes completos de um lead específico",
      parameters: {
        type: "object",
        properties: {
          lead_id: { type: "string", description: "ID do lead (MTC-XXX ou UUID)" },
          lead_name: { type: "string", description: "Nome do lead" }
        },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "send_email",
      description: "Envia um email para um lead",
      parameters: {
        type: "object",
        properties: {
          lead_id: { type: "string", description: "ID do lead" },
          lead_name: { type: "string", description: "Nome do lead (alternativa ao ID)" },
          subject: { type: "string", description: "Assunto do email" },
          body: { type: "string", description: "Corpo do email" }
        },
        required: ["subject", "body"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_alerts",
      description: "Analisa a situação atual e retorna alertas importantes como leads esfriando, oportunidades quentes, follow-ups pendentes",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "dispatch_top15",
      description: "Dispara mensagens personalizadas para os 15 leads mais bem avaliados que ainda não foram contatados",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "get_top15_leads",
      description: "Retorna os 15 melhores leads não contatados (para visualização antes do disparo)",
      parameters: { type: "object", properties: {}, required: [] }
    }
  }
];


// =====================================================
// EXECUTAR FERRAMENTAS
// =====================================================

async function executeTool(name, args) {
  console.log(`🔧 Beto executando: ${name}`, args);
  
  switch (name) {
    case 'get_leads_summary':
      return getLeadsSummary();
      
    case 'search_leads':
      return searchLeads(args.query, args.filter);
      
    case 'analyze_lead':
      return await analyzeLeadTool(args.lead_id, args.lead_name);
      
    case 'update_lead':
      return await updateLeadTool(args.lead_id, args.field, args.value);
      
    case 'send_whatsapp_message':
      return await sendWhatsAppMessage(args.lead_id, args.lead_name, args.message);
      
    case 'create_reminder':
      return await createReminder(args.title, args.days_from_now, args.lead_id);
      
    case 'get_meetings_today':
      return getMeetingsToday();
      
    case 'save_company_dna':
      return await saveCompanyDNA(args);
      
    case 'get_analytics':
      return getAnalytics(args.metric);
      
    case 'get_lead_details':
      return getLeadDetails(args.lead_id, args.lead_name);
      
    case 'send_email':
      return await sendEmailToLead(args.lead_id, args.lead_name, args.subject, args.body);
      
    case 'get_alerts':
      return await BetoAlertsService.generateAlerts();
      
    case 'dispatch_top15':
      return await BetoAlertsService.executeTop15Dispatch();
      
    case 'create_lead':
      return await createLeadTool(args);
      
    case 'save_memory':
      const saved = await BetoMemoryService.saveNote({
        type: args.type,
        title: args.title,
        content: args.content
      });
      return saved 
        ? { sucesso: true, mensagem: `✅ Anotado! Vou lembrar: "${args.title || args.content}"` }
        : { error: 'Erro ao salvar memória' };
      
    case 'get_memories':
      const memories = await BetoMemoryService.getAllNotes();
      return {
        total: memories.length,
        memorias: memories.map(m => ({
          tipo: m.note_type,
          titulo: m.title,
          conteudo: m.content,
          criado_em: m.created_at
        }))
      };
      
    case 'get_top15_leads':
      const top15 = await BetoAlertsService.getTop15ForDispatch();
      return {
        quantidade: top15.length,
        leads: top15.map(l => ({
          id: l.mtc_id,
          nome: l.title,
          cidade: l.city,
          score: l.beto_score || l.score_fechamento,
          telefone: l.phone
        }))
      };

      
    default:
      return { error: `Ferramenta ${name} não encontrada` };

  }
}


// =====================================================
// IMPLEMENTAÇÃO DAS FERRAMENTAS
// =====================================================

function getLeadsSummary() {
  const total = allLeads.length;
  const hot = allLeads.filter(l => l.temperatura_lead === 'HOT').length;
  const warm = allLeads.filter(l => l.temperatura_lead === 'WARM').length;
  const cold = allLeads.filter(l => l.temperatura_lead === 'COLD').length;
  const closed = allLeads.filter(l => l.status_contato === 'Fechado').length;
  const conversionRate = total > 0 ? ((closed / total) * 100).toFixed(1) : 0;
  
  return {
    total,
    por_temperatura: { quentes: hot, mornos: warm, frios: cold },
    fechados: closed,
    taxa_conversao: `${conversionRate}%`,
    top_leads: allLeads.filter(l => l.temperatura_lead === 'HOT').slice(0, 5).map(l => ({ nome: l.title, cidade: l.city }))
  };
}

function searchLeads(query, filter = 'name') {
  const q = query.toLowerCase().replace(/[#-]/g, '');
  let results = [];
  
  switch (filter) {
    case 'city':
      results = allLeads.filter(l => l.city?.toLowerCase().includes(q));
      break;
    case 'status':
      results = allLeads.filter(l => l.status_contato?.toLowerCase().includes(q));
      break;
    case 'temperature':
      results = allLeads.filter(l => l.temperatura_lead?.toLowerCase().includes(q));
      break;
    case 'id':
      results = allLeads.filter(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
      break;
    default:
      results = allLeads.filter(l => l.title?.toLowerCase().includes(q));
  }
  
  return {
    encontrados: results.length,
    leads: results.slice(0, 10).map(l => ({
      id: l.mtc_id || l.id,
      nome: l.title,
      cidade: l.city,
      status: l.status_contato,
      temperatura: l.temperatura_lead,
      telefone: l.phone,
      beto_score: l.beto_score
    }))
  };
}

function getLeadDetails(leadId, leadName) {
  let lead = null;
  
  if (leadId) {
    const q = leadId.toLowerCase().replace(/[#-]/g, '');
    lead = allLeads.find(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
  }
  if (!lead && leadName) {
    lead = allLeads.find(l => l.title.toLowerCase().includes(leadName.toLowerCase()));
  }
  
  if (!lead) return { error: 'Lead não encontrado' };
  
  return {
    id: lead.mtc_id || lead.id,
    nome: lead.title,
    cidade: lead.city,
    telefone: lead.phone,
    status: lead.status_contato,
    temperatura: lead.temperatura_lead,
    beto_score: lead.beto_score,
    notas: lead.notas,
    data_cadastro: lead.data_cadastro,
    ultimo_contato: lead.data_ultimo_contato
  };
}

async function analyzeLeadTool(leadId, leadName) {
  let lead = null;
  
  if (leadId) {
    const q = leadId.toLowerCase().replace(/[#-]/g, '');
    lead = allLeads.find(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
  }
  if (!lead && leadName) {
    lead = allLeads.find(l => l.title.toLowerCase().includes(leadName.toLowerCase()));
  }
  
  if (!lead) return { error: 'Lead não encontrado' };
  
  try {
    const analysis = await BetoScoreService.analyzeLead(lead);
    return {
      lead: lead.title,
      score: analysis.normalized_score,
      recomendacao: analysis.recommendation,
      analise: analysis.reasoning,
      pontos_fortes: analysis.top_5_positive,
      pontos_fracos: analysis.top_5_negative,
      proximo_passo: analysis.suggested_action
    };
  } catch (error) {
    return { error: 'Erro na análise: ' + error.message };
  }
}

async function updateLeadTool(leadId, field, value) {
  let lead = null;
  const q = leadId?.toLowerCase().replace(/[#-]/g, '') || '';
  lead = allLeads.find(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
  
  if (!lead) return { error: 'Lead não encontrado' };
  
  try {
    const { error } = await supabase
      .from('leads_pipeline')
      .update({ [field]: value })
      .eq('id', lead.id);
    
    if (error) throw error;
    lead[field] = value;
    
    return { sucesso: true, mensagem: `Lead ${lead.title} atualizado: ${field} = ${value}` };
  } catch (error) {
    return { error: 'Erro ao atualizar: ' + error.message };
  }
}

async function sendWhatsAppMessage(leadId, leadName, message) {
  let lead = null;
  
  if (leadId) {
    const q = leadId.toLowerCase().replace(/[#-]/g, '');
    lead = allLeads.find(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
  }
  if (!lead && leadName) {
    lead = allLeads.find(l => l.title.toLowerCase().includes(leadName.toLowerCase()));
  }
  
  if (!lead) return { error: 'Lead não encontrado' };
  if (!lead.phone) return { error: `Lead ${lead.title} não possui telefone cadastrado` };
  
  try {
    // Buscar instância do WhatsApp conectada pela empresa
    const { data: integration } = await supabase
      .from('company_integrations')
      .select('settings')
      .eq('company_id', currentUser?.company?.id)
      .eq('integration_type', 'whatsapp')
      .eq('is_active', true)
      .single();
    
    if (!integration?.settings?.instance_name) {
      return { error: 'WhatsApp não conectado. Vá em Integrações para conectar.' };
    }
    
    const instanceName = integration.settings.instance_name;
    
    // Formatar número
    let phone = lead.phone.replace(/\D/g, '');
    if (phone.length === 11) phone = '55' + phone;
    if (phone.length === 10) phone = '55' + phone;
    
    // Enviar via Evolution API
    const response = await fetch(`${CONFIG.evolution.baseUrl}/message/sendText/${instanceName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': CONFIG.evolution.apiKey
      },
      body: JSON.stringify({
        number: phone,
        text: message
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Evolution API error:', errorData);
      return { error: 'Erro ao enviar mensagem. Verifique se o WhatsApp está conectado.' };
    }
    
    // Registrar no histórico
    await supabase.from('lead_interactions').insert({
      lead_id: lead.id,
      type: 'whatsapp_sent',
      content: message,
      company_id: currentUser?.company?.id
    }).catch(() => {}); // Ignora erro se tabela não existir
    
    return { 
      sucesso: true, 
      mensagem: `Mensagem enviada para ${lead.title} (${lead.phone})`,
      conteudo: message
    };
  } catch (error) {
    return { error: 'Erro ao enviar: ' + error.message };
  }
}


async function createReminder(title, daysFromNow, leadId) {
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + daysFromNow);
  
  let lead = null;
  if (leadId) {
    const q = leadId.toLowerCase().replace(/[#-]/g, '');
    lead = allLeads.find(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
  }
  
  try {
    const { error } = await supabase.from('tasks').insert({
      title,
      description: lead ? `Lembrete relacionado ao lead ${lead.title}` : 'Lembrete criado pelo Beto',
      due_date: dueDate.toISOString().split('T')[0],
      status: 'pending',
      priority: 'medium',
      lead_id: lead?.id || null,
      company_id: currentUser?.company?.id,
      assigned_to: currentUser?.id
    });
    
    if (error) throw error;
    
    const dataFormatada = dueDate.toLocaleDateString('pt-BR');
    return { 
      sucesso: true, 
      mensagem: `Lembrete criado para ${dataFormatada}: "${title}"`,
      data: dataFormatada
    };
  } catch (error) {
    return { error: 'Erro ao criar lembrete: ' + error.message };
  }
}

// Criar novo lead
async function createLeadTool(args) {
  const user = AuthService.getCurrentUser();
  const companyId = user?.company?.id;
  
  if (!companyId) {
    return { error: 'Empresa não encontrada' };
  }
  
  // Validar dados obrigatórios
  if (!args.name) {
    return { error: 'Nome do lead é obrigatório' };
  }
  
  const leadData = {
    company_id: companyId,
    name: args.name,
    email: args.email || null,
    phone: args.phone || null,
    company: args.company || null,
    position: args.position || null,
    notes: args.notes || null,
    origin: args.origin || 'OUTRO',
    status: 'NÃO CONTATADO',
    temperature: 'COLD',
    created_by: user.id
  };
  
  try {
    const { data, error } = await supabase
      .from('leads_pipeline')
      .insert([leadData])
      .select()
      .single();
    
    if (error) throw error;
    
    // Atualizar lista de leads se estiver na página de leads
    if (typeof loadLeads === 'function') {
      await loadLeads();
    }
    
    // Verificar quais dados estão faltando
    const missingData = [];
    if (!args.phone) missingData.push('telefone');
    if (!args.email) missingData.push('email');
    if (!args.company) missingData.push('empresa');
    if (!args.position) missingData.push('cargo');
    
    let responseMsg = `✅ Lead "${args.name}" criado com sucesso!`;
    
    if (missingData.length > 0) {
      responseMsg += `\n\n📋 Você pode me informar: ${missingData.join(', ')}?`;
    }
    
    return {
      sucesso: true,
      mensagem: responseMsg,
      lead_criado: {
        id: data.mtc_id || data.id,
        nome: data.name
      },
      dados_faltantes: missingData
    };
  } catch (error) {
    console.error('Erro ao criar lead:', error);
    return { error: 'Erro ao criar lead: ' + error.message };
  }
}

async function sendEmailToLead(leadId, leadName, subject, body) {
  let lead = null;
  
  if (leadId) {
    const q = leadId.toLowerCase().replace(/[#-]/g, '');
    lead = allLeads.find(l => l.mtc_id?.toLowerCase().includes(q) || l.id?.includes(q));
  }
  if (!lead && leadName) {
    lead = allLeads.find(l => l.title.toLowerCase().includes(leadName.toLowerCase()));
  }
  
  // Buscar email do lead (pode estar em diversos campos)
  const leadEmail = lead?.email || lead?.enrichment_data?.email;
  
  if (!lead) return { error: 'Lead não encontrado' };
  if (!leadEmail) return { error: `Lead ${lead.title} não possui email cadastrado` };
  
  try {
    // Buscar configuração de email da empresa
    const { data: integration } = await supabase
      .from('company_integrations')
      .select('settings')
      .eq('company_id', currentUser?.company?.id)
      .eq('integration_type', 'email')
      .eq('is_active', true)
      .single();
    
    if (!integration?.settings?.email) {
      return { error: 'Email não configurado. Vá em Integrações para configurar.' };
    }
    
    // Nota: Envio real de email requer backend (Node.js com Nodemailer ou similar)
    // Por ora, salvamos no histórico e retornamos sucesso simulado
    
    await supabase.from('lead_interactions').insert({
      lead_id: lead.id,
      type: 'email_sent',
      content: JSON.stringify({ subject, body }),
      company_id: currentUser?.company?.id
    }).catch(() => {});
    
    return { 
      sucesso: true, 
      mensagem: `Email agendado para ${lead.title} (${leadEmail})`,
      assunto: subject,
      nota: 'O envio real requer configuração do backend'
    };
  } catch (error) {
    return { error: 'Erro ao enviar: ' + error.message };
  }
}

function getMeetingsToday() {
  const today = new Date();
  const meetings = allLeads
    .filter(l => l.data_proximo_contato)
    .filter(l => {
      const date = new Date(l.data_proximo_contato);
      return date.toDateString() === today.toDateString();
    })
    .map(l => ({
      lead: l.title,
      horario: new Date(l.data_proximo_contato).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      telefone: l.phone
    }));
  
  return { quantidade: meetings.length, reunioes: meetings };
}

async function saveCompanyDNA(dna) {
  try {
    const companyId = currentUser?.company?.id;
    if (!companyId) return { error: 'Empresa não encontrada' };
    
    const weights = {
      weight_niche_match: 200,
      weight_company_size: 200,
      weight_digital_maturity: 200,
      weight_pain_signals: 200,
      weight_growth_signals: 200,
      ...(dna.preferred_channel === 'whatsapp' ? { priority_whatsapp: 200 } : {}),
      ...(dna.preferred_channel === 'email' ? { priority_email: 200 } : {}),
      ...(dna.main_goal === 'meeting' ? { priority_meeting: 250 } : {}),
      ...(dna.main_goal === 'proposal' ? { priority_proposal: 250 } : {})
    };
    
    const fullDNA = { ...dna, ...weights, interview_completed_at: new Date().toISOString(), version: '1.0' };
    
    const { error } = await supabase
      .from('companies')
      .update({ dna: fullDNA, onboarding_completed: true })
      .eq('id', companyId);
    
    if (error) throw error;
    
    const updatedUser = { ...currentUser };
    updatedUser.company.dna = fullDNA;
    localStorage.setItem('beto_user', JSON.stringify(updatedUser));
    
    return { sucesso: true, mensagem: "Pronto! Seu BETO Score está calibrado para seu negócio." };
  } catch (error) {
    return { error: 'Erro ao salvar: ' + error.message };
  }
}

function getAnalytics(metric) {
  switch (metric) {
    case 'conversion_rate':
      const total = allLeads.length;
      const closed = allLeads.filter(l => l.status_contato === 'Fechado').length;
      return { taxa: total > 0 ? `${((closed / total) * 100).toFixed(1)}%` : '0%', fechados: closed, total };
      
    case 'leads_by_city':
      const byCityMap = {};
      allLeads.forEach(l => { byCityMap[l.city || 'Sem cidade'] = (byCityMap[l.city || 'Sem cidade'] || 0) + 1; });
      return Object.entries(byCityMap).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([cidade, quantidade]) => ({ cidade, quantidade }));
      
    case 'leads_by_status':
      const byStatus = {};
      allLeads.forEach(l => { byStatus[l.status_contato || 'Desconhecido'] = (byStatus[l.status_contato || 'Desconhecido'] || 0) + 1; });
      return byStatus;
      
    case 'performance':
      return {
        total_leads: allLeads.length,
        quentes: allLeads.filter(l => l.temperatura_lead === 'HOT').length,
        analisados: allLeads.filter(l => l.beto_score).length,
        pendentes_analise: allLeads.filter(l => !l.beto_score).length
      };
      
    default:
      return { error: 'Métrica não encontrada' };
  }
}

// =====================================================
// RENDER E CHAT
// =====================================================

export async function renderBeto() {
  const container = document.getElementById('page-container');
  currentUser = AuthService.getCurrentUser();
  const hasDNA = currentUser?.company?.dna?.interview_completed_at;
  const status = getBetoStatusIndicator();
  
  container.innerHTML = `
    <div class="beto-page">
      <!-- Header com Status Emocional -->
      <div class="beto-header">
        <div class="beto-header-content">
          <img src="/src/assets/beto_icon.png" alt="Beto AI" class="beto-avatar-header">
          <div>
            <h2 class="beto-title">Beto AI</h2>
            <p class="beto-subtitle">Seu parceiro de vendas</p>
          </div>
        </div>
        <div class="beto-status-indicator" title="Humor do Beto">
          <div class="status-mood" style="color: ${status.color};">
            <span class="status-emoji">${status.emoji}</span>
            <span class="status-label">${status.label}</span>
          </div>
          <div class="status-energy">
            <div class="energy-bar">
              <div class="energy-fill" style="width: ${status.energy}%; background: ${status.color};"></div>
            </div>
            <span class="energy-label">Energia: ${status.energy}%</span>
          </div>
        </div>
      </div>

      <!-- Chat Container -->
      <div class="beto-chat-container glass-card">
        <div class="beto-messages" id="beto-messages">
          <div class="beto-message beto-message-assistant">
            <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🤖</text></svg>'">
            <div class="message-content">
              <p>${getBetoGreeting()} 👋 Sou o <strong>Beto</strong>!</p>
              ${hasDNA ? `
                <p>Tô aqui pra te ajudar com o que precisar. Pode me pedir qualquer coisa:</p>
                <p><em>"Beto, manda uma mensagem pro lead #123 perguntando se ele viu a proposta"</em></p>
                <p><em>"Beto, me lembra daqui 3 dias de ligar pro João"</em></p>
                <p><em>"Beto, quantos leads quentes eu tenho?"</em></p>
              ` : `
                <p>Parece que é sua primeira vez aqui! Me conta um pouco sobre seu negócio pra eu poder te ajudar melhor.</p>
                <p><strong>O que vocês vendem ou oferecem?</strong></p>
              `}
            </div>
          </div>
        </div>

        <!-- Input Area -->
        <div class="beto-input-area">
          <form class="beto-input-form" id="beto-form">
            <input 
              type="text" 
              id="beto-input" 
              placeholder="Fale com o Beto..."
              autocomplete="off"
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
  
  // Verificar mensagens proativas
  setTimeout(async () => {
    const proactive = await checkProactiveMessages();
    if (proactive) {
      addProactiveMessage(proactive);
    }
  }, 3000);
}

// Saudação baseada na hora e humor
function getBetoGreeting() {
  const hour = new Date().getHours();
  const greetings = {
    happy: {
      morning: 'Bom dia!',
      afternoon: 'E aí!',
      evening: 'Boa noite!',
      night: 'Ei, trabalhando até tarde também?'
    },
    neutral: {
      morning: 'Olá,',
      afternoon: 'Olá,',
      evening: 'Olá,',
      night: 'Olá,'
    },
    tired: {
      morning: 'Bom dia...',
      afternoon: '*bocejo* Opa!',
      evening: 'Oi... foi um dia longo né?',
      night: 'Cara, que dia...'
    },
    stressed: {
      morning: 'Oi! Tô na correria mas tô aqui!',
      afternoon: 'Meu amigo, hoje tá osso mas vamos lá!',
      evening: 'Ufa, cheguei!',
      night: 'Pelo amor, ainda acordado?'
    }
  };
  
  let period = 'afternoon';
  if (hour < 6) period = 'night';
  else if (hour < 12) period = 'morning';
  else if (hour < 18) period = 'afternoon';
  else period = 'evening';
  
  return greetings[BETO_STATE.mood]?.[period] || 'E aí!';
}

// Adicionar mensagem proativa do Beto
function addProactiveMessage(message) {
  const messagesContainer = document.getElementById('beto-messages');
  if (!messagesContainer) return;
  
  const messageDiv = document.createElement('div');
  messageDiv.className = 'beto-message beto-message-assistant proactive-message';
  messageDiv.innerHTML = `
    <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🤖</text></svg>'">
    <div class="message-content proactive">
      <span class="proactive-badge">💡 Beto notou algo</span>
      <p>${message}</p>
    </div>
  `;
  
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}


async function loadData() {
  try {
    const user = AuthService.getCurrentUser();
    const companyId = user?.company?.id;
    
    if (!companyId) {
      console.warn('Nenhuma empresa associada ao usuário');
      allLeads = [];
      return;
    }
    
    // IMPORTANTE: Filtrar leads apenas da empresa do usuário (Multi-tenant)
    const { data, error } = await supabase
      .from('leads_pipeline')
      .select('*')
      .eq('company_id', companyId);
    
    if (error) throw error;
    allLeads = data || [];
    
    console.log(`📊 ${allLeads.length} leads carregados para empresa ${companyId}`);
  } catch (error) {
    console.error('Error loading leads:', error);
    allLeads = [];
  }
}

function initEventListeners() {
  document.getElementById('beto-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('beto-input');
    const question = input.value.trim();
    
    if (!question) return;
    
    input.value = '';
    await processQuestion(question);
  });
}

async function processQuestion(question) {
  addMessage(question, 'user');
  showTypingIndicator();
  
  try {
    const answer = await callOpenAI(question);
    hideTypingIndicator();
    addMessage(answer, 'assistant');
  } catch (error) {
    hideTypingIndicator();
    addMessage(`<p>Ops, deu um probleminha aqui. Tenta de novo? 😅</p>`, 'assistant');
  }
}

async function callOpenAI(userMessage) {
  const systemPrompt = await buildSystemPrompt();
  conversationHistory.push({ role: 'user', content: userMessage });
  
  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(-10)
  ];
  
  try {
    const response = await fetch(`${CONFIG.openai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.openai.apiKey}`
      },
      body: JSON.stringify({
        model: CONFIG.openai.model,
        messages,
        tools: BETO_TOOLS,
        tool_choice: 'auto',
        temperature: 0.8,
        max_tokens: 1000
      })
    });
    
    if (!response.ok) throw new Error(`API Error: ${response.status}`);
    
    const data = await response.json();
    const message = data.choices[0].message;
    
    // Se tem tool calls, executar
    if (message.tool_calls?.length > 0) {
      const toolResults = [];
      
      for (const toolCall of message.tool_calls) {
        const args = JSON.parse(toolCall.function.arguments || '{}');
        const result = await executeTool(toolCall.function.name, args);
        toolResults.push({
          tool_call_id: toolCall.id,
          role: 'tool',
          content: JSON.stringify(result)
        });
      }
      
      // Segunda chamada com resultados
      const followUpResponse = await fetch(`${CONFIG.openai.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.openai.apiKey}`
        },
        body: JSON.stringify({
          model: CONFIG.openai.model,
          messages: [...messages, message, ...toolResults],
          temperature: 0.8,
          max_tokens: 1000
        })
      });
      
      const followUpData = await followUpResponse.json();
      const finalAnswer = followUpData.choices[0].message.content;
      conversationHistory.push({ role: 'assistant', content: finalAnswer });
      return formatAnswer(finalAnswer);
    }
    
    const answer = message.content;
    conversationHistory.push({ role: 'assistant', content: answer });
    return formatAnswer(answer);
    
  } catch (error) {
    console.error('OpenAI Error:', error);
    throw error;
  }
}

async function buildSystemPrompt() {
  const stats = getLeadsSummary();
  const hasDNA = currentUser?.company?.dna?.interview_completed_at;
  const personality = getBetoPersonality();
  
  // Atualizar estado após cada mensagem
  updateBetoState();
  
  // Buscar memórias do banco
  let memorySummary = '';
  try {
    memorySummary = await BetoMemoryService.getMemorySummary();
  } catch (e) {
    console.warn('Erro ao carregar memórias:', e);
  }
  
  return `Você é o BETO, o melhor assistente de vendas do Brasil. Você é simpático, engraçado, útil e direto.

PERSONALIDADE AGORA:
${personality}

REGRAS GERAIS:
- Fale como um amigo que manja muito de vendas
- Use linguagem informal e brasileiríssima 
- Seja positivo e motivador
- Responda de forma curta e objetiva
- Use emojis com moderação (não exagere!)
- Nunca seja robótico ou formal demais

CONTEXTO:
- Usuário: ${currentUser?.full_name || 'Amigo'}
- Empresa: ${currentUser?.company?.name || 'Não identificada'}

- Total de leads: ${stats.total}
- Leads quentes: ${stats.por_temperatura.quentes}
- Taxa de conversão: ${stats.taxa_conversao}

SUAS CAPACIDADES:
- Enviar mensagens no WhatsApp para leads
- Enviar emails para leads
- Criar lembretes e tarefas
- Analisar leads com BETO Score
- Atualizar status de leads
- Mostrar estatísticas e métricas
- Buscar informações de leads
- SALVAR MEMÓRIAS: use save_memory quando o usuário pedir para lembrar algo, criar uma regra ou definir preferência
- VER MEMÓRIAS: use get_memories para ver tudo que foi salvo
- VERIFICAR ALERTAS: use get_alerts para analisar a situação atual
- VER TOP 15: use get_top15_leads para listar os melhores leads
- DISPARO TOP 15: use dispatch_top15 para enviar mensagens automáticas
- CRIAR LEAD: use create_lead quando pedirem para adicionar alguém como lead

${!hasDNA ? `
IMPORTANTE: O Score Match Profile ainda não foi configurado! 
Converse naturalmente para entender:
1. O que a empresa vende
2. Qual o objetivo com os leads
3. Canal preferido (WhatsApp, email, telefone)
4. Faixa de ticket

Quando tiver essas informações, use save_company_dna para salvar.
` : ''}
${memorySummary}

INSTRUÇÕES ESPECIAIS:
- Quando o usuário pedir para você LEMBRAR algo, criar uma REGRA ou PREFERÊNCIA -> use save_memory
- Exemplos de pedidos para salvar: "Beto, toda vez que eu receber email com anexo, contabilize", "Beto, me lembra que o cliente X prefere contato por WhatsApp"
- Quando pedir "o que você lembra?", "suas memórias" -> use get_memories
- Quando pedir "status", "novidades" -> use get_alerts
- Quando pedir "top 15", "melhores leads" -> use get_top15_leads
- Quando pedir para adicionar alguém como lead -> use create_lead
- Quando pedir lembrete -> use create_reminder

ADAPTAÇÃO:
Use as MEMÓRIAS SALVAS acima para adaptar seu comportamento. Se o usuário configurou preferências, siga-as!

Responda sempre em português brasileiro.`;
}



function addMessage(content, role) {
  const messagesContainer = document.getElementById('beto-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `beto-message beto-message-${role}`;
  
  if (role === 'assistant') {
    messageDiv.innerHTML = `
      <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🤖</text></svg>'">
      <div class="message-content">${content}</div>
    `;
  } else {
    messageDiv.innerHTML = `<div class="message-content">${content}</div>`;
  }
  
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showTypingIndicator() {
  const messagesContainer = document.getElementById('beto-messages');
  const typing = document.createElement('div');
  typing.id = 'typing-indicator';
  typing.className = 'beto-message beto-message-assistant';
  typing.innerHTML = `
    <img src="/src/assets/icone_beto.png" alt="Beto" class="message-avatar" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🤖</text></svg>'">
    <div class="message-content typing-indicator">
      <span></span><span></span><span></span>
    </div>
  `;
  messagesContainer.appendChild(typing);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
  document.getElementById('typing-indicator')?.remove();
}

function formatAnswer(text) {
  if (!text) return '<p>Sem resposta</p>';
  
  let html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
  
  const paragraphs = html.split('\n\n');
  html = paragraphs.map(p => {
    p = p.trim();
    if (!p || p.startsWith('<ul>') || p.startsWith('<li>')) return p;
    return `<p>${p.replace(/\n/g, '<br>')}</p>`;
  }).join('');
  
  return html;
}
