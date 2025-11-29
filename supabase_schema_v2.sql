-- =====================================================
-- BETO CRM v2 - Database Schema
-- =====================================================

-- =====================================================
-- 1. TABELA DE USUÁRIOS (para Login e Atribuições)
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  avatar_url TEXT,
  role TEXT DEFAULT 'vendedor', -- admin, vendedor, operacional
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 2. PIPELINES (Múltiplos Fluxos Comerciais)
-- =====================================================
CREATE TABLE IF NOT EXISTS pipelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL, -- MTC, ZAIA, Route, etc
  descricao TEXT,
  etapas JSONB NOT NULL, -- ["Lead", "Qualificado", "Proposta", "Negociação", "Fechado"]
  cor TEXT DEFAULT '#8b5cf6',
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Inserir pipelines padrão
INSERT INTO pipelines (nome, etapas) VALUES 
  ('MTC', '["Lead", "Qualificado", "Proposta", "Negociação", "Fechado", "Perdido"]'),
  ('ZAIA', '["Lead", "Qualificado", "Proposta", "Negociação", "Fechado", "Perdido"]'),
  ('Route', '["Lead", "Qualificado", "Proposta", "Negociação", "Fechado", "Perdido"]')
ON CONFLICT DO NOTHING;

-- =====================================================
-- 3. ATUALIZAR TABELA LEADS_PIPELINE
-- =====================================================
-- Adicionar novas colunas necessárias
ALTER TABLE leads_pipeline 
  ADD COLUMN IF NOT EXISTS pipeline_id UUID REFERENCES pipelines(id),
  ADD COLUMN IF NOT EXISTS lifecycle_stage TEXT DEFAULT 'lead', -- lead, qualificado, cliente, risco, cancelado
  ADD COLUMN IF NOT EXISTS responsavel_id UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS origem TEXT, -- Google, Instagram, Indicação, etc
  ADD COLUMN IF NOT EXISTS ticket_estimado DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS probabilidade_fechamento INTEGER DEFAULT 50, -- 0-100
  ADD COLUMN IF NOT EXISTS risco_churn BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8),
  ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);

-- =====================================================
-- 4. TAREFAS (BETO OPS)
-- =====================================================
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  descricao TEXT,
  prioridade TEXT DEFAULT 'media', -- alta, media, baixa
  status TEXT DEFAULT 'a_fazer', -- a_fazer, fazendo, bloqueado, concluido
  tipo TEXT DEFAULT 'manual', -- manual, automatica, recorrente
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  responsavel_id UUID REFERENCES users(id),
  criado_por UUID REFERENCES users(id),
  due_date TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  recorrencia TEXT, -- diaria, semanal, mensal
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 5. TEMPLATES DE CONTRATOS (BETO DOCS)
-- =====================================================
CREATE TABLE IF NOT EXISTS contract_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  pipeline_id UUID REFERENCES pipelines(id),
  conteudo_html TEXT NOT NULL, -- HTML com variáveis {{cliente_nome}}, {{valor}}, etc
  variaveis JSONB, -- Lista de variáveis disponíveis
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 6. CONTRATOS (BETO DOCS)
-- =====================================================
CREATE TABLE IF NOT EXISTS contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  template_id UUID REFERENCES contract_templates(id),
  status TEXT DEFAULT 'rascunho', -- rascunho, enviado, visualizado, assinado, cancelado
  conteudo_final TEXT, -- HTML final gerado
  valor DECIMAL(10,2),
  data_envio TIMESTAMP WITH TIME ZONE,
  data_visualizacao TIMESTAMP WITH TIME ZONE,
  data_assinatura TIMESTAMP WITH TIME ZONE,
  validade_dias INTEGER DEFAULT 365,
  data_vencimento TIMESTAMP WITH TIME ZONE,
  assinatura_url TEXT, -- Link para assinatura eletrônica
  documento_assinado_url TEXT, -- PDF final assinado
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 7. HISTÓRICO DE REVISÕES (BETO DOCS)
-- =====================================================
CREATE TABLE IF NOT EXISTS contract_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID REFERENCES contracts(id) ON DELETE CASCADE,
  versao INTEGER NOT NULL,
  conteudo TEXT NOT NULL,
  alterado_por UUID REFERENCES users(id),
  motivo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 8. TRANSAÇÕES FINANCEIRAS (BETO FINANCE)
-- =====================================================
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES contracts(id),
  tipo TEXT NOT NULL, -- pagamento, reembolso, taxa
  valor DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'pendente', -- pendente, pago, atrasado, cancelado
  metodo TEXT, -- cartao, pix, boleto
  stripe_payment_id TEXT,
  data_vencimento TIMESTAMP WITH TIME ZONE,
  data_pagamento TIMESTAMP WITH TIME ZONE,
  recorrente BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 9. TIMELINE UNIFICADA (Histórico de Atividades)
-- =====================================================
CREATE TABLE IF NOT EXISTS timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL, -- nota, tarefa, mensagem, pagamento, status_change, contrato
  titulo TEXT NOT NULL,
  descricao TEXT,
  metadata JSONB, -- Dados extras específicos do tipo
  user_id UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 10. MENSAGENS WHATSAPP (Integração futura)
-- =====================================================
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  message_text TEXT,
  direction TEXT NOT NULL, -- inbound, outbound
  status TEXT DEFAULT 'sent', -- sent, delivered, read, failed
  whatsapp_message_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 11. AUDIT LOG (Rastreamento de Mudanças)
-- =====================================================
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  acao TEXT NOT NULL, -- create, update, delete
  tabela TEXT NOT NULL,
  registro_id UUID,
  dados_anteriores JSONB,
  dados_novos JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 12. CONFIGURAÇÕES DO SISTEMA
-- =====================================================
CREATE TABLE IF NOT EXISTS system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT UNIQUE NOT NULL,
  valor JSONB NOT NULL,
  descricao TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ÍNDICES PARA PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_leads_pipeline_id ON leads_pipeline(pipeline_id);
CREATE INDEX IF NOT EXISTS idx_leads_responsavel ON leads_pipeline(responsavel_id);
CREATE INDEX IF NOT EXISTS idx_leads_lifecycle ON leads_pipeline(lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_responsavel ON tasks(responsavel_id);
CREATE INDEX IF NOT EXISTS idx_tasks_lead ON tasks(lead_id);
CREATE INDEX IF NOT EXISTS idx_timeline_lead ON timeline_events(lead_id);
CREATE INDEX IF NOT EXISTS idx_contracts_lead ON contracts(lead_id);
CREATE INDEX IF NOT EXISTS idx_transactions_lead ON transactions(lead_id);

-- =====================================================
-- RLS (Row Level Security) - Configurar depois
-- =====================================================
-- Por enquanto mantemos permissivo para desenvolvimento
-- Na produção, configurar políticas baseadas em user_id

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Política temporária permissiva (MUDAR EM PRODUÇÃO)
CREATE POLICY "Allow all for development" ON users FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON pipelines FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON tasks FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON contracts FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON transactions FOR ALL USING (true);
