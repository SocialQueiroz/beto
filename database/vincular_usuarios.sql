-- =====================================================
-- VINCULAR USUÁRIOS À EMPRESA MTC
-- =====================================================

-- Pegar o ID da empresa MTC
DO $$
DECLARE
  mtc_id UUID;
BEGIN
  SELECT id INTO mtc_id FROM companies WHERE slug = 'mtc';
  
  -- Vincular TODOS os team_members à MTC
  UPDATE team_members 
  SET company_id = mtc_id
  WHERE company_id IS NULL OR company_id != mtc_id;
  
  RAISE NOTICE 'Usuários vinculados à MTC! ID: %', mtc_id;
END $$;

-- Verificar
SELECT tm.id, tm.full_name, tm.email, tm.company_id, c.name as company_name
FROM team_members tm
LEFT JOIN companies c ON c.id = tm.company_id;
