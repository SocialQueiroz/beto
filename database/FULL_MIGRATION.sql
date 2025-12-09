-- =====================================================
-- BETO CRM - MIGRAÇÃO COMPLETA V1.3 (SIMPLIFICADA)
-- Execute este script no Supabase SQL Editor
-- =====================================================

-- =====================================================
-- 1. TABELAS BASE
-- =====================================================

-- Tabela de empresas
CREATE TABLE IF NOT EXISTS companies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100),
  plan VARCHAR(50) DEFAULT 'basic',
  settings JSONB DEFAULT '{}',
  dna JSONB DEFAULT '{}',
  setup_completed BOOLEAN DEFAULT false,
  setup_completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de membros da equipe
CREATE TABLE IF NOT EXISTS team_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  full_name VARCHAR(255),
  email VARCHAR(255),
  role VARCHAR(50) DEFAULT 'member',
  is_owner BOOLEAN DEFAULT false,
  is_company_admin BOOLEAN DEFAULT false,
  first_login BOOLEAN DEFAULT true,
  password_changed BOOLEAN DEFAULT false,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de pipelines
CREATE TABLE IF NOT EXISTS pipelines (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  nome VARCHAR(255) NOT NULL,
  etapas JSONB DEFAULT '["Lead", "Contato Inicial", "Qualificado", "Proposta", "Negociação", "Fechado"]',
  color VARCHAR(20) DEFAULT '#8b5cf6',
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de leads
CREATE TABLE IF NOT EXISTS leads_pipeline (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  pipeline_id UUID,
  mtc_id VARCHAR(50),
  title VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  city VARCHAR(100),
  state VARCHAR(50),
  country VARCHAR(50) DEFAULT 'Brasil',
  emails JSONB DEFAULT '[]',
  instagrams JSONB DEFAULT '[]',
  facebooks JSONB DEFAULT '[]',
  linkedins JSONB DEFAULT '[]',
  websites JSONB DEFAULT '[]',
  status_contato VARCHAR(100) DEFAULT 'NÃO CONTATADO',
  estagio_funil VARCHAR(100) DEFAULT 'Lead',
  temperatura_lead VARCHAR(20) DEFAULT 'COLD',
  score_fechamento INTEGER DEFAULT 5,
  beto_score DECIMAL(3,1),
  rating INTEGER DEFAULT 5,
  ticket_estimado DECIMAL(12,2),
  notas TEXT,
  data_cadastro TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  data_ultimo_contato TIMESTAMP WITH TIME ZONE,
  data_proximo_contato TIMESTAMP WITH TIME ZONE,
  assigned_to UUID,
  enrichment_data JSONB DEFAULT '{}',
  extra_fields JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de campanhas
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  channel VARCHAR(50) DEFAULT 'whatsapp',
  message_template TEXT,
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

-- Tabela de interações
CREATE TABLE IF NOT EXISTS lead_interactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID,
  company_id UUID,
  campaign_id UUID,
  type VARCHAR(50),
  content TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de integrações
CREATE TABLE IF NOT EXISTS company_integrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  integration_type VARCHAR(50) NOT NULL,
  settings JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT false,
  connected_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de templates de contrato
CREATE TABLE IF NOT EXISTS contract_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  nome VARCHAR(255),
  conteudo_base TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de contratos
CREATE TABLE IF NOT EXISTS contracts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  lead_id UUID,
  template_id UUID,
  titulo VARCHAR(255),
  conteudo TEXT,
  valor DECIMAL(12,2),
  status VARCHAR(50) DEFAULT 'rascunho',
  signed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de tarefas
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  user_id UUID,
  lead_id UUID,
  title VARCHAR(255),
  description TEXT,
  due_date TIMESTAMP WITH TIME ZONE,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  priority VARCHAR(20) DEFAULT 'medium',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de análises BETO Score
CREATE TABLE IF NOT EXISTS lead_rating_analysis (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID,
  company_id UUID,
  score_original INTEGER,
  score_calculated DECIMAL(3,1),
  analysis_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de cobranças financeiras
CREATE TABLE IF NOT EXISTS charges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  lead_id UUID,
  value DECIMAL(12,2) NOT NULL,
  due_date DATE NOT NULL,
  billing_type VARCHAR(50) DEFAULT 'UNDEFINED',
  description TEXT,
  status VARCHAR(50) DEFAULT 'PENDING',
  asaas_id VARCHAR(100),
  invoice_url TEXT,
  bank_slip_url TEXT,
  pix_code TEXT,
  paid_at TIMESTAMP WITH TIME ZONE,
  paid_value DECIMAL(12,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- =====================================================
-- 2. ÍNDICES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_team_company ON team_members(company_id);
CREATE INDEX IF NOT EXISTS idx_pipelines_company ON pipelines(company_id);
CREATE INDEX IF NOT EXISTS idx_leads_company ON leads_pipeline(company_id);
CREATE INDEX IF NOT EXISTS idx_leads_pipeline ON leads_pipeline(pipeline_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads_pipeline(status_contato);
CREATE INDEX IF NOT EXISTS idx_campaigns_company ON campaigns(company_id);
CREATE INDEX IF NOT EXISTS idx_integrations_company ON company_integrations(company_id);
CREATE INDEX IF NOT EXISTS idx_contracts_company ON contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_tasks_company ON tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_charges_company ON charges(company_id);
CREATE INDEX IF NOT EXISTS idx_charges_lead ON charges(lead_id);


-- =====================================================
-- 3. ADICIONAR COLUNAS FALTANTES (SAFE)
-- =====================================================

-- Companies
ALTER TABLE companies ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS dna JSONB DEFAULT '{}';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN DEFAULT false;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS setup_completed_at TIMESTAMP WITH TIME ZONE;

-- Leads
ALTER TABLE leads_pipeline ADD COLUMN IF NOT EXISTS company_id UUID;
ALTER TABLE leads_pipeline ADD COLUMN IF NOT EXISTS beto_score DECIMAL(3,1);
ALTER TABLE leads_pipeline ADD COLUMN IF NOT EXISTS enrichment_data JSONB DEFAULT '{}';
ALTER TABLE leads_pipeline ADD COLUMN IF NOT EXISTS pipeline_id UUID;

-- Team members
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS company_id UUID;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS first_login BOOLEAN DEFAULT true;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS password_changed BOOLEAN DEFAULT false;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS is_company_admin BOOLEAN DEFAULT false;

-- Pipelines
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS company_id UUID;
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS color VARCHAR(20) DEFAULT '#8b5cf6';
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS created_by UUID;

-- Contracts
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS company_id UUID;
ALTER TABLE contract_templates ADD COLUMN IF NOT EXISTS company_id UUID;

-- Tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS company_id UUID;

-- =====================================================
-- 4. RLS SIMPLES
-- =====================================================

-- Habilitar RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads_pipeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_rating_analysis ENABLE ROW LEVEL SECURITY;

-- Políticas permissivas (para desenvolvimento)
DROP POLICY IF EXISTS allow_all ON companies;
CREATE POLICY allow_all ON companies FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON team_members;
CREATE POLICY allow_all ON team_members FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON leads_pipeline;
CREATE POLICY allow_all ON leads_pipeline FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON pipelines;
CREATE POLICY allow_all ON pipelines FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON campaigns;
CREATE POLICY allow_all ON campaigns FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON lead_interactions;
CREATE POLICY allow_all ON lead_interactions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON company_integrations;
CREATE POLICY allow_all ON company_integrations FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON contracts;
CREATE POLICY allow_all ON contracts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON contract_templates;
CREATE POLICY allow_all ON contract_templates FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON tasks;
CREATE POLICY allow_all ON tasks FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON lead_rating_analysis;
CREATE POLICY allow_all ON lead_rating_analysis FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON charges;
ALTER TABLE charges ENABLE ROW LEVEL SECURITY;
CREATE POLICY allow_all ON charges FOR ALL USING (true) WITH CHECK (true);


-- =====================================================
-- 5. VERIFICAÇÃO
-- =====================================================

SELECT 'MIGRAÇÃO CONCLUÍDA COM SUCESSO!' as status;

SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
