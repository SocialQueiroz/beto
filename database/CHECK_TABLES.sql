-- =====================================================
-- VERIFICAR SE TABELAS EXISTEM
-- Execute este script no Supabase SQL Editor
-- =====================================================

-- Verificar se a tabela tasks existe
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public'
   AND table_name = 'tasks'
);

-- Verificar se a tabela leads_pipeline existe
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public'
   AND table_name = 'leads_pipeline'
);

-- Verificar se a tabela internal_meetings existe
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public'
   AND table_name = 'internal_meetings'
);

-- Listar TODAS as tabelas do schema public
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
