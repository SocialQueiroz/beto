// =====================================================
// BETO V1.3 - CONFIGURAÇÃO DE PLANOS
// =====================================================

export const PLAN_FEATURES = {
  basic: {
    name: 'Basic',
    price: 47,
    color: '#6b7280',
    icon: '🌱',
    description: 'Para começar a organizar seus leads',
    limits: {
      leads: 100,
      users: 1,
      pipelines: 1,
      storage_mb: 100,
      message_templates: 3
    },
    features: {
      // LEADS
      leads_list: true,
      leads_import_csv: true,
      leads_export: false,
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: false,
      
      // PIPELINE
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: false,
      
      // BETO AI
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: false,
      beto_enrichment: false,
      beto_rating_1000: false,
      
      // AUTOMAÇÃO
      auto_temperature: false,
      auto_followup: false,
      top15_campaign: false,
      optimal_timing: false,
      
      // MENSAGENS
      whatsapp_manual: true,
      whatsapp_integrated: false,
      
      // ANALYTICS
      analytics_basic: true,
      analytics_advanced: false,
      reports_export: false,
      
      // MÓDULOS
      contracts: false,
      finance: false,
      calendar: true,
      tasks: true,
      
      // EQUIPE
      team: false,
      custom_roles: false,
      
      // EXTRAS
      api_access: false,
      custom_branding: false,
      priority_support: false,
      auto_backup: false
    }
  },
  
  growth: {
    name: 'Growth',
    price: 147,
    color: '#3b82f6',
    icon: '🚀',
    description: 'Para empresas em crescimento',
    limits: {
      leads: 500,
      users: 3,
      pipelines: 3,
      storage_mb: 500,
      message_templates: 10
    },
    features: {
      // LEADS
      leads_list: true,
      leads_import_csv: true,
      leads_export: true,
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: true,
      
      // PIPELINE
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: true,
      
      // BETO AI
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: true,
      beto_enrichment: false,
      beto_rating_1000: false,
      
      // AUTOMAÇÃO
      auto_temperature: true,
      auto_followup: false,
      top15_campaign: false,
      optimal_timing: false,
      
      // MENSAGENS
      whatsapp_manual: true,
      whatsapp_integrated: true,
      
      // ANALYTICS
      analytics_basic: true,
      analytics_advanced: true,
      reports_export: false,
      
      // MÓDULOS
      contracts: true,
      finance: false,
      calendar: true,
      tasks: true,
      
      // EQUIPE
      team: true,
      custom_roles: false,
      
      // EXTRAS
      api_access: false,
      custom_branding: false,
      priority_support: false,
      auto_backup: false
    }
  },
  
  pro: {
    name: 'Pro',
    price: 297,
    color: '#8b5cf6',
    icon: '⚡',
    description: 'Para equipes de vendas avançadas',
    limits: {
      leads: 2000,
      users: 10,
      pipelines: 10,
      storage_mb: 2000,
      message_templates: 50
    },
    features: {
      // LEADS
      leads_list: true,
      leads_import_csv: true,
      leads_export: true,
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: true,
      
      // PIPELINE
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: true,
      
      // BETO AI
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: true,
      beto_enrichment: true,
      beto_rating_1000: true,
      
      // AUTOMAÇÃO
      auto_temperature: true,
      auto_followup: true,
      top15_campaign: true,
      optimal_timing: true,
      
      // MENSAGENS
      whatsapp_manual: true,
      whatsapp_integrated: true,
      
      // ANALYTICS
      analytics_basic: true,
      analytics_advanced: true,
      reports_export: true,
      
      // MÓDULOS
      contracts: true,
      finance: true,
      calendar: true,
      tasks: true,
      
      // EQUIPE
      team: true,
      custom_roles: true,
      
      // EXTRAS
      api_access: false,
      custom_branding: false,
      priority_support: true,
      auto_backup: true
    }
  },
  
  enterprise: {
    name: 'Enterprise',
    price: 597,
    color: '#f59e0b',
    icon: '👑',
    description: 'Acesso total a todas as funcionalidades',
    limits: {
      leads: -1, // Ilimitado
      users: -1,
      pipelines: -1,
      storage_mb: 10000,
      message_templates: -1
    },
    features: {
      // TUDO LIBERADO
      leads_list: true,
      leads_import_csv: true,
      leads_export: true,
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: true,
      
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: true,
      
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: true,
      beto_enrichment: true,
      beto_rating_1000: true,
      
      auto_temperature: true,
      auto_followup: true,
      top15_campaign: true,
      optimal_timing: true,
      
      whatsapp_manual: true,
      whatsapp_integrated: true,
      
      analytics_basic: true,
      analytics_advanced: true,
      reports_export: true,
      
      contracts: true,
      finance: true,
      calendar: true,
      tasks: true,
      
      team: true,
      custom_roles: true,
      
      api_access: true,
      custom_branding: true,
      priority_support: true,
      auto_backup: true,
      
      // EXCLUSIVO ENTERPRISE
      dedicated_instance: true,
      sla_guarantee: true,
      custom_integrations: true,
      onboarding_call: true,
      account_manager: true
    }
  }
};

// Labels para features
export const FEATURE_LABELS = {
  leads_list: 'Lista de Leads',
  leads_import_csv: 'Importar CSV',
  leads_export: 'Exportar Dados',
  leads_sorting: 'Ordenação',
  leads_filters_basic: 'Filtros Básicos',
  leads_filters_advanced: 'Filtros Avançados',
  pipeline_view: 'Visualizar Pipeline',
  pipeline_drag_drop: 'Arrastar e Soltar',
  pipeline_custom: 'Pipelines Customizados',
  beto_chat: 'Chat com BETO',
  beto_basic_questions: 'Perguntas Básicas',
  beto_advanced_analysis: 'Análise Avançada',
  beto_enrichment: 'Enriquecimento de Dados',
  beto_rating_1000: 'Rating 0-1000',
  auto_temperature: 'Temperatura Automática',
  auto_followup: 'Follow-up Automático',
  top15_campaign: 'Campanha Top 15',
  optimal_timing: 'Horário Inteligente',
  whatsapp_manual: 'WhatsApp Web',
  whatsapp_integrated: 'WhatsApp Integrado',
  analytics_basic: 'Analytics Básico',
  analytics_advanced: 'Analytics Avançado',
  reports_export: 'Exportar Relatórios',
  contracts: 'Módulo de Contratos',
  finance: 'Módulo Financeiro',
  calendar: 'Calendário',
  tasks: 'Tarefas',
  team: 'Gerenciar Equipe',
  custom_roles: 'Cargos Personalizados',
  api_access: 'Acesso à API',
  custom_branding: 'Marca Própria',
  priority_support: 'Suporte Prioritário',
  auto_backup: 'Backup Automático'
};

// Encontrar plano mínimo para uma feature
export function getMinimumPlanFor(featureName) {
  const plans = ['basic', 'growth', 'pro', 'enterprise'];
  
  for (const plan of plans) {
    if (PLAN_FEATURES[plan].features[featureName]) {
      return plan;
    }
  }
  
  return 'enterprise';
}

// Comparar planos
export function comparePlans(planA, planB) {
  const order = { basic: 0, growth: 1, pro: 2, enterprise: 3 };
  return order[planA] - order[planB];
}

// Verificar se plano A é maior ou igual a plano B
export function isPlanAtLeast(currentPlan, requiredPlan) {
  return comparePlans(currentPlan, requiredPlan) >= 0;
}
