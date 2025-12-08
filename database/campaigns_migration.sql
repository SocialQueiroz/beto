-- =====================================================
-- CAMPAIGNS TABLE - BETO AGENT
-- Armazena campanhas de disparo automático
-- =====================================================

-- Tabela de campanhas
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  channel VARCHAR(50) NOT NULL DEFAULT 'whatsapp', -- whatsapp, email, sms
  message_template TEXT NOT NULL,
  lead_filter VARCHAR(50), -- pending, cold, warm, hot, all
  lead_ids UUID[] DEFAULT ARRAY[]::UUID[],
  leads_count INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  responses INTEGER DEFAULT 0,
  interval_seconds INTEGER DEFAULT 60,
  status VARCHAR(50) DEFAULT 'draft', -- draft, scheduled, running, completed, paused
  scheduled_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index para busca por empresa
CREATE INDEX IF NOT EXISTS idx_campaigns_company ON campaigns(company_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);

-- RLS
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS campaigns_select_policy ON campaigns;
CREATE POLICY campaigns_select_policy ON campaigns FOR SELECT USING (true);

DROP POLICY IF EXISTS campaigns_insert_policy ON campaigns;
CREATE POLICY campaigns_insert_policy ON campaigns FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS campaigns_update_policy ON campaigns;
CREATE POLICY campaigns_update_policy ON campaigns FOR UPDATE USING (true);

DROP POLICY IF EXISTS campaigns_delete_policy ON campaigns;
CREATE POLICY campaigns_delete_policy ON campaigns FOR DELETE USING (true);

-- Tabela de histórico de interações com leads (para tracking)
CREATE TABLE IF NOT EXISTS lead_interactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL, -- whatsapp_sent, email_sent, call, response, etc
  content TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lead_interactions_lead ON lead_interactions(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_interactions_campaign ON lead_interactions(campaign_id);

ALTER TABLE lead_interactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lead_interactions_all ON lead_interactions;
CREATE POLICY lead_interactions_all ON lead_interactions USING (true);
