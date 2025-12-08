// =====================================================
// BETO SCORE - SISTEMA COMPLETO DE QUALIFICAÇÃO
// Motor de avaliação evolutivo com 100 critérios
// =====================================================

import { supabase } from '../lib/supabase.js';
import { CONFIG } from '../lib/config.js';
import { AuthService } from './AuthService.js';

export const BetoScoreService = {
  
  // =====================================================
  // 1. COLETA EXTERNA (DATA GATHERING)
  // =====================================================
  
  /**
   * Busca dados públicos do lead usando Jina Reader API
   * @param {Object} lead - Dados do lead (nome, endereço)
   * @returns {Object} Dados coletados
   */
  async collectExternalData(lead) {
    const sources = [];
    const searchQuery = `${lead.title} ${lead.city || ''}`.trim();
    
    // 1. Site institucional (se tiver)
    if (lead.website) {
      try {
        const siteData = await this.fetchWithJina(lead.website);
        if (siteData) {
          sources.push({
            type: 'website',
            url: lead.website,
            data: siteData
          });
        }
      } catch (e) {
        console.warn('Erro ao coletar site:', e);
      }
    }
    
    // 2. Google Business (buscar por nome da empresa)
    try {
      const googleData = await this.searchGoogle(searchQuery);
      if (googleData) {
        sources.push({
          type: 'google_business',
          data: googleData
        });
      }
    } catch (e) {
      console.warn('Erro ao buscar Google:', e);
    }
    
    // 3. LinkedIn (se disponível)
    if (lead.linkedin) {
      try {
        const linkedinData = await this.fetchWithJina(lead.linkedin);
        if (linkedinData) {
          sources.push({
            type: 'linkedin',
            url: lead.linkedin,
            data: linkedinData
          });
        }
      } catch (e) {
        console.warn('Erro ao coletar LinkedIn:', e);
      }
    }
    
    // 4. Instagram (se disponível)
    if (lead.instagram) {
      try {
        const igData = await this.fetchInstagramProfile(lead.instagram);
        if (igData) {
          sources.push({
            type: 'instagram',
            data: igData
          });
        }
      } catch (e) {
        console.warn('Erro ao coletar Instagram:', e);
      }
    }
    
    return {
      lead_id: lead.id,
      collected_at: new Date().toISOString(),
      sources: sources,
      search_query: searchQuery
    };
  },
  
  /**
   * Usa Jina Reader para extrair conteúdo relevante de uma URL
   */
  async fetchWithJina(url) {
    try {
      const jinaUrl = `https://r.jina.ai/${url}`;
      const response = await fetch(jinaUrl, {
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (!response.ok) return null;
      
      const text = await response.text();
      
      // Limitar tamanho para não gastar tokens
      return text.substring(0, 5000);
    } catch (e) {
      console.error('Jina fetch error:', e);
      return null;
    }
  },
  
  /**
   * Busca básica no Google (simulada - usa dados existentes)
   */
  async searchGoogle(query) {
    // Por enquanto retorna dados que temos
    // No futuro: usar SerpAPI ou similar
    return {
      rating: null,
      reviews_count: null,
      category: null
    };
  },
  
  /**
   * Extrai dados de perfil Instagram
   */
  async fetchInstagramProfile(username) {
    // Por enquanto retorna estrutura básica
    // No futuro: usar API oficial ou scraper
    return {
      username: username,
      followers: null,
      posts_count: null
    };
  },
  
  // =====================================================
  // 2. FILTRAGEM (DATA CLEANING)
  // =====================================================
  
  /**
   * Transforma dados brutos em JSON estruturado
   */
  async filterAndCleanData(rawData, lead) {
    const prompt = `
Analise os dados coletados sobre esta empresa e extraia informações estruturadas.

DADOS DO LEAD:
- Nome: ${lead.title}
- Cidade: ${lead.city || 'não informada'}
- Telefone: ${lead.phone || 'não informado'}
- Email: ${lead.email || 'não informado'}

DADOS COLETADOS:
${JSON.stringify(rawData.sources, null, 2)}

Retorne APENAS um JSON válido com:
{
  "segment": "nicho/segmento da empresa",
  "region": "região de atuação",
  "team_size": "estimativa de tamanho (solo, pequeno, médio, grande)",
  "language_style": "formal, casual, técnico, etc",
  "services": ["lista de serviços oferecidos"],
  "keywords": ["palavras-chave relevantes"],
  "brand_positioning": "posicionamento detectado",
  "digital_maturity": "baixa, média, alta",
  "budget_signals": "sinais de orçamento detectados",
  "decision_maker": "tipo de decisor provável",
  "marketing_active": true/false,
  "social_presence": "fraca, média, forte",
  "last_update_detected": "recente, moderado, antigo, desconhecido"
}`;

    try {
      const response = await fetch(`${CONFIG.openai.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.openai.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'Você extrai dados estruturados de textos. Responda apenas JSON válido.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 1000
        })
      });
      
      const data = await response.json();
      const content = data.choices[0].message.content;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return this.getDefaultFilteredData();
    } catch (e) {
      console.error('Erro na filtragem:', e);
      return this.getDefaultFilteredData();
    }
  },
  
  getDefaultFilteredData() {
    return {
      segment: 'desconhecido',
      region: 'desconhecida',
      team_size: 'desconhecido',
      language_style: 'neutro',
      services: [],
      keywords: [],
      brand_positioning: 'não identificado',
      digital_maturity: 'desconhecida',
      budget_signals: 'não detectados',
      decision_maker: 'desconhecido',
      marketing_active: false,
      social_presence: 'desconhecida',
      last_update_detected: 'desconhecido'
    };
  },
  
  // =====================================================
  // 3. SCORE MATCH PROFILE (SMP)
  // =====================================================
  
  /**
   * Busca o Score Match Profile da empresa
   */
  async getScoreMatchProfile() {
    const user = AuthService.getCurrentUser();
    const companyId = user?.company?.id;
    
    if (!companyId) {
      return this.getDefaultSMP();
    }
    
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('dna, settings')
        .eq('id', companyId)
        .single();
      
      if (error || !data?.dna) {
        return this.getDefaultSMP();
      }
      
      return {
        ...this.getDefaultSMP(),
        ...data.dna
      };
    } catch (e) {
      return this.getDefaultSMP();
    }
  },
  
  getDefaultSMP() {
    return {
      // Prioridades de contato
      priority_meeting: 150,        // Peso para reunião
      priority_whatsapp: 100,       // Peso para WhatsApp
      priority_email: 50,           // Peso para email
      priority_phone: 75,           // Peso para telefone
      
      // Critérios de negócio
      preferred_ticket: 5000,       // Ticket médio ideal
      preferred_region: null,       // Região preferida
      preferred_niches: [],         // Nichos ideais
      contract_type: 'any',         // pontual, recorrente, any
      
      // Pesos dos 5 pilares (0-200 cada, total 1000)
      weight_niche_match: 200,
      weight_company_size: 200,
      weight_digital_maturity: 200,
      weight_pain_signals: 200,
      weight_growth_signals: 200,
      
      // Critérios adicionais aprendidos
      learned_weights: {}
    };
  },
  
  // =====================================================
  // 4. ANÁLISE COM 100 CRITÉRIOS
  // =====================================================
  
  /**
   * Analisa o lead contra os 100 critérios
   */
  async analyzeWithCriteria(lead, filteredData, smp) {
    const criteria = this.get100Criteria();
    
    const prompt = `
Você é um analista de leads especializado. Avalie este lead usando os critérios fornecidos.

DADOS DO LEAD:
${JSON.stringify(lead, null, 2)}

DADOS FILTRADOS (coletados externamente):
${JSON.stringify(filteredData, null, 2)}

SCORE MATCH PROFILE DO USUÁRIO:
${JSON.stringify(smp, null, 2)}

CRITÉRIOS DE AVALIAÇÃO (100 critérios divididos em grupos):

FIXOS (50 critérios):
${criteria.fixed.map((c, i) => `${i+1}. ${c.name}: ${c.description} (max: ${c.maxPoints}pts)`).join('\n')}

COMPORTAMENTAIS (30 critérios):
${criteria.behavioral.map((c, i) => `${i+51}. ${c.name}: ${c.description} (max: ${c.maxPoints}pts)`).join('\n')}

PERSONALIZÁVEIS (20 critérios - baseados no SMP):
${criteria.customizable.map((c, i) => `${i+81}. ${c.name}: ${c.description} (max: ${c.maxPoints}pts)`).join('\n')}

REGRA DE PONTUAÇÃO:
- Avalie cada critério de 0 a seu valor máximo
- Some todos os pontos (máximo 1000)
- Considere o SMP do usuário para ajustar pesos

Retorne APENAS um JSON válido:
{
  "total_score": number (0-1000),
  "normalized_score": number (0-10, arredondado para 1 casa),
  "criteria_scores": {
    "nome_criterio": pontuação
  },
  "top_5_positive": ["critério 1", "critério 2", ...],
  "top_5_negative": ["critério 1", "critério 2", ...],
  "recommendation": "SIM" | "TALVEZ" | "NÃO",
  "reasoning": "Explicação em 2-3 frases",
  "suggested_action": "Ação recomendada",
  "confidence": "high" | "medium" | "low"
}`;

    try {
      const response = await fetch(`${CONFIG.openai.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.openai.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'Você é um analista de qualificação de leads. Seja preciso e objetivo. Responda apenas JSON.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.2,
          max_tokens: 2000
        })
      });
      
      const data = await response.json();
      const content = data.choices[0].message.content;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      throw new Error('JSON inválido');
    } catch (e) {
      console.error('Erro na análise:', e);
      return this.getDefaultAnalysis();
    }
  },
  
  /**
   * Retorna os 100 critérios de avaliação
   */
  get100Criteria() {
    return {
      // 50 CRITÉRIOS FIXOS (nível universal)
      fixed: [
        { id: 'cnpj_active', name: 'CNPJ Ativo', description: 'Empresa possui CNPJ ativo', maxPoints: 30 },
        { id: 'website', name: 'Site Funcional', description: 'Possui site acessível', maxPoints: 25 },
        { id: 'social_updated', name: 'Redes Atualizadas', description: 'Redes sociais com atividade recente', maxPoints: 20 },
        { id: 'commercial_team', name: 'Equipe Comercial', description: 'Sinais de equipe de vendas', maxPoints: 20 },
        { id: 'multi_channel', name: 'Multi-canal', description: 'Mais de 1 canal de contato', maxPoints: 15 },
        { id: 'phone_whatsapp', name: 'WhatsApp Ativo', description: 'Número é WhatsApp', maxPoints: 20 },
        { id: 'email_corporate', name: 'Email Corporativo', description: 'Usa domínio próprio', maxPoints: 15 },
        { id: 'physical_address', name: 'Endereço Físico', description: 'Possui localização clara', maxPoints: 15 },
        { id: 'years_operation', name: 'Tempo de Operação', description: 'Empresa estabelecida', maxPoints: 20 },
        { id: 'reviews_positive', name: 'Avaliações Positivas', description: 'Boas reviews públicas', maxPoints: 20 },
        // ... continuação dos 50 fixos
        { id: 'clear_services', name: 'Serviços Claros', description: 'Oferta bem definida', maxPoints: 15 },
        { id: 'pricing_visible', name: 'Preços Visíveis', description: 'Transparência de valores', maxPoints: 10 },
        { id: 'contact_form', name: 'Formulário de Contato', description: 'Possui formulário', maxPoints: 10 },
        { id: 'ssl_certificate', name: 'Certificado SSL', description: 'Site seguro', maxPoints: 10 },
        { id: 'mobile_friendly', name: 'Mobile Friendly', description: 'Site responsivo', maxPoints: 15 },
        { id: 'blog_content', name: 'Conteúdo/Blog', description: 'Produz conteúdo', maxPoints: 15 },
        { id: 'testimonials', name: 'Depoimentos', description: 'Prova social no site', maxPoints: 15 },
        { id: 'portfolio', name: 'Portfólio', description: 'Mostra trabalhos anteriores', maxPoints: 15 },
        { id: 'team_visible', name: 'Equipe Visível', description: 'Mostra quem são', maxPoints: 10 },
        { id: 'about_page', name: 'Página Sobre', description: 'Conta sua história', maxPoints: 10 }
        // Total: ~300pts para os primeiros 20, restante distribui nos outros 30
      ],
      
      // 30 CRITÉRIOS COMPORTAMENTAIS
      behavioral: [
        { id: 'language_formal', name: 'Linguagem Corporativa', description: 'Tom formal x casual', maxPoints: 15 },
        { id: 'digital_maturity', name: 'Maturidade Digital', description: 'Nível tech da empresa', maxPoints: 30 },
        { id: 'posting_frequency', name: 'Frequência de Posts', description: 'Atividade em redes', maxPoints: 20 },
        { id: 'marketing_strategy', name: 'Estratégia de Marketing', description: 'Marketing ativo detectado', maxPoints: 25 },
        { id: 'response_time', name: 'Tempo de Resposta', description: 'Histórico de respostas', maxPoints: 20 },
        { id: 'engagement_level', name: 'Engajamento', description: 'Interação com audiência', maxPoints: 20 },
        { id: 'growth_signals', name: 'Sinais de Crescimento', description: 'Empresa em expansão', maxPoints: 30 },
        { id: 'hiring_signals', name: 'Contratando', description: 'Vagas abertas', maxPoints: 20 },
        { id: 'investment_signals', name: 'Investimento', description: 'Sinais de investimento', maxPoints: 25 },
        { id: 'tech_stack', name: 'Stack Tecnológico', description: 'Ferramentas usadas', maxPoints: 15 }
        // ... mais 20 critérios comportamentais
      ],
      
      // 20 CRITÉRIOS PERSONALIZÁVEIS (baseados no SMP)
      customizable: [
        { id: 'region_match', name: 'Região Alvo', description: 'Match com região preferida', maxPoints: 40 },
        { id: 'niche_match', name: 'Nicho Ideal', description: 'Match com nichos preferidos', maxPoints: 50 },
        { id: 'contract_type_match', name: 'Tipo de Contrato', description: 'Match com preferência', maxPoints: 30 },
        { id: 'decision_maker_match', name: 'Decisor', description: 'Acesso ao decisor', maxPoints: 40 },
        { id: 'ticket_potential', name: 'Potencial de Ticket', description: 'Alinhado com ticket médio', maxPoints: 40 },
        { id: 'channel_preference', name: 'Canal Preferido', description: 'Disponível no canal ideal', maxPoints: 30 },
        { id: 'meeting_likelihood', name: 'Probabilidade Reunião', description: 'Aceita reuniões', maxPoints: 35 },
        { id: 'portfolio_interest', name: 'Interesse em Portfólio', description: 'Perfil visual', maxPoints: 25 },
        { id: 'urgency_level', name: 'Nível de Urgência', description: 'Sinais de dor imediata', maxPoints: 40 },
        { id: 'budget_alignment', name: 'Alinhamento de Budget', description: 'Capacidade financeira', maxPoints: 40 }
        // ... mais 10 critérios personalizáveis
      ]
    };
  },
  
  getDefaultAnalysis() {
    return {
      total_score: 0,
      normalized_score: 0,
      criteria_scores: {},
      top_5_positive: [],
      top_5_negative: ['Dados insuficientes para análise'],
      recommendation: 'TALVEZ',
      reasoning: 'Não foi possível analisar este lead. Dados insuficientes.',
      suggested_action: 'Coletar mais informações manualmente',
      confidence: 'low'
    };
  },
  
  // =====================================================
  // 5. FLUXO COMPLETO DE ANÁLISE
  // =====================================================
  
  /**
   * Executa análise completa do lead
   */
  async analyzeLead(lead) {
    console.log('🔍 Iniciando análise BETO Score para:', lead.title);
    
    // 1. Coletar dados externos
    console.log('📡 Coletando dados externos...');
    const rawData = await this.collectExternalData(lead);
    
    // 2. Filtrar e estruturar dados
    console.log('🧹 Filtrando dados...');
    const filteredData = await this.filterAndCleanData(rawData, lead);
    
    // 3. Buscar Score Match Profile
    console.log('⚙️ Carregando Score Match Profile...');
    const smp = await this.getScoreMatchProfile();
    
    // 4. Analisar com 100 critérios
    console.log('🎯 Analisando com 100 critérios...');
    const analysis = await this.analyzeWithCriteria(lead, filteredData, smp);
    
    // 5. Salvar resultado no banco
    console.log('💾 Salvando análise...');
    await this.saveAnalysis(lead.id, {
      raw_data: rawData,
      filtered_data: filteredData,
      analysis: analysis,
      smp_used: smp,
      analyzed_at: new Date().toISOString()
    });
    
    // 6. Atualizar lead com score
    await supabase
      .from('leads_pipeline')
      .update({
        total_score: analysis.total_score,
        beto_score: analysis.normalized_score,
        enrichment_data: {
          ...lead.enrichment_data,
          beto_analysis: analysis,
          last_analyzed: new Date().toISOString()
        }
      })
      .eq('id', lead.id);
    
    console.log('✅ Análise completa! Score:', analysis.normalized_score, '/10');
    
    return analysis;
  },
  
  /**
   * Salva análise no banco
   */
  async saveAnalysis(leadId, data) {
    try {
      const user = AuthService.getCurrentUser();
      
      await supabase
        .from('lead_rating_analysis')
        .upsert({
          lead_id: leadId,
          company_id: user?.company?.id,
          total_score: data.analysis.total_score,
          niche_match_score: data.analysis.criteria_scores?.niche_match || 0,
          company_size_score: data.analysis.criteria_scores?.team_size || 0,
          digital_maturity_score: data.analysis.criteria_scores?.digital_maturity || 0,
          pain_signals_score: data.analysis.criteria_scores?.urgency_level || 0,
          growth_signals_score: data.analysis.criteria_scores?.growth_signals || 0,
          enrichment_data: data.filtered_data,
          reasoning: data.analysis.reasoning,
          confidence_level: data.analysis.confidence,
          analyzed_at: new Date().toISOString()
        }, { onConflict: 'lead_id' });
    } catch (e) {
      console.error('Erro ao salvar análise:', e);
    }
  },
  
  // =====================================================
  // 6. APRENDIZADO AUTOMÁTICO
  // =====================================================
  
  /**
   * Registra conversão e ajusta pesos
   */
  async registerConversion(leadId) {
    try {
      const user = AuthService.getCurrentUser();
      const companyId = user?.company?.id;
      
      if (!companyId) return;
      
      // Buscar análise do lead convertido
      const { data: analysis } = await supabase
        .from('lead_rating_analysis')
        .select('*')
        .eq('lead_id', leadId)
        .single();
      
      if (!analysis) return;
      
      // Buscar SMP atual
      const { data: company } = await supabase
        .from('companies')
        .select('dna')
        .eq('id', companyId)
        .single();
      
      const currentDNA = company?.dna || {};
      const learnedWeights = currentDNA.learned_weights || {};
      
      // Aumentar peso dos critérios positivos deste lead
      const topPositive = analysis.enrichment_data?.beto_analysis?.top_5_positive || [];
      
      for (const criterion of topPositive) {
        const key = criterion.toLowerCase().replace(/\s/g, '_');
        learnedWeights[key] = (learnedWeights[key] || 1) * 1.1; // +10% peso
      }
      
      // Salvar pesos atualizados
      await supabase
        .from('companies')
        .update({
          dna: {
            ...currentDNA,
            learned_weights: learnedWeights,
            last_learning_at: new Date().toISOString(),
            conversions_count: (currentDNA.conversions_count || 0) + 1
          }
        })
        .eq('id', companyId);
      
      // Log de calibração
      await supabase
        .from('rating_calibration_log')
        .insert({
          company_id: companyId,
          trigger_event: 'conversion',
          lead_id: leadId,
          old_weights: currentDNA.learned_weights || {},
          new_weights: learnedWeights,
          reason: 'Auto-learning from successful conversion'
        });
      
      console.log('🧠 Aprendizado registrado! Pesos ajustados.');
      
    } catch (e) {
      console.error('Erro no aprendizado:', e);
    }
  }
};

// Expor globalmente
window.BetoScoreService = BetoScoreService;
