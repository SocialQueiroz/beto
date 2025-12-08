-- =====================================================
-- RESET DE SENHAS - BETO CRM
-- Reseta todas as senhas para: 123456789
-- =====================================================

-- Resetar senhas de todos os team_members
UPDATE team_members 
SET 
  password_hash = '123456789',
  must_change_password = false
WHERE 1=1;

-- Verificar usuários após update
SELECT id, email, full_name, role, must_change_password 
FROM team_members;
