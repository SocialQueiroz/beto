-- =====================================================
-- TABELA: beto_notes
-- Notas internas e memória do Beto por empresa
-- =====================================================

CREATE TABLE IF NOT EXISTS beto_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  
  -- Tipo de nota
  note_type VARCHAR(50) NOT NULL DEFAULT 'general',
  -- Opções: general, lead_context, user_preference, task_memory, attachment_tracking
  
  -- Conteúdo
  title VARCHAR(255),
  content TEXT NOT NULL,
  
  -- Metadados
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE SET NULL,
  context JSONB DEFAULT '{}',
  
  -- Controle
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_beto_notes_company ON beto_notes(company_id);
CREATE INDEX IF NOT EXISTS idx_beto_notes_type ON beto_notes(note_type);
CREATE INDEX IF NOT EXISTS idx_beto_notes_user ON beto_notes(user_id);

-- RLS
ALTER TABLE beto_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company notes"
ON beto_notes FOR SELECT
USING (company_id IN (
  SELECT company_id FROM users WHERE id = auth.uid()
));

CREATE POLICY "Users can insert notes"
ON beto_notes FOR INSERT
WITH CHECK (company_id IN (
  SELECT company_id FROM users WHERE id = auth.uid()
));

CREATE POLICY "Users can update notes"
ON beto_notes FOR UPDATE
USING (company_id IN (
  SELECT company_id FROM users WHERE id = auth.uid()
));

-- Comentários
COMMENT ON TABLE beto_notes IS 'Memória persistente do Beto - notas, preferências e contextos';
COMMENT ON COLUMN beto_notes.note_type IS 'general, lead_context, user_preference, task_memory, attachment_tracking';
