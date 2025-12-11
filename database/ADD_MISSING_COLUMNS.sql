-- =====================================================
-- ADICIONAR COLUNAS FALTANTES NAS TABELAS
-- Execute este script no Supabase SQL Editor
-- =====================================================

-- 1. Adicionar coluna assigned_to na tabela tasks (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tasks' AND column_name = 'assigned_to'
    ) THEN
        ALTER TABLE tasks ADD COLUMN assigned_to UUID;
        CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
    END IF;
END $$;

-- 2. Adicionar coluna status na tabela tasks (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tasks' AND column_name = 'status'
    ) THEN
        ALTER TABLE tasks ADD COLUMN status TEXT DEFAULT 'pending';
        CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    END IF;
END $$;

-- 3. Adicionar coluna due_date na tabela tasks (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tasks' AND column_name = 'due_date'
    ) THEN
        ALTER TABLE tasks ADD COLUMN due_date TIMESTAMP WITH TIME ZONE;
        CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
    END IF;
END $$;

-- 4. Adicionar coluna user_id na tabela proactive_messages (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'proactive_messages' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE proactive_messages ADD COLUMN user_id UUID;
        CREATE INDEX IF NOT EXISTS idx_proactive_messages_user_id ON proactive_messages(user_id);
    END IF;
END $$;

-- 5. Adicionar coluna is_read na tabela proactive_messages (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'proactive_messages' AND column_name = 'is_read'
    ) THEN
        ALTER TABLE proactive_messages ADD COLUMN is_read BOOLEAN DEFAULT false;
    END IF;
END $$;

-- 6. Verificar colunas da tabela leads_pipeline
DO $$ 
BEGIN
    -- Adicionar coluna temperature se não existir
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'leads_pipeline' AND column_name = 'temperature'
    ) THEN
        ALTER TABLE leads_pipeline ADD COLUMN temperature TEXT DEFAULT 'COLD';
        CREATE INDEX IF NOT EXISTS idx_leads_temperature ON leads_pipeline(temperature);
    END IF;
END $$;

-- =====================================================
-- PRONTO! Execute e depois recarregue a página
-- =====================================================

-- Verificar se as colunas foram adicionadas
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('tasks', 'proactive_messages', 'leads_pipeline')
    AND column_name IN ('assigned_to', 'status', 'due_date', 'user_id', 'is_read', 'temperature')
ORDER BY table_name, column_name;
