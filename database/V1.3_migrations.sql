-- =====================================================
-- V1.3 FULL MIGRATION
-- Campanhas, Pipeline Customizável, Settings, Multi-Tenant
-- =====================================================

-- MULTI-TENANT: Adicionar company_id nas tabelas principais
ALTER TABLE leads_pipeline ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE contract_templates ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_leads_pipeline_company ON leads_pipeline(company_id);
CREATE INDEX IF NOT EXISTS idx_team_members_company ON team_members(company_id);
CREATE INDEX IF NOT EXISTS idx_contracts_company ON contracts(company_id);

-- Adicionar colunas na tabela pipelines
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS color VARCHAR(20) DEFAULT '#8b5cf6';
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS company_id UUID;
CREATE INDEX IF NOT EXISTS idx_pipelines_company ON pipelines(company_id);

-- Adicionar coluna settings na tabela companies
ALTER TABLE companies ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN DEFAULT false;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS setup_completed_at TIMESTAMP WITH TIME ZONE;

-- Adicionar colunas de primeiro login nos profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS first_login BOOLEAN DEFAULT true;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS password_changed BOOLEAN DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_company_admin BOOLEAN DEFAULT false;

-- Tabela de campanhas (se não existir)
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  channel VARCHAR(50) NOT NULL DEFAULT 'whatsapp',
  message_template TEXT NOT NULL,
  lead_filter VARCHAR(50),
  lead_ids UUID[] DEFAULT ARRAY[]::UUID[],
  leads_count INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  responses INTEGER DEFAULT 0,
  interval_seconds INTEGER DEFAULT 60,
  status VARCHAR(50) DEFAULT 'draft',
  scheduled_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indices
CREATE INDEX IF NOT EXISTS idx_campaigns_company ON campaigns(company_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);

-- Tabela de interações (se não existir)
CREATE TABLE IF NOT EXISTS lead_interactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  content TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lead_interactions_lead ON lead_interactions(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_interactions_campaign ON lead_interactions(campaign_id);

-- Tabela de integrações da empresa
CREATE TABLE IF NOT EXISTS company_integrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  integration_type VARCHAR(50) NOT NULL, -- 'whatsapp', 'email', 'calendar'
  settings JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT false,
  connected_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_company_integrations_company ON company_integrations(company_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_company_integrations_unique ON company_integrations(company_id, integration_type);

-- RLS Policies
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_integrations ENABLE ROW LEVEL SECURITY;

-- Policies para SELECT
DROP POLICY IF EXISTS campaigns_select ON campaigns;
CREATE POLICY campaigns_select ON campaigns FOR SELECT USING (true);

DROP POLICY IF EXISTS lead_interactions_select ON lead_interactions;
CREATE POLICY lead_interactions_select ON lead_interactions FOR SELECT USING (true);

DROP POLICY IF EXISTS company_integrations_select ON company_integrations;
CREATE POLICY company_integrations_select ON company_integrations FOR SELECT USING (true);

-- Policies para INSERT
DROP POLICY IF EXISTS campaigns_insert ON campaigns;
CREATE POLICY campaigns_insert ON campaigns FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS lead_interactions_insert ON lead_interactions;
CREATE POLICY lead_interactions_insert ON lead_interactions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS company_integrations_insert ON company_integrations;
CREATE POLICY company_integrations_insert ON company_integrations FOR INSERT WITH CHECK (true);

-- Policies para UPDATE
DROP POLICY IF EXISTS campaigns_update ON campaigns;
CREATE POLICY campaigns_update ON campaigns FOR UPDATE USING (true);

DROP POLICY IF EXISTS company_integrations_update ON company_integrations;
CREATE POLICY company_integrations_update ON company_integrations FOR UPDATE USING (true);

-- Policies para DELETE
DROP POLICY IF EXISTS campaigns_delete ON campaigns;
CREATE POLICY campaigns_delete ON campaigns FOR DELETE USING (true);

DROP POLICY IF EXISTS company_integrations_delete ON company_integrations;
CREATE POLICY company_integrations_delete ON company_integrations FOR DELETE USING (true);
