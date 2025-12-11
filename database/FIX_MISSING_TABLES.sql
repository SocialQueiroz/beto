-- =====================================================
-- FIX: Adicionar colunas faltantes às tabelas existentes
-- =====================================================

-- Adicionar colunas faltantes na tabela clients
ALTER TABLE clients ADD COLUMN IF NOT EXISTS satisfaction_score INTEGER DEFAULT 5;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'regular';
ALTER TABLE clients ADD COLUMN IF NOT EXISTS total_spent DECIMAL(12,2) DEFAULT 0;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Criar tabela beto_leader_insights (se não existir)
CREATE TABLE IF NOT EXISTS beto_leader_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  
  insight_type TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium',
  
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  detailed_analysis JSONB DEFAULT '{}',
  
  related_user_id UUID,
  related_user_name TEXT,
  
  suggested_actions JSONB DEFAULT '[]',
  
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  is_actioned BOOLEAN DEFAULT false,
  action_taken TEXT,
  
  source TEXT DEFAULT 'automatic',
  data_sources JSONB DEFAULT '[]',
  confidence_score DECIMAL(3,2) DEFAULT 0.80,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Criar tabela beto_access_requests (se não existir)
CREATE TABLE IF NOT EXISTS beto_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  
  requester_id UUID NOT NULL,
  requester_name TEXT NOT NULL,
  
  request_type TEXT NOT NULL,
  request_description TEXT NOT NULL,
  requested_resource TEXT,
  justification TEXT,
  
  beto_analysis TEXT,
  beto_recommendation TEXT,
  risk_level TEXT DEFAULT 'medium',
  
  status TEXT DEFAULT 'pending',
  decided_by UUID,
  decision_notes TEXT,
  decided_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_leader_insights_company ON beto_leader_insights(company_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_company ON beto_access_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_clients_satisfaction ON clients(satisfaction_score);

-- PRONTO!
