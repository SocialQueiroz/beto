-- =====================================================
-- CRIAR/ATUALIZAR TABELA CHARGES
-- Este script funciona se a tabela já existe ou não
-- =====================================================

-- Opção 1: Se a tabela NÃO existe, criar
CREATE TABLE IF NOT EXISTS charges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  lead_id UUID,
  value DECIMAL(12,2) NOT NULL DEFAULT 0,
  due_date DATE NOT NULL DEFAULT CURRENT_DATE,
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

-- Opção 2: Se a tabela JÁ existe, adicionar colunas faltantes
ALTER TABLE charges ADD COLUMN IF NOT EXISTS company_id UUID;
ALTER TABLE charges ADD COLUMN IF NOT EXISTS lead_id UUID;
ALTER TABLE charges ADD COLUMN IF NOT EXISTS billing_type VARCHAR(50) DEFAULT 'UNDEFINED';
ALTER TABLE charges ADD COLUMN IF NOT EXISTS asaas_id VARCHAR(100);
ALTER TABLE charges ADD COLUMN IF NOT EXISTS invoice_url TEXT;
ALTER TABLE charges ADD COLUMN IF NOT EXISTS bank_slip_url TEXT;
ALTER TABLE charges ADD COLUMN IF NOT EXISTS pix_code TEXT;
ALTER TABLE charges ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE charges ADD COLUMN IF NOT EXISTS paid_value DECIMAL(12,2);

-- Criar índices (ignora se já existem)
CREATE INDEX IF NOT EXISTS idx_charges_company ON charges(company_id);
CREATE INDEX IF NOT EXISTS idx_charges_lead ON charges(lead_id);

-- Habilitar RLS
ALTER TABLE charges ENABLE ROW LEVEL SECURITY;

-- Política permissiva
DROP POLICY IF EXISTS allow_all ON charges;
CREATE POLICY allow_all ON charges FOR ALL USING (true) WITH CHECK (true);

-- Verificar
SELECT 'Tabela charges OK!' as status;
