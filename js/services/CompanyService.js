// =====================================================
// BETO V1.3 - SERVIÇO DE EMPRESA
// Gerencia dados da empresa atual
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from './AuthService.js';

export const CompanyService = {
  _cache: null,
  _cacheExpiry: null,
  
  // Limpar cache
  clearCache() {
    this._cache = null;
    this._cacheExpiry = null;
  },
  
  // Pegar empresa atual
  async getCurrentCompany() {
    // Cache de 5 minutos
    if (this._cache && this._cacheExpiry && Date.now() < this._cacheExpiry) {
      return this._cache;
    }
    
    const user = AuthService.getCurrentUser();
    if (!user || !user.company_id) {
      return null;
    }
    
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('id', user.company_id)
        .single();
      
      if (error) throw error;
      
      this._cache = data;
      this._cacheExpiry = Date.now() + (5 * 60 * 1000);
      
      return data;
    } catch (error) {
      console.error('Error fetching company:', error);
      return null;
    }
  },
  
  // Pegar ID da empresa atual
  async getCurrentCompanyId() {
    const user = AuthService.getCurrentUser();
    return user?.company_id || null;
  },
  
  // Atualizar configurações da empresa
  async updateSettings(settings) {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) throw new Error('Empresa não encontrada');
    
    const { data, error } = await supabase
      .from('companies')
      .update({ 
        settings: settings,
        updated_at: new Date().toISOString()
      })
      .eq('id', companyId)
      .select()
      .single();
    
    if (error) throw error;
    
    // Atualizar cache
    this._cache = data;
    
    return data;
  },
  
  // Pegar configuração específica
  async getSetting(key, defaultValue = null) {
    const company = await this.getCurrentCompany();
    if (!company || !company.settings) return defaultValue;
    
    return company.settings[key] ?? defaultValue;
  },
  
  // Atualizar uma configuração específica
  async setSetting(key, value) {
    const company = await this.getCurrentCompany();
    if (!company) throw new Error('Empresa não encontrada');
    
    const newSettings = {
      ...(company.settings || {}),
      [key]: value
    };
    
    return await this.updateSettings(newSettings);
  },
  
  // Pegar DNA da empresa (configuração da entrevista)
  async getCompanyDNA() {
    const company = await this.getCurrentCompany();
    return company?.dna || {};
  },
  
  // Salvar DNA da empresa
  async saveCompanyDNA(dna) {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) throw new Error('Empresa não encontrada');
    
    const { data, error } = await supabase
      .from('companies')
      .update({ 
        dna: dna,
        updated_at: new Date().toISOString()
      })
      .eq('id', companyId)
      .select()
      .single();
    
    if (error) throw error;
    
    this._cache = data;
    return data;
  },
  
  // Pegar integrações da empresa
  async getIntegrations() {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) return [];
    
    const { data, error } = await supabase
      .from('company_integrations')
      .select('*')
      .eq('company_id', companyId);
    
    if (error) throw error;
    
    return data || [];
  },
  
  // Pegar integração específica
  async getIntegration(type) {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) return null;
    
    const { data, error } = await supabase
      .from('company_integrations')
      .select('*')
      .eq('company_id', companyId)
      .eq('integration_type', type)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    
    return data;
  },
  
  // Salvar/atualizar integração
  async saveIntegration(type, config) {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) throw new Error('Empresa não encontrada');
    
    const { data, error } = await supabase
      .from('company_integrations')
      .upsert({
        company_id: companyId,
        integration_type: type,
        config: config,
        is_active: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'company_id,integration_type'
      })
      .select()
      .single();
    
    if (error) throw error;
    
    return data;
  },
  
  // Deletar integração
  async deleteIntegration(type) {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) throw new Error('Empresa não encontrada');
    
    const { error } = await supabase
      .from('company_integrations')
      .delete()
      .eq('company_id', companyId)
      .eq('integration_type', type);
    
    if (error) throw error;
    
    return true;
  },
  
  // Verificar se empresa está ativa
  async isCompanyActive() {
    const company = await this.getCurrentCompany();
    return company?.is_active === true && !company?.is_deleted;
  },
  
  // Pegar membros da equipe
  async getTeamMembers() {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) return [];
    
    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: true });
    
    if (error) throw error;
    
    return data || [];
  },
  
  // Contar recursos atuais
  async countResources() {
    const companyId = await this.getCurrentCompanyId();
    if (!companyId) return { leads: 0, users: 0, pipelines: 0 };
    
    const [leadsResult, usersResult, pipelinesResult] = await Promise.allSettled([
      supabase.from('leads_pipeline').select('id', { count: 'exact', head: true }).eq('company_id', companyId),
      supabase.from('team_members').select('id', { count: 'exact', head: true }).eq('company_id', companyId),
      supabase.from('pipelines').select('id', { count: 'exact', head: true }).eq('company_id', companyId)
    ]);
    
    return {
      leads: leadsResult.status === 'fulfilled' ? (leadsResult.value?.count || 0) : 0,
      users: usersResult.status === 'fulfilled' ? (usersResult.value?.count || 0) : 0,
      pipelines: pipelinesResult.status === 'fulfilled' ? (pipelinesResult.value?.count || 0) : 0
    };
  }

};

// Expor globalmente
window.CompanyService = CompanyService;
