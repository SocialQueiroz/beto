-- =====================================================
-- BETO CRM V1.3 - DATABASE MIGRATIONS
-- Multi-Tenant SaaS Edition
-- Data: 07/12/2024
-- =====================================================

-- =====================================================
-- 1. TABELA DE EMPRESAS (COMPANIES)
-- A tabela principal do Multi-Tenant
-- =====================================================
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL, -- URL amigável: mastersm
  logo_url TEXT,
  
  -- Plano
  plan TEXT DEFAULT 'basic', -- basic, growth, pro, enterprise
  plan_expires_at TIMESTAMP WITH TIME ZONE,
  plan_limits JSONB DEFAULT '{
    "leads": 100,
    "users": 1,
    "pipelines": 1,
    "storage_mb": 100
  }',
  
  -- DNA da empresa (configurado na entrevista)
  dna JSONB DEFAULT '{}',
  onboarding_completed BOOLEAN DEFAULT false,
  
  -- Configurações gerais
  settings JSONB DEFAULT '{
    "theme": "dark",
    "notifications_enabled": true,
    "auto_followup": false,
    "auto_temperature": false,
    "beto_model": "gpt-4o-mini"
  }',
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  suspended_at TIMESTAMP WITH TIME ZONE,
  suspended_by UUID,
  suspension_reason TEXT,
  deleted_at TIMESTAMP WITH TIME ZONE,
  deleted_by UUID,
  
  -- Backup config
  auto_backup_enabled BOOLEAN DEFAULT false,
  auto_backup_frequency TEXT DEFAULT 'weekly',
  last_backup_at TIMESTAMP WITH TIME ZONE,
  backup_email TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_companies_slug ON companies(slug);
CREATE INDEX idx_companies_plan ON companies(plan);
CREATE INDEX idx_companies_active ON companies(is_active);

-- =====================================================
-- 2. SUPER ADMINS (GOD MODE)
-- =====================================================
CREATE TABLE IF NOT EXISTS super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Inserir super admin inicial
INSERT INTO super_admins (email, full_name, password_hash) 
VALUES ('social.queiroz@gmail.com', 'Queiroz', '123456789')
ON CONFLICT (email) DO NOTHING;

-- =====================================================
-- 3. INTEGRAÇÕES POR EMPRESA
-- =====================================================
CREATE TABLE IF NOT EXISTS company_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  integration_type TEXT NOT NULL, -- openai, evolution, asaas, email, groq
  config JSONB NOT NULL, -- { apiKey: "xxx", instanceName: "yyy" }
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(company_id, integration_type)
);

CREATE INDEX idx_integrations_company ON company_integrations(company_id);

-- =====================================================
-- 4. INSTÂNCIAS EVOLUTION (WHATSAPP)
-- =====================================================
CREATE TABLE IF NOT EXISTS evolution_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  instance_name TEXT NOT NULL,
  instance_id TEXT,
  qr_code TEXT, -- Base64 do QR Code
  status TEXT DEFAULT 'disconnected', -- disconnected, connecting, connected
  phone_number TEXT,
  webhook_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  connected_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(company_id, instance_name)
);

-- =====================================================
-- 5. CARGOS CUSTOMIZÁVEIS
-- =====================================================
CREATE TABLE IF NOT EXISTS company_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#8b5cf6',
  permissions JSONB NOT NULL DEFAULT '{
    "pages": {
      "leads": { "view": true, "create": true, "edit": true, "delete": false },
      "pipeline": { "view": true, "move": true },
      "tasks": { "view": true, "create": true, "complete": true },
      "contracts": { "view": false },
      "finance": { "view": false },
      "analytics": { "view": true },
      "calendar": { "view": true },
      "beto": { "view": true },
      "settings": { "view": false }
    },
    "features": {
      "import_csv": false,
      "export_data": false,
      "create_users": false,
      "manage_integrations": false
    }
  }',
  can_create_users BOOLEAN DEFAULT false,
  can_edit_settings BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_roles_company ON company_roles(company_id);

