-- =====================================================
-- ATUALIZAR EMPRESA PARA EQUIPE MTC
-- Execute isso no Supabase SQL Editor
-- =====================================================

-- 1. Primeiro criar a coluna se não existir
ALTER TABLE companies ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false;

-- 2. Atualizar a empresa existente
UPDATE companies
SET 
  name = 'Equipe MTC',
  slug = 'mtc',
  plan = 'enterprise',
  onboarding_completed = true
WHERE id = (SELECT id FROM companies LIMIT 1);

-- 3. Verificar
SELECT id, name, slug, plan, onboarding_completed FROM companies;
