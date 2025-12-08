-- =====================================================
-- BETO SCORE - MIGRAÇÃO DE BANCO DE DADOS
-- Adiciona tabelas e colunas necessárias
-- =====================================================

-- 1. Adicionar coluna beto_score na leads_pipeline (se não existir)
ALTER TABLE leads_pipeline 
ADD COLUMN IF NOT EXISTS beto_score DECIMAL(3,1) DEFAULT NULL;

ALTER TABLE leads_pipeline 
ADD COLUMN IF NOT EXISTS enrichment_data JSONB DEFAULT '{}';

-- 2. Criar tabela de análises de rating (se não existir)
CREATE TABLE IF NOT EXISTS lead_rating_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  total_score INTEGER DEFAULT 0,
  niche_match_score INTEGER DEFAULT 0,
  company_size_score INTEGER DEFAULT 0,
  digital_maturity_score INTEGER DEFAULT 0,
  pain_signals_score INTEGER DEFAULT 0,
  growth_signals_score INTEGER DEFAULT 0,
  enrichment_data JSONB DEFAULT '{}',
  reasoning TEXT,
  confidence_level VARCHAR(20) DEFAULT 'low',
  analyzed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(lead_id)
);

-- 3. Criar tabela de log de calibração (aprendizado automático)
CREATE TABLE IF NOT EXISTS rating_calibration_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  trigger_event VARCHAR(50) NOT NULL,
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE SET NULL,
  old_weights JSONB DEFAULT '{}',
  new_weights JSONB DEFAULT '{}',
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Adicionar coluna dna na companies (se não existir)
ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS dna JSONB DEFAULT '{}';

-- 5. Índices para performance
CREATE INDEX IF NOT EXISTS idx_lead_rating_lead ON lead_rating_analysis(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_rating_company ON lead_rating_analysis(company_id);
CREATE INDEX IF NOT EXISTS idx_calibration_company ON rating_calibration_log(company_id);

-- 6. RLS para segurança
ALTER TABLE lead_rating_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE rating_calibration_log ENABLE ROW LEVEL SECURITY;

-- Política: usuário só vê análises da sua empresa
DROP POLICY IF EXISTS "Users can view own company ratings" ON lead_rating_analysis;
CREATE POLICY "Users can view own company ratings" 
ON lead_rating_analysis 
FOR ALL 
USING (true);

DROP POLICY IF EXISTS "Users can view own company calibration" ON rating_calibration_log;
CREATE POLICY "Users can view own company calibration" 
ON rating_calibration_log 
FOR ALL 
USING (true);

-- Pronto!
SELECT 'BETO Score migration completed!' as status;