-- =====================================================
-- 6. ATUALIZAR TEAM_MEMBERS PARA MULTI-TENANT
-- =====================================================
ALTER TABLE team_members 
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id),
  ADD COLUMN IF NOT EXISTS is_owner BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS custom_role_id UUID REFERENCES company_roles(id),
  ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS interview_data JSONB DEFAULT '{}';

CREATE INDEX idx_team_members_company ON team_members(company_id);

-- =====================================================
-- 7. ATUALIZAR LEADS_PIPELINE PARA MULTI-TENANT
-- =====================================================
ALTER TABLE leads_pipeline 
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id),
  ADD COLUMN IF NOT EXISTS risk_level TEXT DEFAULT 'BAIXO', -- BAIXO, MÉDIO, ALTO
  ADD COLUMN IF NOT EXISTS risk_score INTEGER DEFAULT 0;

CREATE INDEX idx_leads_company ON leads_pipeline(company_id);
CREATE INDEX idx_leads_risk ON leads_pipeline(risk_level);

-- =====================================================
-- 8. ATUALIZAR OUTRAS TABELAS PARA MULTI-TENANT
-- =====================================================
ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE contract_templates ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE tags ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE timeline_events ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);
ALTER TABLE whatsapp_messages ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id);

-- Índices
CREATE INDEX IF NOT EXISTS idx_pipelines_company ON pipelines(company_id);
CREATE INDEX IF NOT EXISTS idx_contracts_company ON contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_tasks_company ON tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_tags_company ON tags(company_id);

-- =====================================================
-- 9. MEMÓRIA DO BETO (HISTÓRICO POR LEAD)
-- =====================================================
CREATE TABLE IF NOT EXISTS lead_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id),
  
  -- Histórico de Scores
  score_history JSONB DEFAULT '[]',
  current_score INTEGER DEFAULT 0,
  previous_score INTEGER DEFAULT 0,
  score_trend TEXT, -- 'up', 'down', 'stable'
  
  -- Histórico de Análises
  analysis_history JSONB DEFAULT '[]',
  last_analysis_at TIMESTAMP WITH TIME ZONE,
  next_analysis_at TIMESTAMP WITH TIME ZONE,
  analysis_count INTEGER DEFAULT 0,
  
  -- Ações e Follow-ups
  last_action TEXT,
  last_action_at TIMESTAMP WITH TIME ZONE,
  last_action_result TEXT,
  next_action TEXT,
  next_action_at TIMESTAMP WITH TIME ZONE,
  next_action_type TEXT,
  
  -- Histórico de Contatos
  contact_attempts INTEGER DEFAULT 0,
  successful_contacts INTEGER DEFAULT 0,
  last_contact_at TIMESTAMP WITH TIME ZONE,
  next_followup_at TIMESTAMP WITH TIME ZONE,
  
  -- Histórico de Respostas
  response_history JSONB DEFAULT '[]',
  avg_response_time_hours NUMERIC,
  response_rate NUMERIC,
  
  -- Objeções e Negativas
  objections JSONB DEFAULT '[]',
  last_negative_reason TEXT,
  last_negative_at TIMESTAMP WITH TIME ZONE,
  
  -- Insights do BETO
  beto_notes JSONB DEFAULT '[]',
  beto_recommendation TEXT,
  beto_confidence TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(lead_id)
);

CREATE INDEX idx_lead_memory_lead ON lead_memory(lead_id);
CREATE INDEX idx_lead_memory_company ON lead_memory(company_id);
CREATE INDEX idx_lead_memory_next_action ON lead_memory(next_action_at);
CREATE INDEX idx_lead_memory_next_followup ON lead_memory(next_followup_at);

-- =====================================================
-- 10. RATING/ANÁLISE AVANÇADA (0-1000)
-- =====================================================
CREATE TABLE IF NOT EXISTS lead_rating_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id),
  
  -- Score Total (0-1000)
  total_score INTEGER DEFAULT 0,
  
  -- Breakdown por categoria
  niche_match_score INTEGER DEFAULT 0,
  company_size_score INTEGER DEFAULT 0,
  digital_maturity_score INTEGER DEFAULT 0,
  pain_signals_score INTEGER DEFAULT 0,
  growth_signals_score INTEGER DEFAULT 0,
  
  -- Dados pesquisados
  enrichment_data JSONB DEFAULT '{}',
  data_sources TEXT[],
  
  -- Metadados
  reasoning TEXT,
  confidence_level TEXT,
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  needs_reanalysis BOOLEAN DEFAULT false,
  
  UNIQUE(lead_id)
);

