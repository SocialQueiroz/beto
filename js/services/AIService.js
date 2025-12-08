// =====================================================
// BETO V1.3 - SERVIÇO DE IA UNIFICADO
// Usa OpenAI GPT-4o-mini para chat e análise
// Usa Groq Whisper para transcrição de áudio
// =====================================================

import { CONFIG } from '../lib/config.js';
import { CompanyService } from './CompanyService.js';

export const AIService = {
  // =====================================================
  // CHAT COM OPENAI
  // =====================================================
  
  async chat(messages, options = {}) {
    try {
      // Tentar pegar API key da empresa (se configurada)
      let apiKey = CONFIG.openai.apiKey;
      
      try {
        const integration = await CompanyService.getIntegration('openai');
        if (integration?.config?.apiKey) {
          apiKey = integration.config.apiKey;
        }
      } catch (e) {
        // Usar config padrão
      }
      
      const response = await fetch(`${CONFIG.openai.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: options.model || CONFIG.openai.model,
          messages: messages,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens || CONFIG.openai.maxTokens
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('OpenAI API Error:', response.status, errorData);
        
        if (response.status === 401) {
          throw new Error('invalid_api_key');
        }
        if (response.status === 429) {
          throw new Error('rate_limit');
        }
        
        throw new Error('api_error');
      }
      
      const data = await response.json();
      return data.choices[0].message.content;
      
    } catch (error) {
      console.error('AIService.chat error:', error);
      throw error;
    }
  },
  
  // =====================================================
  // CHAT COM CONTEXTO DO CRM
  // =====================================================
  
  async chatWithContext(userMessage, crmContext, options = {}) {
    const systemPrompt = `
Você é o BETO, assistente inteligente de CRM e vendas.
Você ajuda vendedores a gerenciar leads, analisar oportunidades e fechar mais negócios.

DADOS ATUAIS DO CRM:
${crmContext}

REGRAS:
1. Seja objetivo e útil
2. Use emojis quando apropriado para deixar a conversa leve
3. Sempre que possível, dê recomendações acionáveis
4. Se não souber algo, diga claramente
5. Mantenha foco em vendas e produtividade
`.trim();

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage }
    ];
    
    return await this.chat(messages, options);
  },
  
  // =====================================================
  // ANÁLISE DE LEAD
  // =====================================================
  
  async analyzeLead(leadData, companyDNA = {}) {
    const prompt = `
Analise este lead e forneça um score de 0 a 1000 baseado nos seguintes critérios:
- Compatibilidade com nicho (0-200)
- Tamanho da empresa (0-200)
- Maturidade digital (0-200)
- Sinais de dor/necessidade (0-200)
- Sinais de crescimento (0-200)

DADOS DO LEAD:
${JSON.stringify(leadData, null, 2)}

${companyDNA.product_service ? `
SOBRE A EMPRESA:
- Produto/Serviço: ${companyDNA.product_service}
- Objetivo: ${companyDNA.goal}
` : ''}

Responda APENAS em JSON válido no formato:
{
  "total_score": number,
  "niche_match_score": number,
  "company_size_score": number,
  "digital_maturity_score": number,
  "pain_signals_score": number,
  "growth_signals_score": number,
  "reasoning": "string explicando a análise",
  "recommendation": "string com próximo passo sugerido",
  "confidence": "high" | "medium" | "low"
}
`;

    try {
      const response = await this.chat([
        { role: 'system', content: 'Você é um analista de leads especializado. Responda apenas em JSON válido.' },
        { role: 'user', content: prompt }
      ], { temperature: 0.3 });
      
      // Extrair JSON da resposta
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      throw new Error('Invalid JSON response');
      
    } catch (error) {
      console.error('AIService.analyzeLead error:', error);
      
      // Retornar análise padrão se falhar
      return {
        total_score: 0,
        niche_match_score: 0,
        company_size_score: 0,
        digital_maturity_score: 0,
        pain_signals_score: 0,
        growth_signals_score: 0,
        reasoning: 'Erro na análise automática',
        recommendation: 'Analisar manualmente',
        confidence: 'low'
      };
    }
  },
  
  // =====================================================
  // GERAR MENSAGEM PERSONALIZADA
  // =====================================================
  
  async generateMessage(lead, companyDNA = {}, messageType = 'first_contact') {
    const prompts = {
      first_contact: `
Crie uma mensagem de PRIMEIRO CONTATO para WhatsApp.
A mensagem deve ser curta (máximo 3 parágrafos), personalizada e terminar com uma pergunta.
Tom: ${companyDNA.tone || 'amigável e profissional'}
`,
      followup: `
Crie uma mensagem de FOLLOW-UP para WhatsApp.
O lead já foi contatado antes mas não respondeu.
A mensagem deve ser breve, gentil e não parecer insistente demais.
`,
      proposal: `
Crie uma mensagem apresentando uma PROPOSTA.
Seja objetivo, destaque valor e inclua call-to-action claro.
`
    };

    const prompt = `
${prompts[messageType] || prompts.first_contact}

SOBRE A EMPRESA (você representa):
- Nome: ${companyDNA.company_name || 'nossa empresa'}
- O que vende: ${companyDNA.product_service || 'soluções empresariais'}

SOBRE O LEAD:
- Empresa: ${lead.title}
- Cidade: ${lead.city || 'não informada'}
- Nicho: ${lead.enrichment_data?.niche || 'não identificado'}
- Website: ${lead.website || 'não encontrado'}

Responda APENAS com a mensagem, sem explicações.
`;

    try {
      const response = await this.chat([
        { role: 'system', content: 'Você é um SDR especialista em cold outreach. Crie mensagens que convertam.' },
        { role: 'user', content: prompt }
      ], { temperature: 0.8 });
      
      return response.trim();
      
    } catch (error) {
      console.error('AIService.generateMessage error:', error);
      return `Olá! Vi sua empresa ${lead.title} e acredito que podemos ajudar. Podemos conversar?`;
    }
  },
  
  // =====================================================
  // ANALISAR SENTIMENTO DE RESPOSTA
  // =====================================================
  
  async analyzeSentiment(message) {
    const prompt = `
Analise o sentimento desta mensagem de um lead:

"${message}"

Responda em JSON:
{
  "sentiment": "positive" | "negative" | "neutral",
  "intent": "interested" | "not_interested" | "objection" | "question" | "other",
  "summary": "resumo da mensagem em 1 linha",
  "suggested_response": "sugestão de como responder"
}
`;

    try {
      const response = await this.chat([
        { role: 'system', content: 'Você é um analista de comunicação comercial. Responda apenas em JSON.' },
        { role: 'user', content: prompt }
      ], { temperature: 0.3 });
      
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return { sentiment: 'neutral', intent: 'other', summary: message.substring(0, 50) };
      
    } catch (error) {
      console.error('AIService.analyzeSentiment error:', error);
      return { sentiment: 'neutral', intent: 'other', summary: message.substring(0, 50) };
    }
  },
  
  // =====================================================
  // TRANSCRIÇÃO DE ÁUDIO (GROQ WHISPER)
  // =====================================================
  
  async transcribeAudio(audioBlob) {
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'audio.webm');
      formData.append('model', CONFIG.groq.whisperModel);
      formData.append('language', 'pt');
      
      const response = await fetch(`${CONFIG.groq.baseUrl}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CONFIG.groq.apiKey}`
        },
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Transcription failed');
      }
      
      const data = await response.json();
      return data.text;
      
    } catch (error) {
      console.error('AIService.transcribeAudio error:', error);
      throw error;
    }
  },
  
  // =====================================================
  // PROCESSAR ENTREVISTA (ONBOARDING)
  // =====================================================
  
  async processInterviewAnswers(answers) {
    const prompt = `
Você recebeu as respostas de uma entrevista de configuração do CRM BETO.
Processe essas respostas e crie regras automáticas.

RESPOSTAS:
${JSON.stringify(answers, null, 2)}

Crie um JSON com:
{
  "scoring_adjustments": [
    { "condition": "descrição da condição", "points": numero, "reason": "motivo" }
  ],
  "alerts": [
    { "condition": "descrição", "type": "warning|danger|info", "message": "texto do alerta" }
  ],
  "followup_config": {
    "hot_leads_interval_days": number,
    "warm_leads_interval_days": number,
    "cold_leads_interval_days": number
  },
  "company_profile": {
    "main_goal": "string",
    "target_audience": "string",
    "preferred_channel": "string",
    "communication_tone": "string"
  }
}
`;

    try {
      const response = await this.chat([
        { role: 'system', content: 'Você é um configurador de CRM. Processe as respostas e crie regras. Responda apenas em JSON.' },
        { role: 'user', content: prompt }
      ], { temperature: 0.3 });
      
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      throw new Error('Invalid response');
      
    } catch (error) {
      console.error('AIService.processInterviewAnswers error:', error);
      
      // Configuração padrão
      return {
        scoring_adjustments: [],
        alerts: [],
        followup_config: {
          hot_leads_interval_days: 1,
          warm_leads_interval_days: 3,
          cold_leads_interval_days: 7
        },
        company_profile: answers
      };
    }
  }
};

// Expor globalmente
window.AIService = AIService;
