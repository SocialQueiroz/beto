// =====================================================
// APIFY SERVICE - Prospecção de Leads
// Usa Google Maps Email Extractor para encontrar leads
// =====================================================

import { CONFIG } from '../lib/config.js';

export class ApifyService {
  
  /**
   * Inicia uma tarefa de prospecção no Apify
   * @param {Object} searchParams - Parâmetros de busca
   * @param {string} searchParams.query - Termo de busca (ex: "restaurantes em São Paulo")
   * @param {number} searchParams.maxResults - Máximo de resultados (padrão: 20)
   * @param {string} searchParams.language - Idioma (padrão: "pt")
   * @returns {Promise<string>} - ID da execução
   */
  static async startProspecting(searchParams) {
    const { query, maxResults = 20, language = 'pt' } = searchParams;
    
    const payload = {
      searchStringsArray: [query],
      maxCrawledPlacesPerSearch: maxResults,
      language,
      deeperCityScrape: false,
      scrapeDirectories: false,
      scrapeReviewerInsights: false
    };
    
    try {
      const response = await fetch(
        `${CONFIG.apify.baseUrl}/acts/${CONFIG.apify.actorId}/runs?token=${CONFIG.apify.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Erro ao iniciar prospecção');
      }
      
      const data = await response.json();
      return data.data.id; // ID da execução
    } catch (error) {
      console.error('Erro ao iniciar prospecção:', error);
      throw error;
    }
  }
  
  /**
   * Verifica o status de uma execução
   * @param {string} runId - ID da execução
   * @returns {Promise<Object>} - Status da execução
   */
  static async getRunStatus(runId) {
    try {
      const response = await fetch(
        `${CONFIG.apify.baseUrl}/actor-runs/${runId}?token=${CONFIG.apify.apiKey}`
      );
      
      if (!response.ok) {
        throw new Error('Erro ao verificar status');
      }
      
      const data = await response.json();
      return {
        status: data.data.status, // READY, RUNNING, SUCCEEDED, FAILED
        itemsCount: data.data.stats?.itemCount || 0
      };
    } catch (error) {
      console.error('Erro ao verificar status:', error);
      throw error;
    }
  }
  
  /**
   * Obtém os resultados de uma execução
   * @param {string} runId - ID da execução
   * @returns {Promise<Array>} - Lista de leads encontrados
   */
  static async getResults(runId) {
    try {
      const response = await fetch(
        `${CONFIG.apify.baseUrl}/actor-runs/${runId}/dataset/items?token=${CONFIG.apify.apiKey}`
      );
      
      if (!response.ok) {
        throw new Error('Erro ao obter resultados');
      }
      
      const results = await response.json();
      
      // Mapear resultados para formato de leads
      return results.map(item => ({
        name: item.title || 'Sem nome',
        company: item.title || null,
        phone: this.cleanPhone(item.phone),
        email: item.email || null,
        website: item.website || null,
        address: item.address || null,
        city: item.city || null,
        rating: item.totalScore || null,
        reviewsCount: item.reviewsCount || null,
        category: item.categoryName || null,
        origin: 'PROSPECÇÃO',
        notes: `Prospecção Apify - ${item.categoryName || 'Google Maps'}\nAvaliação: ${item.totalScore || 'N/A'} (${item.reviewsCount || 0} avaliações)`
      }));
    } catch (error) {
      console.error('Erro ao obter resultados:', error);
      throw error;
    }
  }
  
  /**
   * Limpa e formata número de telefone
   */
  static cleanPhone(phone) {
    if (!phone) return null;
    // Remove tudo que não é número
    return phone.replace(/\D/g, '');
  }
  
  /**
   * Pipeline completo: busca e aguarda resultados
   * @param {Object} searchParams - Parâmetros de busca
   * @param {Function} onProgress - Callback de progresso
   * @returns {Promise<Array>} - Lista de leads
   */
  static async prospectLeads(searchParams, onProgress) {
    try {
      // 1. Iniciar prospecção
      onProgress?.({ stage: 'starting', message: 'Iniciando prospecção...' });
      const runId = await this.startProspecting(searchParams);
      
      // 2. Aguardar conclusão
      onProgress?.({ stage: 'running', message: 'Buscando leads...', runId });
      
      let status;
      do {
        await new Promise(resolve => setTimeout(resolve, 3000)); // Aguardar 3s
        status = await this.getRunStatus(runId);
        
        onProgress?.({ 
          stage: 'running', 
          message: `Processando... ${status.itemsCount} leads encontrados`, 
          count: status.itemsCount 
        });
        
      } while (status.status === 'RUNNING' || status.status === 'READY');
      
      // 3. Verificar sucesso
      if (status.status !== 'SUCCEEDED') {
        throw new Error('Falha na prospecção');
      }
      
      // 4. Obter resultados
      onProgress?.({ stage: 'fetching', message: 'Obtendo resultados...' });
      const leads = await this.getResults(runId);
      
      onProgress?.({ stage: 'completed', message: 'Concluído!', leads });
      return leads;
      
    } catch (error) {
      onProgress?.({ stage: 'error', message: error.message });
      throw error;
    }
  }
}