CREATE INDEX idx_rating_lead ON lead_rating_analysis(lead_id);
CREATE INDEX idx_rating_company ON lead_rating_analysis(company_id);
CREATE INDEX idx_rating_score ON lead_rating_analysis(total_score);

-- =====================================================
-- 11. CRITÉRIOS DE PONTUAÇÃO
-- =====================================================
CREATE TABLE IF NOT EXISTS rating_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id), -- NULL = global
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  max_points INTEGER DEFAULT 10,
  condition JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_criteria_company ON rating_criteria(company_id);
CREATE INDEX idx_criteria_category ON rating_criteria(category);

-- =====================================================
-- 12. CAMPANHAS (TOP 15 E OUTRAS)
-- =====================================================
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  name TEXT NOT NULL,
  type TEXT DEFAULT 'top_15', -- top_15, followup, custom
  status TEXT DEFAULT 'draft', -- draft, scheduled, running, completed, paused
  
  -- Configurações
  config JSONB DEFAULT '{
    "max_leads": 15,
    "filter_uncontacted_only": true,
    "min_rating": 0,
    "channels": ["whatsapp"]
  }',
  
  -- Agendamento
  scheduled_at TIMESTAMP WITH TIME ZONE,
  optimal_timing BOOLEAN DEFAULT true,
  
  -- Estatísticas
  total_sent INTEGER DEFAULT 0,
  total_delivered INTEGER DEFAULT 0,
  total_responses INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  executed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_campaigns_company ON campaigns(company_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);

-- =====================================================
-- 13. MENSAGENS DE CAMPANHA
-- =====================================================
CREATE TABLE IF NOT EXISTS campaign_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads_pipeline(id),
  
  -- Mensagem
  message_content TEXT,
  message_type TEXT DEFAULT 'text',
  
  -- Status
  status TEXT DEFAULT 'pending',
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  
  -- Resposta
  response_text TEXT,
  response_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_campaign_messages_campaign ON campaign_messages(campaign_id);
CREATE INDEX idx_campaign_messages_lead ON campaign_messages(lead_id);

-- =====================================================
-- 14. FILA DE FOLLOW-UP
-- =====================================================
CREATE TABLE IF NOT EXISTS followup_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  lead_id UUID REFERENCES leads_pipeline(id),
  
  -- Configuração
  followup_number INTEGER DEFAULT 1,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  interval_days INTEGER DEFAULT 3,
  
  -- Status
  status TEXT DEFAULT 'pending', -- pending, sent, cancelled, responded
  message_content TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sent_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_followup_company ON followup_queue(company_id);
CREATE INDEX idx_followup_scheduled ON followup_queue(scheduled_at);
CREATE INDEX idx_followup_status ON followup_queue(status);

-- =====================================================
-- 15. NOTIFICAÇÕES
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  user_id UUID REFERENCES team_members(id),
  
  type TEXT NOT NULL, -- alert, info, success, warning
  title TEXT NOT NULL,
  message TEXT,
  
  -- Contexto
  related_lead_id UUID REFERENCES leads_pipeline(id),
  related_task_id UUID REFERENCES tasks(id),
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read);

-- =====================================================
-- 16. HISTÓRICO DE TEMPERATURA
-- =====================================================
CREATE TABLE IF NOT EXISTS temperature_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  old_temperature TEXT,
  new_temperature TEXT,
  reason TEXT,
  changed_by TEXT, -- 'system' ou user_id
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_temp_history_lead ON temperature_history(lead_id);

-- =====================================================
-- 17. DESCOBERTAS DO USUÁRIO (TUTORIAL)
-- =====================================================
CREATE TABLE IF NOT EXISTS user_discoveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES team_members(id),
  discovery_key TEXT NOT NULL,
  discovered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  tutorial_completed BOOLEAN DEFAULT false,
  skipped BOOLEAN DEFAULT false,
  UNIQUE(user_id, discovery_key)
);

CREATE INDEX idx_discoveries_user ON user_discoveries(user_id);

