-- =====================================================
-- BETO V2.0 - SISTEMA DE SETORES E CLIENTES
-- Migração completa para estrutura por setores
-- =====================================================

-- 1. TABELA DE SETORES
CREATE TABLE IF NOT EXISTS sectors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  color VARCHAR(7) DEFAULT '#8b5cf6', -- Cor hex para identificação
  icon VARCHAR(50) DEFAULT 'briefcase', -- Ícone Lucide
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. MEMBROS DO SETOR
CREATE TABLE IF NOT EXISTS sector_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sector_id UUID REFERENCES sectors(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(50) DEFAULT 'member', -- leader, member
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(sector_id, user_id)
);

-- 3. CLIENTES (Fechados - não leads)
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  sector_id UUID REFERENCES sectors(id) ON DELETE SET NULL,
  
  -- Dados básicos
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  company_name VARCHAR(255),
  
  -- Classificação
  status VARCHAR(50) DEFAULT 'possible', -- possible, consolidated
  category VARCHAR(100), -- Categoria do cliente
  
  -- Financeiro
  total_spent DECIMAL(12,2) DEFAULT 0,
  average_ticket DECIMAL(12,2) DEFAULT 0,
  purchases_count INTEGER DEFAULT 0,
  
  -- Relacionamento
  first_purchase_date DATE,
  last_interaction DATE,
  next_contact_date DATE,
  responsible_id UUID REFERENCES users(id),
  
  -- Notas
  notes TEXT,
  
  -- Lead de origem
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE SET NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. REUNIÕES INTERNAS (com colaboradores)
CREATE TABLE IF NOT EXISTS internal_meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  sector_id UUID REFERENCES sectors(id) ON DELETE SET NULL,
  
  title VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255),
  
  -- Horário
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  all_day BOOLEAN DEFAULT false,
  
  -- Tipo de evento
  event_type VARCHAR(50) DEFAULT 'meeting', -- meeting, reminder, task
  scope VARCHAR(50) DEFAULT 'individual', -- individual, team, sector
  color VARCHAR(7), -- Cor customizada
  
  -- Organizador
  organizer_id UUID REFERENCES users(id),
  
  -- Recorrência
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule TEXT,
  
  -- Status
  status VARCHAR(50) DEFAULT 'scheduled', -- scheduled, completed, cancelled
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PARTICIPANTES DE REUNIÃO
CREATE TABLE IF NOT EXISTS meeting_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id UUID REFERENCES internal_meetings(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  response VARCHAR(50) DEFAULT 'pending', -- pending, accepted, declined, tentative
  UNIQUE(meeting_id, user_id)
);

-- 6. DELEGAÇÃO DE TAREFAS (Atualizar tabela tasks)
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS delegated_by UUID REFERENCES users(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sector_id UUID REFERENCES sectors(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS scope VARCHAR(50) DEFAULT 'individual';

-- 7. MONITOR DE EMAILS (para TransferNow e outros)
CREATE TABLE IF NOT EXISTS email_monitors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  
  -- Tipo de monitoramento
  monitor_type VARCHAR(50) NOT NULL, -- transfernow, attachment, keyword
  
  -- Configuração
  keywords TEXT[], -- Palavras-chave para detectar
  sender_filter TEXT, -- Filtro de remetente
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  last_check TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ALERTAS DE EMAIL
CREATE TABLE IF NOT EXISTS email_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  monitor_id UUID REFERENCES email_monitors(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  
  -- Dados do email
  email_subject VARCHAR(500),
  email_from VARCHAR(255),
  email_date TIMESTAMPTZ,
  
  -- Link detectado
  detected_link TEXT,
  link_expires_at TIMESTAMPTZ,
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  is_resolved BOOLEAN DEFAULT false,
  
  -- Alertas enviados
  alerts_sent INTEGER DEFAULT 0,
  last_alert_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. MENSAGENS PROATIVAS DO BETO
CREATE TABLE IF NOT EXISTS proactive_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id), -- NULL = todos
  sector_id UUID REFERENCES sectors(id), -- NULL = todos os setores
  
  -- Mensagem
  message TEXT NOT NULL,
  message_type VARCHAR(50) DEFAULT 'info', -- info, warning, alert, celebration
  
  -- Contexto
  context JSONB DEFAULT '{}',
  related_entity_type VARCHAR(50), -- lead, client, task, etc
  related_entity_id UUID,
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  
  -- Agendamento
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. CONFIGURAÇÕES DE WHATSAPP AUTOMÁTICO
CREATE TABLE IF NOT EXISTS whatsapp_auto_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  
  -- Configurações
  is_enabled BOOLEAN DEFAULT false,
  auto_reply_enabled BOOLEAN DEFAULT false,
  
  -- Horários
  working_hours_start TIME DEFAULT '08:00',
  working_hours_end TIME DEFAULT '18:00',
  work_on_weekends BOOLEAN DEFAULT false,
  
  -- Mensagens
  greeting_message TEXT,
  away_message TEXT,
  
  -- Lista de bloqueio
  blocked_contacts TEXT[],
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(company_id, user_id)
);

-- ÍNDICES
CREATE INDEX IF NOT EXISTS idx_sectors_company ON sectors(company_id);
CREATE INDEX IF NOT EXISTS idx_sector_members_user ON sector_members(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_company ON clients(company_id);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
CREATE INDEX IF NOT EXISTS idx_internal_meetings_company ON internal_meetings(company_id);
CREATE INDEX IF NOT EXISTS idx_internal_meetings_date ON internal_meetings(start_time);
CREATE INDEX IF NOT EXISTS idx_proactive_messages_user ON proactive_messages(user_id);

-- RLS (Row Level Security)
ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE sector_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE internal_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE proactive_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_auto_config ENABLE ROW LEVEL SECURITY;

-- Políticas básicas (usuários veem dados da sua empresa)
CREATE POLICY "sectors_company_policy" ON sectors FOR ALL
USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

CREATE POLICY "clients_company_policy" ON clients FOR ALL
USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

CREATE POLICY "meetings_company_policy" ON internal_meetings FOR ALL
USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

CREATE POLICY "proactive_company_policy" ON proactive_messages FOR ALL
USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- Comentários
COMMENT ON TABLE sectors IS 'Setores da empresa para organização';
COMMENT ON TABLE clients IS 'Clientes fechados (convertidos de leads)';
COMMENT ON TABLE internal_meetings IS 'Reuniões internas entre colaboradores';
COMMENT ON TABLE proactive_messages IS 'Mensagens proativas do Beto';
COMMENT ON TABLE whatsapp_auto_config IS 'Configurações do WhatsApp automático';
