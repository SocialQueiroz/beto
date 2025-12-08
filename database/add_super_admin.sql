-- =====================================================
-- ADICIONAR SUPER ADMIN COM EMAIL CORRETO
-- =====================================================

-- Primeiro, deletar o registro antigo se existir
DELETE FROM super_admins WHERE email = 'social.queiroz@gmail.com';

-- Inserir super admin com email correto
INSERT INTO super_admins (email, full_name, password_hash, is_active)
VALUES ('social.queirozz@gmail.com', 'Queiroz', '123456789', true)
ON CONFLICT (email) DO UPDATE SET password_hash = '123456789', is_active = true;

-- Verificar
SELECT * FROM super_admins;