-- =====================================================
-- 18. BACKUPS
-- =====================================================
CREATE TABLE IF NOT EXISTS company_backups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  type TEXT NOT NULL, -- 'auto', 'manual'
  size_bytes BIGINT,
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_backups_company ON company_backups(company_id);

-- =====================================================
-- 19. HISTÓRICO DE PLANOS
-- =====================================================
CREATE TABLE IF NOT EXISTS company_plan_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  old_plan TEXT,
  new_plan TEXT,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  changed_by TEXT,
  reason TEXT,
  payment_id TEXT
);

CREATE INDEX idx_plan_history_company ON company_plan_history(company_id);

-- =====================================================
-- 20. USO DA EMPRESA (TRACKING)
-- =====================================================
CREATE TABLE IF NOT EXISTS company_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  leads_count INTEGER DEFAULT 0,
  users_count INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  ai_calls INTEGER DEFAULT 0,
  storage_used_mb INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(company_id, period_start)
);

CREATE INDEX idx_usage_company ON company_usage(company_id);

-- =====================================================
-- 21. LOG DE ATIVIDADE DO ADMIN
-- =====================================================
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  super_admin_id UUID REFERENCES super_admins(id),
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_admin_log_admin ON admin_activity_log(super_admin_id);
CREATE INDEX idx_admin_log_action ON admin_activity_log(action);

-- =====================================================
-- 22. CALIBRAÇÃO DE RATING
-- =====================================================
CREATE TABLE IF NOT EXISTS rating_calibration_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  trigger_event TEXT,
  lead_id UUID REFERENCES leads_pipeline(id),
  old_weights JSONB,
  new_weights JSONB,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_calibration_company ON rating_calibration_log(company_id);

-- =====================================================
-- RLS (ROW LEVEL SECURITY) - MULTI-TENANT
-- =====================================================

-- Habilitar RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE evolution_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_rating_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Políticas permissivas para desenvolvimento (MUDAR EM PRODUÇÃO)
CREATE POLICY "Allow all for dev" ON companies FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON company_integrations FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON evolution_instances FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON company_roles FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON lead_memory FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON lead_rating_analysis FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON campaigns FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON campaign_messages FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON followup_queue FOR ALL USING (true);
CREATE POLICY "Allow all for dev" ON notifications FOR ALL USING (true);

-- =====================================================
-- CRIAR EMPRESA E USUÁRIO PADRÃO PARA TESTES
-- =====================================================
DO $$
DECLARE
  default_company_id UUID;
BEGIN
  -- Criar empresa padrão se não existir
  INSERT INTO companies (id, name, slug, plan, onboarding_completed)
  VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Equipe MTC',
    'mtc',
    'enterprise',
    true
  )
  ON CONFLICT (slug) DO UPDATE SET 
    name = 'Equipe MTC',
    plan = 'enterprise',
    onboarding_completed = true;
  
  -- Pegar o ID
  SELECT id INTO default_company_id FROM companies WHERE slug = 'mtc';
  
  -- Atualizar usuários existentes para pertencer a essa empresa
  UPDATE team_members 
  SET company_id = default_company_id, is_owner = true
  WHERE email IN ('social.queirozz@gmail.com', 'leocosta@mtc.com', 'samuelpalves@mtc.com')
    AND company_id IS NULL;
  
  -- Atualizar leads existentes
  UPDATE leads_pipeline 
  SET company_id = default_company_id
  WHERE company_id IS NULL;
  
  -- Atualizar pipelines existentes
  UPDATE pipelines 
  SET company_id = default_company_id
  WHERE company_id IS NULL;
  
  -- Atualizar tags existentes
  UPDATE tags 
  SET company_id = default_company_id
  WHERE company_id IS NULL;
  
  -- Atualizar tasks existentes
  UPDATE tasks 
  SET company_id = default_company_id
  WHERE company_id IS NULL;
  
END $$;

-- =====================================================
-- TRIGGERS PARA UPDATED_AT
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_companies_updated_at
    BEFORE UPDATE ON companies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lead_memory_updated_at
    BEFORE UPDATE ON lead_memory
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- DONE!
-- =====================================================
