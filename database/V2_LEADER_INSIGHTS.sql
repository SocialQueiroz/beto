-- =====================================================
-- V2: SISTEMA DE INSIGHTS PARA LÍDER
-- VERSÃO SEM RLS (adicione políticas depois se necessário)
-- =====================================================

-- Tabela de Insights/Sugestões do Beto para o Líder
CREATE TABLE IF NOT EXISTS beto_leader_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  
  -- Tipo de insight
  insight_type TEXT NOT NULL CHECK (insight_type IN (
    'performance',
    'mood',
    'suggestion',
    'alert',
    'opportunity',
    'risk',
    'team_dynamic',
    'resource'
  )),
  
  -- Prioridade
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  
  -- Conteúdo
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  detailed_analysis JSONB DEFAULT '{}',
  
  -- Colaborador relacionado (opcional)
  related_user_id UUID,
  related_user_name TEXT,
  
  -- Ações sugeridas
  suggested_actions JSONB DEFAULT '[]',
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  is_actioned BOOLEAN DEFAULT false,
  action_taken TEXT,
  
  -- Metadados
  source TEXT DEFAULT 'automatic',
  data_sources JSONB DEFAULT '[]',
  confidence_score DECIMAL(3,2) DEFAULT 0.80,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_leader_insights_company ON beto_leader_insights(company_id);
CREATE INDEX IF NOT EXISTS idx_leader_insights_priority ON beto_leader_insights(priority);
CREATE INDEX IF NOT EXISTS idx_leader_insights_type ON beto_leader_insights(insight_type);
CREATE INDEX IF NOT EXISTS idx_leader_insights_read ON beto_leader_insights(is_read);

-- Tabela de Solicitações de Acesso
CREATE TABLE IF NOT EXISTS beto_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  
  requester_id UUID NOT NULL,
  requester_name TEXT NOT NULL,
  
  request_type TEXT NOT NULL CHECK (request_type IN (
    'access_permission',
    'role_change',
    'data_access',
    'action_approval',
    'other'
  )),
  
  request_description TEXT NOT NULL,
  requested_resource TEXT,
  justification TEXT,
  
  beto_analysis TEXT,
  beto_recommendation TEXT CHECK (beto_recommendation IN ('approve', 'deny', 'investigate')),
  risk_level TEXT DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'escalated')),
  decided_by UUID,
  decision_notes TEXT,
  decided_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Analytics de Equipe
CREATE TABLE IF NOT EXISTS beto_team_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  member_id UUID NOT NULL,
  
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  
  tasks_assigned INTEGER DEFAULT 0,
  tasks_completed INTEGER DEFAULT 0,
  tasks_overdue INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  messages_received INTEGER DEFAULT 0,
  avg_response_time_minutes INTEGER,
  beto_interactions INTEGER DEFAULT 0,
  sentiment_score DECIMAL(3,2),
  detected_emotions JSONB DEFAULT '{}',
  leads_handled INTEGER DEFAULT 0,
  leads_converted INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(company_id, member_id, period_start, period_end)
);

-- Tabela de Configuração de Monitoramento
CREATE TABLE IF NOT EXISTS beto_monitoring_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE UNIQUE,
  
  monitor_whatsapp BOOLEAN DEFAULT true,
  monitor_emails BOOLEAN DEFAULT true,
  monitor_beto_messages BOOLEAN DEFAULT true,
  monitor_task_performance BOOLEAN DEFAULT true,
  
  alert_low_performance BOOLEAN DEFAULT true,
  alert_negative_sentiment BOOLEAN DEFAULT true,
  alert_unusual_requests BOOLEAN DEFAULT true,
  
  performance_threshold DECIMAL(3,2) DEFAULT 0.60,
  sentiment_threshold DECIMAL(3,2) DEFAULT -0.30,
  
  analysis_frequency TEXT DEFAULT 'daily' CHECK (analysis_frequency IN ('hourly', 'daily', 'weekly')),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- NOTA: RLS não configurado aqui
-- A verificação de admin é feita no código JavaScript
-- =====================================================
