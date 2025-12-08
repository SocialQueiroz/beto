// =====================================================
// BETO - FEATURE GATE
// Componente para bloquear features por plano
// =====================================================

import { PLANS } from '../config/plans.js';

// Mapeamento de features por plano
const PLAN_FEATURES = {
  basic: {
    max_leads: 100,
    max_users: 2,
    has_whatsapp: false,
    has_campaigns: false,
    has_ai_analysis: false,
    has_reports: false,
    has_api: false
  },
  growth: {
    max_leads: 500,
    max_users: 5,
    has_whatsapp: true,
    has_campaigns: true,
    has_ai_analysis: false,
    has_reports: true,
    has_api: false
  },
  pro: {
    max_leads: 2000,
    max_users: 15,
    has_whatsapp: true,
    has_campaigns: true,
    has_ai_analysis: true,
    has_reports: true,
    has_api: true
  },
  enterprise: {
    max_leads: -1, // ilimitado
    max_users: -1,
    has_whatsapp: true,
    has_campaigns: true,
    has_ai_analysis: true,
    has_reports: true,
    has_api: true
  }
};

export function getCurrentPlan() {
  const user = JSON.parse(localStorage.getItem('beto_user') || '{}');
  return user.company?.plan || 'basic';
}

export function getPlanFeatures(plan = null) {
  const currentPlan = plan || getCurrentPlan();
  return PLAN_FEATURES[currentPlan] || PLAN_FEATURES.basic;
}

export function hasFeature(featureName) {
  const features = getPlanFeatures();
  return features[featureName] === true || features[featureName] === -1;
}

export function checkLimit(limitName, currentValue) {
  const features = getPlanFeatures();
  const limit = features[limitName];
  
  if (limit === -1) return { allowed: true, remaining: 'Ilimitado' };
  
  return {
    allowed: currentValue < limit,
    remaining: Math.max(0, limit - currentValue),
    limit
  };
}

export function renderUpgradeModal(featureName) {
  const plan = getCurrentPlan();
  const nextPlan = plan === 'basic' ? 'Growth' : plan === 'growth' ? 'Pro' : 'Enterprise';
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'upgrade-modal';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 500px;">
      <div class="modal-header">
        <h2 style="color: var(--text-primary); margin: 0;">🚀 Upgrade Necessário</h2>
        <button class="modal-close-btn" onclick="document.getElementById('upgrade-modal').remove()">
          <i data-lucide="x" style="width: 24px; height: 24px;"></i>
        </button>
      </div>
      <div class="modal-content" style="text-align: center;">
        <div style="font-size: 4rem; margin-bottom: 1rem;">🔒</div>
        <h3 style="color: var(--text-primary); margin-bottom: 1rem;">Esta funcionalidade não está disponível no seu plano</h3>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">
          Faça upgrade para o plano <strong style="color: var(--accent-primary);">${nextPlan}</strong> para desbloquear esta e outras funcionalidades incríveis!
        </p>
        <div style="display: flex; gap: 1rem; justify-content: center;">
          <button class="btn-secondary" onclick="document.getElementById('upgrade-modal').remove()">Depois</button>
          <button class="btn-primary" onclick="window.location.href='mailto:contato@beto.ai?subject=Upgrade de Plano'">
            <i data-lucide="zap" style="width: 16px; height: 16px;"></i>
            Falar com Vendas
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();
}

// Decorator para proteger funções
export function requireFeature(featureName) {
  return function(target, key, descriptor) {
    const original = descriptor.value;
    descriptor.value = function(...args) {
      if (!hasFeature(featureName)) {
        renderUpgradeModal(featureName);
        return;
      }
      return original.apply(this, args);
    };
    return descriptor;
  };
}

// Função global para verificar e bloquear
window.FeatureGate = {
  check(featureName) {
    if (!hasFeature(featureName)) {
      renderUpgradeModal(featureName);
      return false;
    }
    return true;
  },
  
  hasFeature,
  checkLimit,
  getCurrentPlan,
  getPlanFeatures
};
