-- =====================================================
-- BETO CRM - TABELAS DE EQUIPE (Avisos, Pastas, Arquivos)
-- Execute no Supabase SQL Editor
-- =====================================================

-- Tabela de Avisos da Equipe
CREATE TABLE IF NOT EXISTS team_announcements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  author_id UUID,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  priority VARCHAR(20) DEFAULT 'normal', -- normal, high
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Pastas
CREATE TABLE IF NOT EXISTS team_folders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  owner_id UUID,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(20) DEFAULT '#8b5cf6',
  parent_folder_id UUID, -- Para subpastas
  drive_folder_id VARCHAR(255), -- ID da pasta no Google Drive
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Arquivos
CREATE TABLE IF NOT EXISTS team_files (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID,
  folder_id UUID,
  uploaded_by UUID,
  name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100),
  file_size BIGINT,
  drive_file_id VARCHAR(255), -- ID do arquivo no Google Drive
  drive_url TEXT, -- URL para abrir no Drive
  download_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_announcements_company ON team_announcements(company_id);
CREATE INDEX IF NOT EXISTS idx_folders_company ON team_folders(company_id);
CREATE INDEX IF NOT EXISTS idx_files_folder ON team_files(folder_id);
CREATE INDEX IF NOT EXISTS idx_files_company ON team_files(company_id);

-- Habilitar RLS
ALTER TABLE team_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_files ENABLE ROW LEVEL SECURITY;

-- Políticas permissivas (para desenvolvimento)
DROP POLICY IF EXISTS allow_all ON team_announcements;
CREATE POLICY allow_all ON team_announcements FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON team_folders;
CREATE POLICY allow_all ON team_folders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS allow_all ON team_files;
CREATE POLICY allow_all ON team_files FOR ALL USING (true) WITH CHECK (true);

-- Verificar
SELECT 'Tabelas de equipe criadas com sucesso!' as status;
