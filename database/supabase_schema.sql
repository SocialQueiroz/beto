-- ============================================
-- BETO CRM - SCHEMA SIMPLIFICADO V2
-- ============================================

-- 1. Criar tabela de Tags
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  color TEXT DEFAULT '#8b5cf6',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Criar tabela de Membros da Equipe (separada do auth.users)
DROP TABLE IF EXISTS team_members CASCADE;
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL DEFAULT '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  full_name TEXT,
  role TEXT DEFAULT 'member',
  avatar_url TEXT,
  must_change_password BOOLEAN DEFAULT TRUE,
  is_online BOOLEAN DEFAULT FALSE,
  last_seen TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Adicionar colunas em leads_pipeline
DO $$ 
BEGIN
  -- tag_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='leads_pipeline' AND column_name='tag_id') THEN
    ALTER TABLE leads_pipeline ADD COLUMN tag_id UUID REFERENCES tags(id);
  END IF;
  
  -- assigned_to
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='leads_pipeline' AND column_name='assigned_to') THEN
    ALTER TABLE leads_pipeline ADD COLUMN assigned_to UUID REFERENCES team_members(id);
  END IF;
END $$;

-- 4. Índices
CREATE INDEX IF NOT EXISTS idx_leads_tag ON leads_pipeline(tag_id);
CREATE INDEX IF NOT EXISTS idx_leads_assigned ON leads_pipeline(assigned_to);

-- 5. RLS
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for team" ON team_members;
DROP POLICY IF EXISTS "Allow all for tags" ON tags;

CREATE POLICY "Allow all for team" ON team_members FOR ALL USING (true);
CREATE POLICY "Allow all for tags" ON tags FOR ALL USING (true);

-- 6. Inserir tags padrão
INSERT INTO tags (name, color) VALUES 
  ('Clínicas', '#8b5cf6'),
  ('Consultórios', '#3b82f6'),
  ('Hospitais', '#10b981'),
  ('Laboratórios', '#f59e0b')
ON CONFLICT (name) DO NOTHING;

-- 7. Inserir membros da equipe
INSERT INTO team_members (email, password_hash, full_name, role, must_change_password) VALUES 
  ('dev.leocosta@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Leonardo Costa', 'admin', true),
  ('social.queirozz@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Queiroz', 'manager', true),
  ('samuel.palves29@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Samuel Alves', 'member', true)
ON CONFLICT (email) DO NOTHING;

-- 8. Atualizar leads existentes
UPDATE leads_pipeline 
SET tag_id = (SELECT id FROM tags WHERE name = 'Clínicas' LIMIT 1)
WHERE tag_id IS NULL;
