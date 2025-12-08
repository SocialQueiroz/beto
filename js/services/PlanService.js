// =====================================================
// BETO V1.3 - SERVIÇO DE PLANOS
// Gerencia verificação de features e limites
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from './AuthService.js';
import { PLAN_FEATURES, FEATURE_LABELS, getMinimumPlanFor } from '../config/plans.js';

export const PlanService = {
  _companyCache: null,
  _cacheExpiry: null,
  
  // Limpar cache
  clearCache() {
    this._companyCache = null;
    this._cacheExpiry = null;
  },
  
  // Pegar empresa atual do usuário
  async getCurrentCompany() {
    // Usar cache se válido (5 minutos)
    if (this._companyCache && this._cacheExpiry && Date.now() < this._cacheExpiry) {
      return this._companyCache;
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
      
      this._companyCache = data;
      this._cacheExpiry = Date.now() + (5 * 60 * 1000); // 5 minutos
      
      return data;
    } catch (error) {
      console.error('Error fetching company:', error);
      return null;
    }
  },
  
  // Pegar plano atual
  async getCurrentPlan() {
    const company = await this.getCurrentCompany();
    return company?.plan || 'basic';
  },
  
  // Pegar configurações do plano atual
  async getPlanFeatures() {
    const plan = await this.getCurrentPlan();
    return PLAN_FEATURES[plan] || PLAN_FEATURES.basic;
  },
  
  // Verificar se feature está disponível
  async hasFeature(featureName) {
    const plan = await this.getCurrentPlan();
    const planConfig = PLAN_FEATURES[plan];
    
    if (!planConfig) return false;
    
    return planConfig.features[featureName] === true;
  },
  
  // Verificar feature de forma síncrona (usar com cuidado)
  hasFeatureSync(featureName) {
    const user = AuthService.getCurrentUser();
    if (!user) return false;
    
    // Se temos cache, usar
    if (this._companyCache) {
      const plan = this._companyCache.plan || 'basic';
      return PLAN_FEATURES[plan]?.features[featureName] === true;
    }
    
    // Fallback: assumir basic
    return PLAN_FEATURES.basic.features[featureName] === true;
  },
  
  // Pegar limite de um recurso
  async getLimit(limitName) {
    const plan = await this.getCurrentPlan();
    const planConfig = PLAN_FEATURES[plan];
    
    if (!planConfig) return 0;
    
    return planConfig.limits[limitName] || 0;
  },
  
  // Verificar se atingiu limite
  async isAtLimit(resourceType, currentCount) {
    const limit = await this.getLimit(resourceType);
    
    // -1 significa ilimitado
    if (limit === -1) return false;
    
    return currentCount >= limit;
  },
  
  // Verificar quantos recursos ainda podem ser criados
  async getRemainingQuota(resourceType, currentCount) {
    const limit = await this.getLimit(resourceType);
    
    if (limit === -1) return Infinity;
    
    return Math.max(0, limit - currentCount);
  },
  
  // Mostrar modal de upgrade
  showUpgradeModal(featureName, requiredPlan = null) {
    const minPlan = requiredPlan || getMinimumPlanFor(featureName);
    const planInfo = PLAN_FEATURES[minPlan];
    const featureLabel = FEATURE_LABELS[featureName] || featureName;
    
    // Remover modal existente se houver
    const existing = document.querySelector('.upgrade-modal');
    if (existing) existing.remove();
    
    const modal = document.createElement('div');
    modal.className = 'modal upgrade-modal';
    modal.style.display = 'flex';
    
    // Top features do plano
    const topFeatures = this.getTopFeaturesForPlan(minPlan);
    
    modal.innerHTML = `
      <div class="modal-content glass-card upgrade-content">
        <button class="modal-close" onclick="this.closest('.modal').remove()">
          <i data-lucide="x"></i>
        </button>
        
        <div class="upgrade-header">
          <div class="upgrade-icon">🔒</div>
          <h3>Funcionalidade Premium</h3>
        </div>
        
        <p class="upgrade-feature-name">
          <strong>${featureLabel}</strong> está disponível a partir do plano
        </p>
        
        <div class="plan-badge-large" style="background: ${planInfo.color}">
          <span class="plan-icon">${planInfo.icon}</span>
          <span class="plan-name">${planInfo.name}</span>
        </div>
        
        <div class="upgrade-benefits">
          <h4>Com o ${planInfo.name} você também terá:</h4>
          <ul>
            ${topFeatures.map(f => `<li><span class="check">✅</span> ${f}</li>`).join('')}
          </ul>
        </div>
        
        <div class="upgrade-price">
          <span class="currency">R$</span>
          <span class="price">${planInfo.price}</span>
          <span class="period">/mês</span>
        </div>
        
        <div class="upgrade-actions">
          <button class="btn-primary btn-block" onclick="PlanService.redirectToUpgrade('${minPlan}')">
            <i data-lucide="zap"></i>
            Fazer Upgrade Agora
          </button>
          <button class="btn-secondary btn-block" onclick="this.closest('.modal').remove()">
            Talvez depois
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Re-criar ícones Lucide
    if (window.lucide) {
      window.lucide.createIcons();
    }
  },
  
  // Mostrar indicador de limite
  showLimitWarning(resourceType, currentCount, limit) {
    const percentage = (currentCount / limit) * 100;
    const isNearLimit = percentage >= 80;
    const isAtLimit = percentage >= 100;
    
    if (!isNearLimit) return '';
    
    const planInfo = PLAN_FEATURES[getMinimumPlanFor(`${resourceType}_limit`)];
    
    return `
      <div class="limit-indicator ${isNearLimit ? 'warning' : ''} ${isAtLimit ? 'danger' : ''}">
        <span class="limit-text">
          ${currentCount} / ${limit === -1 ? '∞' : limit} ${resourceType}
        </span>
        <div class="limit-bar">
          <div class="limit-fill" style="width: ${Math.min(percentage, 100)}%"></div>
        </div>
        ${isAtLimit ? `
          <button class="btn-sm btn-upgrade" onclick="PlanService.showUpgradeModal('${resourceType}')">
            Aumentar limite
          </button>
        ` : ''}
      </div>
    `;
  },
  
  // Obter top features de um plano
  getTopFeaturesForPlan(planName) {
    const features = [];
    const planConfig = PLAN_FEATURES[planName];
    
    // Features mais importantes por plano
    const highlights = {
      growth: ['leads_export', 'whatsapp_integrated', 'contracts', 'analytics_advanced', 'auto_temperature'],
      pro: ['beto_enrichment', 'beto_rating_1000', 'auto_followup', 'top15_campaign', 'finance', 'custom_roles'],
      enterprise: ['api_access', 'custom_branding', 'dedicated_instance', 'account_manager']
    };
    
    const planHighlights = highlights[planName] || [];
    
    for (const feature of planHighlights) {
      if (planConfig.features[feature]) {
        features.push(FEATURE_LABELS[feature] || feature);
      }
    }
    
    return features.slice(0, 5);
  },
  
  // Redirecionar para página de upgrade
  redirectToUpgrade(plan) {
    // Por enquanto, fecha o modal e mostra alert
    // TODO: Implementar página de pagamento com Asaas
    document.querySelector('.upgrade-modal')?.remove();
    
    alert(`🚀 Upgrade para ${PLAN_FEATURES[plan].name}!\n\nEm breve você poderá fazer upgrade diretamente pelo sistema.\n\nPor enquanto, entre em contato conosco para fazer o upgrade.`);
    
    // Futuramente:
    // window.location.href = `#/upgrade/${plan}`;
  },
  
  // Wrapper para proteger features
  async requireFeature(featureName, callback) {
    const hasAccess = await this.hasFeature(featureName);
    
    if (!hasAccess) {
      this.showUpgradeModal(featureName);
      return false;
    }
    
    return callback();
  },
  
  // Verificar limite antes de ação
  async checkLimitBeforeAction(resourceType, currentCount, callback) {
    const isAtLimit = await this.isAtLimit(resourceType, currentCount);
    
    if (isAtLimit) {
      this.showUpgradeModal(`${resourceType}_limit`);
      return false;
    }
    
    return callback();
  }
};

// Expor globalmente para uso em onclick
window.PlanService = PlanService;
