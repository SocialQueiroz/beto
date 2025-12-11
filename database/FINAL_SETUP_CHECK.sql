-- =====================================================
-- SCRIPT FINAL - GARANTIR TODAS AS COLUNAS NECESSÁRIAS
-- Execute este script no Supabase SQL Editor
-- =====================================================

-- =====================================================
-- 1. TABELA COMPANIES - Campos para onboarding e setup
-- =====================================================

DO $$ 
BEGIN
    -- Campo: onboarding_completed
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'companies' AND column_name = 'onboarding_completed'
    ) THEN
        ALTER TABLE companies ADD COLUMN onboarding_completed BOOLEAN DEFAULT false;
    END IF;
    
    -- Campo: setup_completed
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'companies' AND column_name = 'setup_completed'
    ) THEN
        ALTER TABLE companies ADD COLUMN setup_completed BOOLEAN DEFAULT false;
    END IF;
    
    -- Campo: setup_completed_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'companies' AND column_name = 'setup_completed_at'
    ) THEN
        ALTER TABLE companies ADD COLUMN setup_completed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Campo: dna (DNA da empresa - entrevista)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'companies' AND column_name = 'dna'
    ) THEN
        ALTER TABLE companies ADD COLUMN dna JSONB DEFAULT '{}';
    END IF;
    
    -- Campo: settings (configurações)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'companies' AND column_name = 'settings'
    ) THEN
        ALTER TABLE companies ADD COLUMN settings JSONB DEFAULT '{}';
    END IF;
END $$;

-- =====================================================
-- 2. TABELA PROFILES - Campos para primeiro login
-- =====================================================

DO $$ 
BEGIN
    -- Campo: first_login
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'first_login'
    ) THEN
        ALTER TABLE profiles ADD COLUMN first_login BOOLEAN DEFAULT true;
    END IF;
    
    -- Campo: password_changed
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'password_changed'
    ) THEN
        ALTER TABLE profiles ADD COLUMN password_changed BOOLEAN DEFAULT false;
    END IF;
    
    -- Campo: company_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'company_id'
    ) THEN
        ALTER TABLE profiles ADD COLUMN company_id UUID REFERENCES companies(id);
        CREATE INDEX IF NOT EXISTS idx_profiles_company_id ON profiles(company_id);
    END IF;
    
    -- Campo: role
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'role'
    ) THEN
        ALTER TABLE profiles ADD COLUMN role TEXT DEFAULT 'member';
    END IF;
END $$;

-- =====================================================
-- 3. TABELA TEAM_MEMBERS - Campos para colaboradores
-- =====================================================

DO $$ 
BEGIN
    -- Campo: first_login
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'team_members' AND column_name = 'first_login'
    ) THEN
        ALTER TABLE team_members ADD COLUMN first_login BOOLEAN DEFAULT true;
    END IF;
    
    -- Campo: password_changed
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'team_members' AND column_name = 'password_changed'
    ) THEN
        ALTER TABLE team_members ADD COLUMN password_changed BOOLEAN DEFAULT false;
    END IF;
    
    -- Campo: is_company_admin
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'team_members' AND column_name = 'is_company_admin'
    ) THEN
        ALTER TABLE team_members ADD COLUMN is_company_admin BOOLEAN DEFAULT false;
    END IF;
    
    -- Campo: is_owner
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'team_members' AND column_name = 'is_owner'
    ) THEN
        ALTER TABLE team_members ADD COLUMN is_owner BOOLEAN DEFAULT false;
    END IF;
END $$;

-- =====================================================
-- 4. TABELA SECTORS - Campos para setores
-- =====================================================

DO $$ 
BEGIN
    -- Campo: leader_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'sectors' AND column_name = 'leader_id'
    ) THEN
        ALTER TABLE sectors ADD COLUMN leader_id UUID;
        CREATE INDEX IF NOT EXISTS idx_sectors_leader_id ON sectors(leader_id);
    END IF;
    
    -- Campo: description
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'sectors' AND column_name = 'description'
    ) THEN
        ALTER TABLE sectors ADD COLUMN description TEXT;
    END IF;
END $$;

-- =====================================================
-- 5. VERIFICAÇÃO FINAL
-- =====================================================

-- Verificar todas as colunas críticas
SELECT 
    'companies' as tabela,
    column_name,
    data_type,
    '✅' as status
FROM information_schema.columns
WHERE table_name = 'companies' 
    AND column_name IN ('onboarding_completed', 'setup_completed', 'setup_completed_at', 'dna', 'settings')

UNION ALL

SELECT 
    'profiles' as tabela,
    column_name,
    data_type,
    '✅' as status
FROM information_schema.columns
WHERE table_name = 'profiles' 
    AND column_name IN ('first_login', 'password_changed', 'company_id', 'role')

UNION ALL

SELECT 
    'team_members' as tabela,
    column_name,
    data_type,
    '✅' as status
FROM information_schema.columns
WHERE table_name = 'team_members' 
    AND column_name IN ('first_login', 'password_changed', 'is_company_admin', 'is_owner')

UNION ALL

SELECT 
    'sectors' as tabela,
    column_name,
    data_type,
    '✅' as status
FROM information_schema.columns
WHERE table_name = 'sectors' 
    AND column_name IN ('leader_id', 'description')

ORDER BY tabela, column_name;

-- =====================================================
-- PRONTO! Se todas as colunas aparecerem, está 100% OK!
-- =====================================================
