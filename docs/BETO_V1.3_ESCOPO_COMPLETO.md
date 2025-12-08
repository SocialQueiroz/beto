# 🚀 BETO V1.3 - ESCOPO COMPLETO DE DESENVOLVIMENTO

**Data:** 07/12/2024  
**Versão:** 1.3 (SaaS Multi-Tenant)  
**Status:** 📋 Planejamento Aprovado  

---

## 📊 ANÁLISE DO ESTADO ATUAL

### Tecnologias Atuais
- **Frontend:** Vanilla JS + Vite + React (híbrido)
- **Banco de Dados:** Supabase (PostgreSQL)
- **APIs Integradas:** 
  - Groq (chat IA - substituir por OpenAI)
  - Asaas (pagamentos)
  - Evolution API (WhatsApp)
- **Autenticação:** Simples via localStorage (team_members)

### Estrutura de Dados Atual (40 tabelas)
- `leads_pipeline` - Leads principais
- `team_members` - Membros da equipe
- `users` - Usuários do sistema
- `pipelines` - Fluxos de vendas
- `contracts`, `contract_templates`, `contract_revisions` - Contratos
- `transactions`, `charges` - Financeiro
- `tasks` - Tarefas
- `tags` - Tags de categorização
- `timeline_events` - Histórico
- `whatsapp_messages` - Mensagens WhatsApp
- `beto_v1_3_*` - Scoring e análise de leads
- `mta_*` - Mateus Agent (automação)
- `system_settings` - Configurações

### Problemas Identificados
1. ❌ **Single-Tenant:** Apenas uma empresa pode usar
2. ❌ **APIs Hardcoded:** Chaves fixas no código
3. ❌ **Sem Responsividade:** Não funciona em mobile
4. ❌ **Sem Rating Inteligente:** Score 0-10 básico
5. ❌ **Sem Follow-up Automático**
6. ❌ **Configurações Limitadas**
7. ❌ **Pipelines Não Customizáveis**
8. ❌ **Ordenação Inexistente na Lista**

---

## 🎯 ESCOPO V1.3 - 12 GRANDES MÓDULOS

---

## 📦 MÓDULO 1: MULTI-TENANT (SaaS)

### 1.1 Sistema de Empresas (Companies)

**Novas Tabelas:**
```sql
-- Tabela principal de empresas
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL, -- URL amigável: mastersm
  logo_url TEXT,
  plan TEXT DEFAULT 'free', -- free, starter, pro, enterprise
  plan_expires_at TIMESTAMP WITH TIME ZONE,
  settings JSONB DEFAULT '{}', -- Configurações gerais
  dna JSONB DEFAULT '{}', -- DNA da empresa (entrevista)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true
);

-- Configuração de APIs por empresa
CREATE TABLE company_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  integration_type TEXT NOT NULL, -- openai, evolution, asaas, email
  config JSONB NOT NULL, -- { apiKey: "xxx", instanceName: "yyy" }
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(company_id, integration_type)
);

-- Instâncias do Evolution por empresa
CREATE TABLE evolution_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  instance_name TEXT NOT NULL,
  instance_id TEXT, -- ID retornado pela Evolution API
  qr_code TEXT, -- Base64 do QR Code
  status TEXT DEFAULT 'disconnected', -- disconnected, connecting, connected
  phone_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  connected_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(company_id, instance_name)
);
```

### 1.2 Sistema de Usuários por Empresa

**Alterações na tabela team_members:**
```sql
ALTER TABLE team_members 
  ADD COLUMN company_id UUID REFERENCES companies(id),
  ADD COLUMN is_owner BOOLEAN DEFAULT false,
  ADD COLUMN custom_role_id UUID,
  ADD COLUMN permissions JSONB DEFAULT '{}',
  ADD COLUMN onboarding_completed BOOLEAN DEFAULT false,
  ADD COLUMN interview_data JSONB DEFAULT '{}'; -- Respostas da entrevista
```

### 1.3 Cargos Customizáveis

**Nova Tabela:**
```sql
CREATE TABLE company_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#8b5cf6',
  permissions JSONB NOT NULL, -- { leads: true, pipeline: true, contracts: false, finance: false, settings: false, beto: true }
  can_create_users BOOLEAN DEFAULT false,
  can_edit_settings BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Estrutura de Permissões:**
```json
{
  "pages": {
    "leads": { "view": true, "create": true, "edit": true, "delete": false },
    "pipeline": { "view": true, "move": true },
    "tasks": { "view": true, "create": true, "complete": true },
    "contracts": { "view": false },
    "finance": { "view": false },
    "analytics": { "view": true },
    "calendar": { "view": true },
    "beto": { "view": true },
    "settings": { "view": false }
  },
  "features": {
    "import_csv": false,
    "export_data": false,
    "create_users": false,
    "manage_integrations": false
  }
}
```

### 1.4 Banco de Dados Isolado

**Estratégia:** Row Level Security (RLS) no Supabase

**RLS para TODAS as tabelas:**
```sql
-- Adicionar company_id em todas as tabelas de dados
ALTER TABLE leads_pipeline ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE pipelines ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE contracts ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE tasks ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE tags ADD COLUMN company_id UUID REFERENCES companies(id);
-- ... (todas as outras)

-- Políticas de segurança
CREATE POLICY "Users can only see their company data" ON leads_pipeline
  FOR ALL USING (
    company_id = (
      SELECT company_id FROM team_members 
      WHERE id = auth.uid()
    )
  );
```

### 1.5 Fluxo de Cadastro de Empresa

**Telas Necessárias:**
1. **Página de Registro:** `/register`
   - Nome da empresa
   - Email do líder
   - Senha (padrão ou customizada)
   - Botão "Criar Conta"

2. **Pós-Registro:**
   - Criar registro em `companies`
   - Criar registro em `team_members` (owner)
   - Gerar pipelines padrão
   - Redirecionar para Onboarding (Entrevista)

---

## 📦 MÓDULO 2: ANÁLISE DE RATING (0-1000)

### 2.1 Sistema de Pontuação Avançado

**Nova Tabela:**
```sql
CREATE TABLE lead_rating_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id),
  
  -- Score Total (0-1000)
  total_score INTEGER DEFAULT 0,
  
  -- Breakdown por categoria (cada uma até 200 pontos)
  niche_match_score INTEGER DEFAULT 0,
  company_size_score INTEGER DEFAULT 0,
  digital_maturity_score INTEGER DEFAULT 0,
  pain_signals_score INTEGER DEFAULT 0,
  growth_signals_score INTEGER DEFAULT 0,
  
  -- Dados pesquisados
  enrichment_data JSONB DEFAULT '{}', -- Todos os dados coletados
  data_sources TEXT[], -- ['econodata', 'google', 'reclameaqui', 'cnpj.ws']
  
  -- Metadados
  reasoning TEXT, -- Justificativa da IA
  confidence_level TEXT, -- high, medium, low
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  needs_reanalysis BOOLEAN DEFAULT false,
  
  UNIQUE(lead_id)
);
```

### 2.2 Pesquisa na Internet (APIs Gratuitas)

**APIs a serem integradas:**
1. **Jina Reader** - Converter HTML em texto limpo
   - URL: `https://r.jina.ai/{url}`
   - Gratuito até certo limite

2. **CNPJ.ws** - Dados de CNPJ brasileiro (gratuito)
   - URL: `https://publica.cnpj.ws/cnpj/{cnpj}`

3. **Google Custom Search** - Busca geral (100 buscas/dia grátis)

4. **ReclameAqui Scraping** - Via Jina Reader

5. **LinkedIn Public** - Quando disponível

**Serviço de Enriquecimento:**
```javascript
// js/services/EnrichmentService.js
export const EnrichmentService = {
  async enrichLead(lead) {
    const data = {};
    
    // 1. Buscar CNPJ
    if (lead.cnpj) {
      data.cnpj_data = await this.fetchCNPJ(lead.cnpj);
    }
    
    // 2. Pesquisar na internet
    const searchResults = await this.searchGoogle(lead.title);
    
    // 3. Processar cada resultado com Jina
    for (const result of searchResults.slice(0, 5)) {
      const content = await this.fetchWithJina(result.url);
      data.web_content.push({ url: result.url, content });
    }
    
    // 4. Enviar para OpenAI analisar
    const analysis = await this.analyzeWithAI(lead, data);
    
    // 5. Salvar e retornar
    return await this.saveAnalysis(lead.id, analysis);
  },
  
  async fetchWithJina(url) {
    const response = await fetch(`https://r.jina.ai/${url}`);
    return await response.text();
  }
};
```

### 2.3 Critérios de Pontuação (100 Critérios)

**Estrutura de Critérios:**
```sql
CREATE TABLE rating_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id), -- NULL = global
  category TEXT NOT NULL, -- niche_match, company_size, digital_maturity, pain_signals, growth_signals
  name TEXT NOT NULL,
  description TEXT,
  max_points INTEGER DEFAULT 10,
  condition JSONB NOT NULL, -- { type: "field_equals", field: "porte", value: "MEI" }
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Exemplos de Critérios:**
```json
[
  { "category": "company_size", "name": "Porte MEI", "points": 5, "condition": { "field": "porte", "equals": "MEI" } },
  { "category": "company_size", "name": "Porte Médio/Grande", "points": 20, "condition": { "field": "employees", "gte": 50 } },
  { "category": "digital_maturity", "name": "Tem Website", "points": 15, "condition": { "field": "has_website", "equals": true } },
  { "category": "digital_maturity", "name": "Tem Google Meu Negócio", "points": 10, "condition": { "field": "google_rating", "exists": true } },
  { "category": "pain_signals", "name": "Reclamações Reclame Aqui", "points": -20, "condition": { "field": "reclame_aqui_score", "lte": 6 } },
  { "category": "growth_signals", "name": "Contratando no LinkedIn", "points": 25, "condition": { "field": "has_open_positions", "equals": true } }
]
```

### 2.4 Auto-Calibração de Pesos

**Tabela de Histórico:**
```sql
CREATE TABLE rating_calibration_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  trigger_event TEXT, -- status_change, deal_closed, deal_lost
  lead_id UUID,
  old_weights JSONB,
  new_weights JSONB,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Lógica de Calibração:**
```javascript
// Quando um lead fecha venda
async function onDealClosed(lead) {
  // Pegar perfil do lead
  const profile = lead.enrichment_data;
  
  // Analisar similaridades com outros deals fechados
  const closedDeals = await getClosedDeals(lead.company_id);
  
  // Encontrar padrões comuns
  const patterns = findCommonPatterns(closedDeals);
  
  // Ajustar pesos dos critérios que aparecem mais
  await adjustCriteriaWeights(patterns);
}
```

---

## 📦 MÓDULO 3: DISPARO TOP 15

### 3.1 Campanhas Automáticas

**Nova Tabela:**
```sql
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  name TEXT NOT NULL,
  type TEXT DEFAULT 'top_15', -- top_15, followup, custom
  status TEXT DEFAULT 'draft', -- draft, scheduled, running, completed, paused
  
  -- Configurações
  config JSONB DEFAULT '{
    "max_leads": 15,
    "filter_uncontacted_only": true,
    "min_rating": 0,
    "channels": ["whatsapp"]
  }',
  
  -- Agendamento
  scheduled_at TIMESTAMP WITH TIME ZONE,
  optimal_timing BOOLEAN DEFAULT true, -- Beto define horário
  
  -- Estatísticas
  total_sent INTEGER DEFAULT 0,
  total_delivered INTEGER DEFAULT 0,
  total_responses INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  executed_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE campaign_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads_pipeline(id),
  
  -- Mensagem
  message_content TEXT,
  message_type TEXT DEFAULT 'text', -- text, audio, image
  
  -- Status
  status TEXT DEFAULT 'pending', -- pending, sent, delivered, read, responded, failed
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  
  -- Resposta
  response_text TEXT,
  response_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 3.2 Horário Inteligente

**Lógica:**
```javascript
async function calculateOptimalTime(lead, companyDNA) {
  // Fatores a considerar:
  // 1. Nicho do lead (restaurantes = antes do rush, escritórios = manhã)
  // 2. Histórico de respostas do nicho
  // 3. Dia da semana
  // 4. Fuso horário da cidade
  
  const niche = lead.enrichment_data?.niche;
  const city = lead.city;
  
  // Buscar padrões de resposta
  const responsePatterns = await getResponsePatterns(companyDNA.company_id, niche);
  
  // Retornar horário com maior taxa de resposta
  return responsePatterns.best_hour || '10:00';
}
```

### 3.3 Mensagem Customizada por IA

**Prompt para Geração:**
```javascript
const generateMessagePrompt = (lead, companyDNA) => `
Você é um SDR experiente. Crie uma mensagem de primeiro contato para WhatsApp.

SOBRE A EMPRESA QUE VOCÊ REPRESENTA:
- Nome: ${companyDNA.company_name}
- O que vende: ${companyDNA.product_service}
- GOL (objetivo): ${companyDNA.goal}
- Tom de voz: ${companyDNA.tone} (formal/informal/amigável)

SOBRE O LEAD:
- Empresa: ${lead.title}
- Cidade: ${lead.city}
- Nicho: ${lead.enrichment_data?.niche}
- Tamanho: ${lead.enrichment_data?.company_size}
- Dores detectadas: ${lead.enrichment_data?.pain_points}
- Sinais de crescimento: ${lead.enrichment_data?.growth_signals}

REGRAS:
1. Mensagem curta (máximo 3 parágrafos)
2. Personalizada para este lead específico
3. Sem parecer robô
4. Termine com pergunta aberta
5. Use emoji com moderação

RETORNE APENAS A MENSAGEM, SEM EXPLICAÇÕES.
`;
```

---

## 📦 MÓDULO 4: FOLLOW-UP AUTOMÁTICO

### 4.1 Sistema de Follow-up

**Nova Tabela:**
```sql
CREATE TABLE followup_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  lead_id UUID REFERENCES leads_pipeline(id),
  
  -- Configuração
  followup_number INTEGER DEFAULT 1, -- 1º, 2º, 3º follow-up
  scheduled_at TIMESTAMP WITH TIME ZONE,
  interval_days INTEGER DEFAULT 3,
  
  -- Status
  status TEXT DEFAULT 'pending', -- pending, sent, cancelled, responded
  message_content TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sent_at TIMESTAMP WITH TIME ZONE
);
```

### 4.2 Regras de Follow-up

**Configuração por Empresa:**
```json
{
  "followup_rules": {
    "hot_leads": {
      "interval_days": 1,
      "max_attempts": 5,
      "stop_on_response": true
    },
    "warm_leads": {
      "interval_days": 3,
      "max_attempts": 4,
      "stop_on_response": true
    },
    "cold_leads": {
      "interval_days": 7,
      "max_attempts": 2,
      "stop_on_response": true
    }
  }
}
```

---

## 📦 MÓDULO 5: INTERPRETAÇÃO DE TEMPERATURA

### 5.1 Análise Automática de Temperatura

**Lógica de Temperatura:**
```javascript
async function calculateLeadTemperature(lead, interactions) {
  let score = 0;
  
  // Fatores POSITIVOS (+)
  if (interactions.responded_within_24h) score += 30;
  if (interactions.asked_about_price) score += 20;
  if (interactions.requested_demo) score += 25;
  if (interactions.multiple_responses) score += 15;
  if (interactions.positive_sentiment) score += 10;
  
  // Fatores NEGATIVOS (-)
  if (interactions.days_without_response > 7) score -= 20;
  if (interactions.negative_sentiment) score -= 15;
  if (interactions.said_not_interested) score -= 50;
  
  // Classificação
  if (score >= 50) return 'HOT';
  if (score >= 25) return 'WARM';
  return 'COLD';
}
```

### 5.2 Histórico de Mudanças

**Nova Tabela:**
```sql
CREATE TABLE temperature_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id),
  old_temperature TEXT,
  new_temperature TEXT,
  reason TEXT, -- "Respondeu em menos de 24h", "7 dias sem resposta"
  changed_by TEXT, -- 'system' ou user_id
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## 📦 MÓDULO 6: MIGRAÇÃO PARA OPENAI

### 6.1 Substituir Groq por OpenAI

**Alterar config.js:**
```javascript
export const CONFIG = {
  openai: {
    apiKey: 'sk-proj-xxx', // Será dinâmico por empresa
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1'
  },
  // Manter Groq apenas para transcrição
  groq: {
    apiKey: 'gsk_xxx',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'whisper-large-v3' // Para transcrição de áudio
  }
};
```

### 6.2 Serviço de IA Unificado

**Novo Serviço:**
```javascript
// js/services/AIService.js
export const AIService = {
  async chat(messages, options = {}) {
    const company = await getCompanyConfig();
    const apiKey = company.integrations.openai?.apiKey || CONFIG.openai.apiKey;
    
    const response = await fetch(`${CONFIG.openai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: options.model || 'gpt-4o-mini',
        messages,
        temperature: options.temperature || 0.7,
        max_tokens: options.max_tokens || 1000
      })
    });
    
    return await response.json();
  },
  
  async transcribeAudio(audioBlob) {
    // Usar Groq Whisper para transcrição
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-large-v3');
    
    const response = await fetch(`${CONFIG.groq.baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CONFIG.groq.apiKey}`
      },
      body: formData
    });
    
    return await response.json();
  }
};
```

---

## 📦 MÓDULO 7: CONFIGURAÇÕES AVANÇADAS

### 7.1 Nova Página de Configurações

**Seções:**
1. **👤 Meu Perfil** (já existe)
2. **🏢 Minha Empresa** (NOVO)
3. **🎨 Aparência** (NOVO - temas)
4. **🔌 Integrações** (NOVO)
5. **👥 Equipe e Cargos** (NOVO)
6. **📊 Regras do BETO** (NOVO)
7. **📥 Importação** (já existe)

### 7.2 Estrutura de Configurações

**Temas Disponíveis:**
```javascript
const THEMES = {
  dark: {
    name: 'Escuro',
    bg_primary: '#0a0a0f',
    bg_secondary: '#1a1a2e',
    text_primary: '#ffffff',
    accent: '#8b5cf6'
  },
  light: {
    name: 'Claro',
    bg_primary: '#f8f9fa',
    bg_secondary: '#ffffff',
    text_primary: '#1a1a2e',
    accent: '#8b5cf6'
  },
  purple: {
    name: 'Roxo Neon',
    bg_primary: '#0f0a1a',
    bg_secondary: '#1a0f2e',
    text_primary: '#e0d4f7',
    accent: '#a855f7'
  }
};
```

### 7.3 Configurações do BETO

**Opções Configuráveis:**
```json
{
  "beto_config": {
    "auto_temperature": true,
    "auto_followup": true,
    "followup_interval_hot": 1,
    "followup_interval_warm": 3,
    "followup_interval_cold": 7,
    "lead_cold_after_days": 7,
    "notifications_enabled": true,
    "daily_top15_enabled": true,
    "top15_time": "10:00",
    "ai_model": "gpt-4o-mini",
    "auto_enrichment": true
  }
}
```

---

## 📦 MÓDULO 8: RESPONSIVIDADE

### 8.1 Breakpoints

```css
/* Breakpoints */
:root {
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
}

/* Mobile First */
@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    left: -280px;
    transition: left 0.3s ease;
    z-index: 1000;
  }
  
  .sidebar.open {
    left: 0;
  }
  
  .leads-table {
    display: block;
    overflow-x: auto;
  }
  
  .leads-table th,
  .leads-table td {
    white-space: nowrap;
    padding: 8px;
  }
  
  .page-header {
    flex-direction: column;
    gap: 16px;
  }
  
  .filters-bar {
    flex-wrap: wrap;
  }
  
  .kanban-board {
    flex-direction: column;
  }
}
```

### 8.2 Componentes Responsivos

**Lista de Leads Mobile:**
- Cards ao invés de tabela
- Swipe actions (editar, deletar)
- Filtros em modal/drawer

**Pipeline Mobile:**
- Scroll horizontal
- Cards compactos
- Swipe entre colunas

---

## 📦 MÓDULO 9: ORDENAÇÃO DA LISTA

### 9.1 Colunas Ordenáveis

**Implementação:**
```javascript
let sortConfig = { column: 'data_cadastro', direction: 'desc' };

function renderTableHeader() {
  return `
    <thead>
      <tr>
        <th class="sortable" data-column="mtc_id">
          ID ${getSortIcon('mtc_id')}
        </th>
        <th class="sortable" data-column="title">
          Lead ${getSortIcon('title')}
        </th>
        <th class="sortable" data-column="status_contato">
          Status ${getSortIcon('status_contato')}
        </th>
        <th class="sortable" data-column="temperatura_lead">
          Temperatura ${getSortIcon('temperatura_lead')}
        </th>
        <th class="sortable" data-column="beto_score">
          BETO Score ${getSortIcon('beto_score')}
        </th>
        <th class="sortable" data-column="total_score">
          Avaliação ${getSortIcon('total_score')}
        </th>
        <th>Telefone</th>
        <th>Ações</th>
      </tr>
    </thead>
  `;
}

function sortLeads(column) {
  if (sortConfig.column === column) {
    sortConfig.direction = sortConfig.direction === 'asc' ? 'desc' : 'asc';
  } else {
    sortConfig.column = column;
    sortConfig.direction = 'asc';
  }
  
  filteredLeads.sort((a, b) => {
    let valA = a[column];
    let valB = b[column];
    
    // Tratamento especial por tipo
    if (typeof valA === 'string') {
      valA = valA.toLowerCase();
      valB = valB.toLowerCase();
    }
    
    if (sortConfig.direction === 'asc') {
      return valA > valB ? 1 : -1;
    } else {
      return valA < valB ? 1 : -1;
    }
  });
  
  renderTable();
}
```

---

## 📦 MÓDULO 10: ALERTAS AUTOMÁTICOS

### 10.1 Sistema de Notificações

**Nova Tabela:**
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  user_id UUID REFERENCES team_members(id), -- NULL = todos
  
  type TEXT NOT NULL, -- alert, info, success, warning
  title TEXT NOT NULL,
  message TEXT,
  
  -- Contexto
  related_lead_id UUID,
  related_task_id UUID,
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 10.2 Tipos de Alertas

**Alertas Automáticos:**
1. 🔴 **Lead Esfriando:** "Lead X não responde há 5 dias"
2. 🔥 **Lead Quente Novo:** "Lead Y respondeu e parece interessado"
3. 📅 **Follow-up Pendente:** "3 follow-ups agendados para hoje"
4. 💰 **Oportunidade:** "Lead Z com score 850/1000 não foi contatado"
5. ⚠️ **Atenção:** "Campanha Top 15 falhou - verificar WhatsApp"

### 10.3 Centro de Notificações

**Componente:**
```javascript
function renderNotificationCenter() {
  return `
    <div class="notification-bell" onclick="toggleNotifications()">
      <i data-lucide="bell"></i>
      <span class="notification-badge" id="unread-count">3</span>
    </div>
    
    <div class="notification-dropdown" id="notification-dropdown">
      <div class="notification-header">
        <h4>Notificações</h4>
        <button onclick="markAllAsRead()">Marcar todas como lidas</button>
      </div>
      <div class="notification-list" id="notification-list">
        <!-- Notificações aqui -->
      </div>
    </div>
  `;
}
```

---

## 📦 MÓDULO 11: PIPELINES CUSTOMIZÁVEIS

### 11.1 CRUD de Pipelines

**Funcionalidades:**
1. ✅ Criar novas pipelines
2. ✅ Definir nome e cor
3. ✅ Definir etapas customizadas
4. ✅ Definir quem tem acesso
5. ✅ Arrastar leads entre pipelines

### 11.2 Alterações na Tabela

```sql
ALTER TABLE pipelines
  ADD COLUMN company_id UUID REFERENCES companies(id),
  ADD COLUMN allowed_roles UUID[], -- IDs dos cargos com acesso
  ADD COLUMN allowed_users UUID[], -- IDs específicos de usuários
  ADD COLUMN is_default BOOLEAN DEFAULT false,
  ADD COLUMN icon TEXT DEFAULT 'kanban',
  ADD COLUMN position INTEGER DEFAULT 0;
```

### 11.3 Interface de Configuração

**Modal de Criação:**
```html
<div class="modal-content">
  <h3>Nova Pipeline</h3>
  
  <div class="form-group">
    <label>Nome da Pipeline</label>
    <input type="text" id="pipeline-name" placeholder="Ex: Vendas B2B">
  </div>
  
  <div class="form-group">
    <label>Cor</label>
    <input type="color" id="pipeline-color" value="#8b5cf6">
  </div>
  
  <div class="form-group">
    <label>Etapas (separadas por vírgula)</label>
    <input type="text" id="pipeline-stages" 
           value="Lead, Qualificado, Proposta, Negociação, Fechado, Perdido">
  </div>
  
  <div class="form-group">
    <label>Acesso</label>
    <select id="pipeline-access" multiple>
      <option value="all">Todos</option>
      <!-- Cargos dinâmicos -->
    </select>
  </div>
  
  <button class="btn-primary" onclick="createPipeline()">Criar Pipeline</button>
</div>
```

---

## 📦 MÓDULO 12: ENTREVISTA TO GOL

### 12.1 Fluxo de Onboarding

**Perguntas Estruturadas:**
```javascript
const INTERVIEW_QUESTIONS = [
  {
    id: 'goal',
    type: 'single_choice',
    question: 'Qual é o seu objetivo principal?',
    options: [
      { value: 'close_more', label: 'Fechar mais leads' },
      { value: 'increase_ticket', label: 'Aumentar ticket médio' },
      { value: 'reduce_loss', label: 'Reduzir perda por esquecimento' },
      { value: 'other', label: 'Outro (digite abaixo)' }
    ]
  },
  {
    id: 'main_channel',
    type: 'single_choice',
    question: 'Qual é seu canal mais importante hoje?',
    options: [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'email', label: 'E-mail' },
      { value: 'referral', label: 'Indicação' },
      { value: 'instagram', label: 'Instagram' },
      { value: 'other', label: 'Outro' }
    ]
  },
  {
    id: 'cold_days',
    type: 'number_choice',
    question: 'Em quantos dias um lead "esfria" pra você?',
    options: [3, 7, 14, 30]
  },
  {
    id: 'conversations_before_proposal',
    type: 'number_choice',
    question: 'Qual é um bom número de conversas antes de fazer proposta?',
    options: [1, 2, 3, 4, 5]
  },
  {
    id: 'hot_lead_definition',
    type: 'text',
    question: 'O que é um lead quente pra você?',
    placeholder: 'Ex: responde no mesmo dia, pergunta sobre preço...'
  },
  {
    id: 'product_service',
    type: 'text',
    question: 'O que sua empresa vende?',
    placeholder: 'Descreva brevemente seu produto/serviço'
  },
  {
    id: 'tone',
    type: 'single_choice',
    question: 'Qual tom de comunicação você prefere?',
    options: [
      { value: 'formal', label: 'Formal e profissional' },
      { value: 'friendly', label: 'Amigável e descontraído' },
      { value: 'direct', label: 'Direto e objetivo' }
    ]
  }
];
```

### 12.2 Tradução para Regras

**Processamento das Respostas:**
```javascript
function translateInterviewToRules(answers) {
  const rules = {
    scoring_adjustments: [],
    alerts: [],
    automations: []
  };
  
  // Lead esfria em X dias
  if (answers.cold_days) {
    rules.scoring_adjustments.push({
      condition: `last_contact > ${answers.cold_days} days`,
      points: -15,
      priority: 'high'
    });
    rules.alerts.push({
      condition: `last_contact > ${answers.cold_days} days`,
      type: 'warning',
      message: `Lead sem contato há ${answers.cold_days} dias`
    });
  }
  
  // Canal principal
  if (answers.main_channel) {
    rules.scoring_adjustments.push({
      condition: `origin = '${answers.main_channel}'`,
      points: 15,
      reason: 'Canal prioritário'
    });
  }
  
  // Definição de lead quente
  if (answers.hot_lead_definition) {
    // Usar IA para interpretar e criar regras
    rules.hot_lead_criteria = answers.hot_lead_definition;
  }
  
  return rules;
}
```

### 12.3 Interface de Chat

**Componente de Onboarding:**
```javascript
async function renderOnboardingChat() {
  return `
    <div class="onboarding-container">
      <div class="onboarding-header">
        <img src="/src/assets/icone_beto.png" class="beto-avatar-large">
        <div>
          <h2>Bem-vindo ao BETO! 👋</h2>
          <p>Vamos configurar tudo pra você em poucos minutos</p>
        </div>
      </div>
      
      <div class="onboarding-chat" id="onboarding-chat">
        <div class="beto-message">
          <p>Olá! Sou o BETO, seu assistente de vendas inteligente.</p>
          <p>Antes de começarmos, preciso entender melhor o seu negócio para te ajudar da melhor forma.</p>
          <p>Vamos lá?</p>
        </div>
      </div>
      
      <div class="onboarding-input" id="onboarding-input">
        <!-- Input dinâmico baseado na pergunta atual -->
      </div>
      
      <div class="onboarding-progress">
        <div class="progress-bar" style="width: 0%"></div>
        <span>Pergunta 1 de 7</span>
      </div>
    </div>
  `;
}
```

### 12.4 Suporte a Áudio

**Gravação de Áudio:**
```javascript
class AudioRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.audioChunks = [];
  }
  
  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.mediaRecorder = new MediaRecorder(stream);
    this.audioChunks = [];
    
    this.mediaRecorder.ondataavailable = (e) => {
      this.audioChunks.push(e.data);
    };
    
    this.mediaRecorder.start();
  }
  
  async stop() {
    return new Promise((resolve) => {
      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        
        // Transcrever com Groq Whisper
        const transcription = await AIService.transcribeAudio(audioBlob);
        resolve(transcription.text);
      };
      
      this.mediaRecorder.stop();
    });
  }
}
```

---

## 📦 MÓDULO BÔNUS: EVOLUTION API DINÂMICA

### Fluxo de Conexão

1. **Líder acessa Configurações > Integrações > WhatsApp**
2. **Clica em "Conectar WhatsApp"**
3. **Digite um nome para a instância** (ex: "Atendimento MasterSM")
4. **Clique em "Criar Conexão"**
5. **Loading...**
   - Backend cria instância na Evolution API
   - Recebe QR Code
6. **Exibe QR Code na tela**
7. **Líder escaneia com WhatsApp**
8. **Status muda para "Conectado" ✅**

**Código:**
```javascript
async function createEvolutionInstance(instanceName) {
  const company = await getCompanyConfig();
  
  // 1. Criar instância
  const response = await fetch(`${CONFIG.evolution.baseUrl}/instance/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.evolution.apiKey
    },
    body: JSON.stringify({
      instanceName: `${company.slug}_${instanceName}`,
      qrcode: true,
      integration: 'WHATSAPP-BAILEYS'
    })
  });
  
  const data = await response.json();
  
  // 2. Salvar no banco
  await supabase.from('evolution_instances').insert({
    company_id: company.id,
    instance_name: instanceName,
    instance_id: data.instance.instanceName,
    qr_code: data.qrcode?.base64,
    status: 'connecting'
  });
  
  // 3. Retornar QR Code
  return data.qrcode?.base64;
}
```

---

## 📦 MÓDULO 13: SUPER ADMIN / GOD MODE 🔐

### 13.1 Conceito

O usuário **social.queiroz@gmail.com** (e futuros super admins) terá acesso a um painel especial que **NÃO existe para usuários normais**. Este painel permite gerenciar TODAS as empresas do sistema BETO.

### 13.2 Tabela de Super Admins

```sql
CREATE TABLE super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Inserir você como primeiro super admin
INSERT INTO super_admins (email, full_name, password_hash) 
VALUES ('social.queiroz@gmail.com', 'Queiroz', '123456789');
```

### 13.3 Nova Rota e Página

**Rota:** `/admin` ou `/god-mode`

**Acesso:** 
- Login separado em `/admin/login`
- Só aparece se o email logado estiver na tabela `super_admins`
- Redireciona para painel normal se não for super admin

### 13.4 Funcionalidades do Painel Admin

#### 📊 Dashboard Geral
```javascript
// Métricas globais do SaaS
const adminDashboard = {
  total_companies: 47,
  active_companies: 42,
  suspended_companies: 3,
  trial_companies: 2,
  total_users: 234,
  total_leads_all: 15420,
  mrr: 'R$ 12.500,00', // Monthly Recurring Revenue
  new_signups_today: 3,
  new_signups_week: 12
};
```

#### 🏢 Lista de Empresas
```html
<div class="admin-companies-list">
  <table class="admin-table">
    <thead>
      <tr>
        <th>Empresa</th>
        <th>Plano</th>
        <th>Líder</th>
        <th>Usuários</th>
        <th>Leads</th>
        <th>Status</th>
        <th>Criada em</th>
        <th>Ações</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <div class="company-info">
            <img src="logo.png" class="company-logo">
            <div>
              <strong>MasterSM</strong>
              <small>mastersm</small>
            </div>
          </div>
        </td>
        <td><span class="badge pro">PRO</span></td>
        <td>mastersm@gmail.com</td>
        <td>5</td>
        <td>342</td>
        <td><span class="status active">Ativo</span></td>
        <td>15/11/2024</td>
        <td>
          <button onclick="viewCompany('...')">👁️</button>
          <button onclick="suspendCompany('...')">⏸️</button>
          <button onclick="deleteCompany('...')">🗑️</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

#### 🔧 Ações por Empresa

**1. Visualizar Empresa (`viewCompany`)**
```javascript
// Abre modal com detalhes completos
{
  company: {
    id: 'xxx',
    name: 'MasterSM',
    slug: 'mastersm',
    plan: 'pro',
    plan_expires_at: '2025-01-15',
    created_at: '2024-11-15',
    settings: {...},
    dna: {...}
  },
  owner: {
    email: 'mastersm@gmail.com',
    full_name: 'João Silva',
    last_login: '2024-12-06'
  },
  users: [
    { email: 'vendedor1@mastersm.com', role: 'Vendedor', is_online: true },
    { email: 'vendedor2@mastersm.com', role: 'Vendedor', is_online: false }
  ],
  stats: {
    total_leads: 342,
    leads_this_month: 45,
    closed_deals: 28,
    total_revenue: 'R$ 45.000'
  },
  integrations: {
    whatsapp: 'connected',
    openai: 'configured',
    asaas: 'not_configured'
  }
}
```

**2. Suspender/Reativar Empresa**
```javascript
async function toggleCompanyStatus(companyId, action) {
  // action: 'suspend' ou 'activate'
  await supabase
    .from('companies')
    .update({ 
      is_active: action === 'activate',
      suspended_at: action === 'suspend' ? new Date() : null,
      suspended_by: currentSuperAdmin.id,
      suspension_reason: document.getElementById('suspension-reason').value
    })
    .eq('id', companyId);
  
  // Notificar líder por email
  await sendEmail(company.owner.email, {
    subject: action === 'suspend' 
      ? '⚠️ Sua conta BETO foi suspensa' 
      : '✅ Sua conta BETO foi reativada',
    template: 'company_status_change',
    data: { action, reason }
  });
}
```

**3. Excluir Empresa**
```javascript
async function deleteCompany(companyId) {
  // Confirmação dupla
  if (!confirm('ATENÇÃO: Isso excluirá TODOS os dados da empresa. Continuar?')) return;
  if (!confirm('Tem CERTEZA ABSOLUTA? Esta ação é IRREVERSÍVEL!')) return;
  
  // Soft delete primeiro (por segurança)
  await supabase
    .from('companies')
    .update({ 
      is_deleted: true,
      deleted_at: new Date(),
      deleted_by: currentSuperAdmin.id
    })
    .eq('id', companyId);
  
  // Hard delete após 30 dias (job automático)
}
```

**4. Criar Nova Empresa (Manual)**
```html
<div class="modal-content">
  <h3>➕ Criar Nova Empresa</h3>
  
  <div class="form-group">
    <label>Nome da Empresa</label>
    <input type="text" id="new-company-name" placeholder="MasterSM">
  </div>
  
  <div class="form-group">
    <label>Slug (URL)</label>
    <input type="text" id="new-company-slug" placeholder="mastersm">
    <small>URL será: beto.app/mastersm</small>
  </div>
  
  <div class="form-group">
    <label>Email do Líder</label>
    <input type="email" id="new-leader-email" placeholder="mastersm@gmail.com">
  </div>
  
  <div class="form-group">
    <label>Nome do Líder</label>
    <input type="text" id="new-leader-name" placeholder="João Silva">
  </div>
  
  <div class="form-group">
    <label>Plano</label>
    <select id="new-company-plan">
      <option value="free">Free (7 dias trial)</option>
      <option value="starter">Starter - R$ 97/mês</option>
      <option value="pro">Pro - R$ 197/mês</option>
      <option value="enterprise">Enterprise - R$ 497/mês</option>
    </select>
  </div>
  
  <div class="form-group">
    <label>Senha do Líder</label>
    <input type="text" value="123456789" disabled>
    <small>Senha padrão. Líder deverá trocar no primeiro acesso.</small>
  </div>
  
  <button class="btn-primary" onclick="createCompanyManual()">
    Criar Empresa
  </button>
</div>
```

**5. Alterar Plano**
```javascript
async function changePlan(companyId, newPlan) {
  const plans = {
    free: { price: 0, leads_limit: 50, users_limit: 1 },
    starter: { price: 97, leads_limit: 500, users_limit: 3 },
    pro: { price: 197, leads_limit: 2000, users_limit: 10 },
    enterprise: { price: 497, leads_limit: -1, users_limit: -1 } // ilimitado
  };
  
  await supabase
    .from('companies')
    .update({ 
      plan: newPlan,
      plan_limits: plans[newPlan],
      plan_changed_at: new Date(),
      plan_changed_by: currentSuperAdmin.id
    })
    .eq('id', companyId);
}
```

**6. Logar como Empresa (Impersonate)**
```javascript
async function impersonateCompany(companyId) {
  // Permite acessar o painel da empresa como se fosse o líder
  // Útil para debug e suporte
  
  const { data: owner } = await supabase
    .from('team_members')
    .select('*')
    .eq('company_id', companyId)
    .eq('is_owner', true)
    .single();
  
  // Salvar sessão de super admin
  sessionStorage.setItem('super_admin_session', JSON.stringify(currentSuperAdmin));
  
  // Logar como o líder
  AuthService.setCurrentUser({
    ...owner,
    _impersonated_by: currentSuperAdmin.id,
    _impersonated_at: new Date()
  });
  
  // Redirecionar para o painel normal
  window.location.href = '#/';
}

// Banner de impersonação
function showImpersonationBanner() {
  const user = AuthService.getCurrentUser();
  if (user._impersonated_by) {
    return `
      <div class="impersonation-banner">
        ⚠️ Você está logado como <strong>${user.full_name}</strong> (${user.email})
        <button onclick="exitImpersonation()">Sair e voltar ao Admin</button>
      </div>
    `;
  }
  return '';
}
```

#### 👥 Lista de Usuários Global
```javascript
// Ver todos os usuários de todas as empresas
async function getAllUsers() {
  const { data } = await supabase
    .from('team_members')
    .select(`
      *,
      company:companies(name, slug, plan)
    `)
    .order('created_at', { ascending: false });
  
  return data;
}
```

#### 📊 Relatórios e Analytics
- Total de empresas por plano
- Crescimento mensal de empresas
- Churn rate (cancelamentos)
- Uso de recursos por empresa
- Empresas mais ativas
- Empresas em risco de churn

#### 🔔 Logs de Atividade
```sql
CREATE TABLE admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  super_admin_id UUID REFERENCES super_admins(id),
  action TEXT NOT NULL, -- create_company, suspend_company, change_plan, impersonate, etc
  target_type TEXT, -- company, user
  target_id UUID,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 13.5 Estrutura de Arquivos

```
js/
├── pages/
│   ├── admin/
│   │   ├── AdminDashboard.js
│   │   ├── AdminCompanies.js
│   │   ├── AdminUsers.js
│   │   ├── AdminLogs.js
│   │   └── AdminLogin.js
│   └── ...
├── services/
│   ├── SuperAdminService.js
│   └── ...
css/
├── admin.css
└── ...
```

### 13.6 Rotas Admin

```javascript
// Em app.js
const adminRoutes = {
  '/admin': renderAdminDashboard,
  '/admin/companies': renderAdminCompanies,
  '/admin/users': renderAdminUsers,
  '/admin/logs': renderAdminLogs,
};

function router() {
  const path = window.location.hash.slice(1) || '/';
  
  // Verificar se é rota admin
  if (path.startsWith('/admin')) {
    const superAdmin = SuperAdminService.getCurrentSuperAdmin();
    
    if (!superAdmin) {
      renderAdminLogin();
      return;
    }
    
    const renderPage = adminRoutes[path] || adminRoutes['/admin'];
    renderAdminLayout();
    renderPage();
    return;
  }
  
  // Rotas normais...
}
```

### 13.7 Interface Visual

**Design do Painel Admin:**
- Tema diferente (mais sóbrio, preto/cinza)
- Logo "BETO Admin" 
- Menu lateral específico
- Cores de status claras (verde=ativo, amarelo=trial, vermelho=suspenso)

```css
/* admin.css */
.admin-layout {
  background: #0d0d0d;
}

.admin-sidebar {
  background: #1a1a1a;
  border-right: 1px solid #333;
}

.admin-header {
  background: linear-gradient(135deg, #1a1a2e, #0d0d0d);
  border-bottom: 1px solid #8b5cf6;
}

.admin-logo {
  font-size: 1.5rem;
  font-weight: 800;
  color: #fff;
}

.admin-logo span {
  color: #8b5cf6;
  font-size: 0.75rem;
  vertical-align: super;
}

/* Status badges */
.status.active { background: #10b981; color: #fff; }
.status.trial { background: #f59e0b; color: #000; }
.status.suspended { background: #ef4444; color: #fff; }
.status.deleted { background: #6b7280; color: #fff; }

/* Plan badges */
.badge.free { background: #6b7280; }
.badge.starter { background: #3b82f6; }
.badge.pro { background: #8b5cf6; }
.badge.enterprise { background: #f59e0b; }
```

---

## 📦 MÓDULO 14: SISTEMA DE PLANOS E FEATURE GATING 💎

### 14.1 Os 4 Planos do BETO

| Plano | Preço Sugerido | Público Alvo |
|-------|----------------|--------------|
| **BASIC** | R$ 47/mês | Autônomos, MEIs, pequenos negócios |
| **GROWTH** | R$ 147/mês | Pequenas empresas em crescimento |
| **PRO** | R$ 297/mês | Empresas médias com equipe de vendas |
| **ENTERPRISE** | R$ 597/mês | Grandes empresas, times grandes |

### 14.2 Matriz de Funcionalidades por Plano

```javascript
const PLAN_FEATURES = {
  basic: {
    name: 'Basic',
    price: 47,
    color: '#6b7280', // cinza
    icon: '🌱',
    limits: {
      leads: 100,
      users: 1,
      pipelines: 1,
      storage_mb: 100
    },
    features: {
      // LEADS
      leads_list: true,
      leads_import_csv: true,
      leads_export: false, // ❌
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: false, // ❌
      
      // PIPELINE
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: false, // ❌ Só 1 pipeline padrão
      
      // BETO AI
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: false, // ❌
      beto_enrichment: false, // ❌
      beto_rating_1000: false, // ❌ Só score 0-10
      
      // AUTOMAÇÃO
      auto_temperature: false, // ❌
      auto_followup: false, // ❌
      top15_campaign: false, // ❌
      optimal_timing: false, // ❌
      
      // MENSAGENS
      whatsapp_manual: true, // Abre WhatsApp Web
      whatsapp_integrated: false, // ❌
      message_templates: 3, // Limite
      
      // ANALYTICS
      analytics_basic: true,
      analytics_advanced: false, // ❌
      reports_export: false, // ❌
      
      // OUTROS
      contracts: false, // ❌
      finance: false, // ❌
      calendar: true,
      tasks: true,
      team: false, // ❌ Só 1 usuário
      custom_roles: false, // ❌
      api_access: false, // ❌
      custom_branding: false, // ❌
      priority_support: false // ❌
    }
  },
  
  growth: {
    name: 'Growth',
    price: 147,
    color: '#3b82f6', // azul
    icon: '🚀',
    limits: {
      leads: 500,
      users: 3,
      pipelines: 3,
      storage_mb: 500
    },
    features: {
      // LEADS
      leads_list: true,
      leads_import_csv: true,
      leads_export: true, // ✅
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: true, // ✅
      
      // PIPELINE
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: true, // ✅ Até 3 pipelines
      
      // BETO AI
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: true, // ✅
      beto_enrichment: false, // ❌
      beto_rating_1000: false, // ❌ Ainda só 0-10
      
      // AUTOMAÇÃO
      auto_temperature: true, // ✅
      auto_followup: false, // ❌
      top15_campaign: false, // ❌
      optimal_timing: false, // ❌
      
      // MENSAGENS
      whatsapp_manual: true,
      whatsapp_integrated: true, // ✅ Evolution API
      message_templates: 10, // Limite
      
      // ANALYTICS
      analytics_basic: true,
      analytics_advanced: true, // ✅
      reports_export: false, // ❌
      
      // OUTROS
      contracts: true, // ✅
      finance: false, // ❌
      calendar: true,
      tasks: true,
      team: true, // ✅ Até 3 usuários
      custom_roles: false, // ❌ Roles padrão
      api_access: false, // ❌
      custom_branding: false, // ❌
      priority_support: false // ❌
    }
  },
  
  pro: {
    name: 'Pro',
    price: 297,
    color: '#8b5cf6', // roxo
    icon: '⚡',
    limits: {
      leads: 2000,
      users: 10,
      pipelines: 10,
      storage_mb: 2000
    },
    features: {
      // LEADS
      leads_list: true,
      leads_import_csv: true,
      leads_export: true,
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: true,
      
      // PIPELINE
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: true, // ✅ Até 10 pipelines
      
      // BETO AI
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: true,
      beto_enrichment: true, // ✅
      beto_rating_1000: true, // ✅ Score 0-1000
      
      // AUTOMAÇÃO
      auto_temperature: true,
      auto_followup: true, // ✅
      top15_campaign: true, // ✅
      optimal_timing: true, // ✅
      
      // MENSAGENS
      whatsapp_manual: true,
      whatsapp_integrated: true,
      message_templates: 50,
      
      // ANALYTICS
      analytics_basic: true,
      analytics_advanced: true,
      reports_export: true, // ✅
      
      // OUTROS
      contracts: true,
      finance: true, // ✅
      calendar: true,
      tasks: true,
      team: true,
      custom_roles: true, // ✅ Cargos custom
      api_access: false, // ❌
      custom_branding: false, // ❌
      priority_support: true // ✅
    }
  },
  
  enterprise: {
    name: 'Enterprise',
    price: 597,
    color: '#f59e0b', // dourado
    icon: '👑',
    limits: {
      leads: -1, // Ilimitado
      users: -1, // Ilimitado
      pipelines: -1, // Ilimitado
      storage_mb: 10000
    },
    features: {
      // TUDO LIBERADO
      leads_list: true,
      leads_import_csv: true,
      leads_export: true,
      leads_sorting: true,
      leads_filters_basic: true,
      leads_filters_advanced: true,
      
      pipeline_view: true,
      pipeline_drag_drop: true,
      pipeline_custom: true, // Ilimitado
      
      beto_chat: true,
      beto_basic_questions: true,
      beto_advanced_analysis: true,
      beto_enrichment: true,
      beto_rating_1000: true,
      
      auto_temperature: true,
      auto_followup: true,
      top15_campaign: true,
      optimal_timing: true,
      
      whatsapp_manual: true,
      whatsapp_integrated: true,
      message_templates: -1, // Ilimitado
      
      analytics_basic: true,
      analytics_advanced: true,
      reports_export: true,
      
      contracts: true,
      finance: true,
      calendar: true,
      tasks: true,
      team: true,
      custom_roles: true,
      api_access: true, // ✅ API REST
      custom_branding: true, // ✅ Logo próprio
      priority_support: true,
      
      // EXCLUSIVO ENTERPRISE
      dedicated_instance: true, // ✅
      sla_guarantee: true, // ✅
      custom_integrations: true, // ✅
      onboarding_call: true, // ✅
      account_manager: true // ✅
    }
  }
};
```

### 14.3 Tabela Comparativa Visual

| Funcionalidade | Basic | Growth | Pro | Enterprise |
|----------------|-------|--------|-----|------------|
| **LEADS** |||||
| Limite de Leads | 100 | 500 | 2.000 | ∞ |
| Importar CSV | ✅ | ✅ | ✅ | ✅ |
| Exportar Dados | ❌ | ✅ | ✅ | ✅ |
| Filtros Avançados | ❌ | ✅ | ✅ | ✅ |
| **BETO AI** |||||
| Chat com BETO | ✅ | ✅ | ✅ | ✅ |
| Análise Avançada | ❌ | ✅ | ✅ | ✅ |
| Enriquecimento de Dados | ❌ | ❌ | ✅ | ✅ |
| Rating 0-1000 | ❌ | ❌ | ✅ | ✅ |
| **AUTOMAÇÃO** |||||
| Temperatura Auto | ❌ | ✅ | ✅ | ✅ |
| Follow-up Auto | ❌ | ❌ | ✅ | ✅ |
| Campanha Top 15 | ❌ | ❌ | ✅ | ✅ |
| Horário Inteligente | ❌ | ❌ | ✅ | ✅ |
| **WHATSAPP** |||||
| Link WhatsApp Web | ✅ | ✅ | ✅ | ✅ |
| WhatsApp Integrado | ❌ | ✅ | ✅ | ✅ |
| Templates | 3 | 10 | 50 | ∞ |
| **EQUIPE** |||||
| Usuários | 1 | 3 | 10 | ∞ |
| Pipelines Custom | ❌ | 3 | 10 | ∞ |
| Cargos Personalizados | ❌ | ❌ | ✅ | ✅ |
| **MÓDULOS** |||||
| Contratos | ❌ | ✅ | ✅ | ✅ |
| Financeiro | ❌ | ❌ | ✅ | ✅ |
| Analytics Avançado | ❌ | ✅ | ✅ | ✅ |
| Exportar Relatórios | ❌ | ❌ | ✅ | ✅ |
| **EXTRAS** |||||
| Suporte Prioritário | ❌ | ❌ | ✅ | ✅ |
| API REST | ❌ | ❌ | ❌ | ✅ |
| Branding Próprio | ❌ | ❌ | ❌ | ✅ |
| Gerente de Conta | ❌ | ❌ | ❌ | ✅ |

### 14.4 Feature Gating no Código

**Serviço de Verificação:**
```javascript
// js/services/PlanService.js
import { PLAN_FEATURES } from '../config/plans.js';

export const PlanService = {
  // Pegar plano atual da empresa
  async getCurrentPlan() {
    const company = await getCurrentCompany();
    return company?.plan || 'basic';
  },
  
  // Verificar se feature está disponível
  async hasFeature(featureName) {
    const plan = await this.getCurrentPlan();
    return PLAN_FEATURES[plan]?.features[featureName] === true;
  },
  
  // Pegar limite de um recurso
  async getLimit(limitName) {
    const plan = await this.getCurrentPlan();
    return PLAN_FEATURES[plan]?.limits[limitName] || 0;
  },
  
  // Verificar se atingiu limite
  async isAtLimit(resourceType, currentCount) {
    const limit = await this.getLimit(resourceType);
    if (limit === -1) return false; // Ilimitado
    return currentCount >= limit;
  },
  
  // Pegar features do plano
  async getPlanFeatures() {
    const plan = await this.getCurrentPlan();
    return PLAN_FEATURES[plan];
  }
};
```

**Componente de Upgrade Prompt:**
```javascript
// Quando usuário tenta acessar feature bloqueada
function showUpgradeModal(featureName, requiredPlan) {
  const modal = document.createElement('div');
  modal.className = 'modal upgrade-modal';
  modal.style.display = 'flex';
  
  const planInfo = PLAN_FEATURES[requiredPlan];
  
  modal.innerHTML = `
    <div class="modal-content glass-card upgrade-content">
      <div class="upgrade-icon">🔒</div>
      <h3>Funcionalidade Premium</h3>
      <p>
        <strong>${getFeatureLabel(featureName)}</strong> está disponível 
        a partir do plano <span class="plan-badge" style="background: ${planInfo.color}">${planInfo.icon} ${planInfo.name}</span>
      </p>
      
      <div class="upgrade-benefits">
        <h4>Com o ${planInfo.name} você também terá:</h4>
        <ul>
          ${getTopFeatures(requiredPlan).map(f => `<li>✅ ${f}</li>`).join('')}
        </ul>
      </div>
      
      <div class="upgrade-price">
        <span class="price">R$ ${planInfo.price}</span>
        <span class="period">/mês</span>
      </div>
      
      <div class="upgrade-actions">
        <button class="btn-primary" onclick="redirectToUpgrade('${requiredPlan}')">
          Fazer Upgrade Agora
        </button>
        <button class="btn-secondary" onclick="this.closest('.modal').remove()">
          Talvez depois
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}
```

**Wrapper para Features Protegidas:**
```javascript
// Decorator para proteger funções
async function requireFeature(featureName, callback) {
  const hasAccess = await PlanService.hasFeature(featureName);
  
  if (!hasAccess) {
    const requiredPlan = getMinimumPlanFor(featureName);
    showUpgradeModal(featureName, requiredPlan);
    return false;
  }
  
  return callback();
}

// Uso:
document.getElementById('export-btn').addEventListener('click', async () => {
  await requireFeature('leads_export', () => {
    exportLeadsToCSV();
  });
});
```

### 14.5 UI Adaptada por Plano

**Sidebar Dinâmica:**
```javascript
async function renderSidebar() {
  const features = await PlanService.getPlanFeatures();
  
  return `
    <nav class="sidebar-nav">
      <a href="#/">
        <i data-lucide="users"></i> Leads
      </a>
      <a href="#/pipeline">
        <i data-lucide="kanban"></i> Pipeline
      </a>
      <a href="#/tasks">
        <i data-lucide="check-square"></i> Tarefas
      </a>
      
      ${features.features.contracts ? `
        <a href="#/contracts">
          <i data-lucide="file-text"></i> Contratos
        </a>
      ` : `
        <a href="#/contracts" class="locked" onclick="showUpgrade('contracts', 'growth')">
          <i data-lucide="file-text"></i> Contratos
          <span class="lock-icon">🔒</span>
        </a>
      `}
      
      ${features.features.finance ? `
        <a href="#/finance">
          <i data-lucide="dollar-sign"></i> Financeiro
        </a>
      ` : `
        <a href="#/finance" class="locked" onclick="showUpgrade('finance', 'pro')">
          <i data-lucide="dollar-sign"></i> Financeiro
          <span class="lock-icon">🔒</span>
        </a>
      `}
      
      <!-- ... outros itens ... -->
    </nav>
  `;
}
```

**Indicador de Limite:**
```javascript
async function renderLeadsLimitIndicator() {
  const currentCount = allLeads.length;
  const limit = await PlanService.getLimit('leads');
  const isUnlimited = limit === -1;
  const percentage = isUnlimited ? 0 : (currentCount / limit) * 100;
  const isNearLimit = percentage >= 80;
  const isAtLimit = percentage >= 100;
  
  return `
    <div class="limit-indicator ${isNearLimit ? 'warning' : ''} ${isAtLimit ? 'danger' : ''}">
      <span class="limit-text">
        ${currentCount} / ${isUnlimited ? '∞' : limit} leads
      </span>
      ${!isUnlimited ? `
        <div class="limit-bar">
          <div class="limit-fill" style="width: ${Math.min(percentage, 100)}%"></div>
        </div>
      ` : ''}
      ${isNearLimit && !isUnlimited ? `
        <button class="btn-sm btn-upgrade" onclick="showUpgrade('leads', 'growth')">
          Aumentar limite
        </button>
      ` : ''}
    </div>
  `;
}
```

### 14.6 Verificação no Import/Create

```javascript
// Antes de importar leads
async function importLeads(leadsToImport) {
  const currentCount = allLeads.length;
  const limit = await PlanService.getLimit('leads');
  
  if (limit !== -1 && currentCount + leadsToImport.length > limit) {
    const remaining = limit - currentCount;
    
    if (remaining <= 0) {
      showUpgradeModal('leads', 'growth');
      throw new Error('Limite de leads atingido');
    }
    
    // Perguntar se quer importar parcial
    const importPartial = confirm(
      `Seu plano permite mais ${remaining} leads. ` +
      `Deseja importar apenas os primeiros ${remaining}?`
    );
    
    if (importPartial) {
      leadsToImport = leadsToImport.slice(0, remaining);
    } else {
      showUpgradeModal('leads', 'growth');
      throw new Error('Limite de leads atingido');
    }
  }
  
  // Continuar importação...
}
```

### 14.7 Tabela no Banco de Dados

```sql
-- Histórico de planos da empresa
CREATE TABLE company_plan_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  old_plan TEXT,
  new_plan TEXT,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  changed_by TEXT, -- 'user', 'admin', 'system'
  reason TEXT, -- 'upgrade', 'downgrade', 'trial_end', 'payment_failed'
  payment_id TEXT -- ID do pagamento no Asaas
);

-- Usage tracking
CREATE TABLE company_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  leads_count INTEGER DEFAULT 0,
  users_count INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  ai_calls INTEGER DEFAULT 0,
  storage_used_mb INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(company_id, period_start)
);
```

### 14.8 CSS para Elementos Bloqueados

```css
/* Feature locked states */
.sidebar-item.locked {
  opacity: 0.5;
  cursor: not-allowed;
  position: relative;
}

.sidebar-item.locked:hover {
  opacity: 0.7;
}

.lock-icon {
  position: absolute;
  right: 12px;
  font-size: 12px;
}

.feature-locked-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: inherit;
  backdrop-filter: blur(3px);
}

.upgrade-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: linear-gradient(135deg, #8b5cf6, #6366f1);
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  color: white;
}

.limit-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
}

.limit-indicator.warning {
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.limit-indicator.danger {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.limit-bar {
  width: 100px;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
}

.limit-fill {
  height: 100%;
  background: linear-gradient(90deg, #10b981, #34d399);
  transition: width 0.3s ease;
}

.limit-indicator.warning .limit-fill {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}

.limit-indicator.danger .limit-fill {
  background: linear-gradient(90deg, #ef4444, #f87171);
}
```

---

## 📦 MÓDULO 15: HISTÓRICO DE ANÁLISE (MEMÓRIA DO BETO) 🧠

### 15.1 Conceito

O BETO precisa ter **memória** sobre cada lead. Não adianta analisar e esquecer - ele precisa lembrar de tudo que fez e planejou para cada lead.

### 15.2 Dados Armazenados por Lead

```sql
CREATE TABLE lead_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads_pipeline(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id),
  
  -- HISTÓRICO DE SCORES
  score_history JSONB DEFAULT '[]', 
  -- [{ date: '2024-12-01', score: 450, reasoning: '...' }, ...]
  
  current_score INTEGER DEFAULT 0,
  previous_score INTEGER DEFAULT 0,
  score_trend TEXT, -- 'up', 'down', 'stable'
  
  -- HISTÓRICO DE ANÁLISES
  analysis_history JSONB DEFAULT '[]',
  -- [{ date: '...', type: 'enrichment', data: {...} }, ...]
  
  last_analysis_at TIMESTAMP WITH TIME ZONE,
  next_analysis_at TIMESTAMP WITH TIME ZONE,
  analysis_count INTEGER DEFAULT 0,
  
  -- AÇÕES E FOLLOW-UPS
  last_action TEXT,
  last_action_at TIMESTAMP WITH TIME ZONE,
  last_action_result TEXT, -- 'success', 'no_response', 'negative', 'positive'
  
  next_action TEXT,
  next_action_at TIMESTAMP WITH TIME ZONE,
  next_action_type TEXT, -- 'followup', 'call', 'email', 'proposal'
  
  -- HISTÓRICO DE CONTATOS
  contact_attempts INTEGER DEFAULT 0,
  successful_contacts INTEGER DEFAULT 0,
  last_contact_at TIMESTAMP WITH TIME ZONE,
  next_followup_at TIMESTAMP WITH TIME ZONE,
  
  -- HISTÓRICO DE RESPOSTAS
  response_history JSONB DEFAULT '[]',
  -- [{ date: '...', sentiment: 'positive', summary: '...' }, ...]
  
  avg_response_time_hours NUMERIC,
  response_rate NUMERIC, -- % de mensagens respondidas
  
  -- OBJEÇÕES E NEGATIVAS
  objections JSONB DEFAULT '[]',
  -- [{ date: '...', type: 'price', text: 'Muito caro', handled: true }, ...]
  
  last_negative_reason TEXT,
  last_negative_at TIMESTAMP WITH TIME ZONE,
  
  -- INSIGHTS DO BETO
  beto_notes JSONB DEFAULT '[]',
  -- [{ date: '...', note: 'Lead demonstrou interesse em X', priority: 'high' }, ...]
  
  beto_recommendation TEXT,
  beto_confidence TEXT, -- 'high', 'medium', 'low'
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_lead_memory_lead ON lead_memory(lead_id);
CREATE INDEX idx_lead_memory_next_action ON lead_memory(next_action_at);
CREATE INDEX idx_lead_memory_next_followup ON lead_memory(next_followup_at);
```

### 15.3 Visualização no Detalhe do Lead

```html
<div class="lead-memory-section">
  <h4>🧠 Memória do BETO</h4>
  
  <!-- Score Evolution -->
  <div class="memory-card">
    <h5>📈 Evolução do Score</h5>
    <div class="score-current">
      <span class="score-value">672</span>
      <span class="score-trend up">↑ +45 pts</span>
    </div>
    <canvas id="score-chart"></canvas> <!-- Mini gráfico de linha -->
  </div>
  
  <!-- Timeline de Ações -->
  <div class="memory-card">
    <h5>📋 Histórico de Ações</h5>
    <div class="action-timeline">
      <div class="timeline-item">
        <span class="date">05/12</span>
        <span class="action">1º Follow-up enviado</span>
        <span class="result positive">Respondeu em 2h</span>
      </div>
      <div class="timeline-item">
        <span class="date">03/12</span>
        <span class="action">Primeira mensagem enviada</span>
        <span class="result positive">Lida</span>
      </div>
      <div class="timeline-item">
        <span class="date">02/12</span>
        <span class="action">Lead enriquecido</span>
        <span class="result">Score: 627</span>
      </div>
    </div>
  </div>
  
  <!-- Próxima Ação -->
  <div class="memory-card highlight">
    <h5>⏭️ Próxima Ação Recomendada</h5>
    <div class="next-action">
      <span class="action-type">📞 Ligação de Follow-up</span>
      <span class="action-date">Hoje às 14:00</span>
      <span class="action-reason">Lead respondeu positivamente sobre preço</span>
    </div>
    <button class="btn-primary btn-sm">Marcar como Feito</button>
    <button class="btn-secondary btn-sm">Adiar</button>
  </div>
  
  <!-- Objeções Registradas -->
  <div class="memory-card warning">
    <h5>⚠️ Objeções Registradas</h5>
    <ul class="objections-list">
      <li>
        <span class="objection">"Preciso conversar com meu sócio"</span>
        <span class="status handled">✅ Tratada</span>
      </li>
      <li>
        <span class="objection">"O preço está alto"</span>
        <span class="status pending">⏳ Pendente</span>
      </li>
    </ul>
  </div>
</div>
```

### 15.4 Funções de Memória

```javascript
// js/services/LeadMemoryService.js
export const LeadMemoryService = {
  // Registrar nova análise
  async recordAnalysis(leadId, analysisData) {
    const memory = await this.getMemory(leadId);
    
    memory.analysis_history.push({
      date: new Date(),
      ...analysisData
    });
    
    memory.previous_score = memory.current_score;
    memory.current_score = analysisData.score;
    memory.score_trend = this.calculateTrend(memory.previous_score, memory.current_score);
    memory.last_analysis_at = new Date();
    memory.analysis_count++;
    
    await this.saveMemory(leadId, memory);
  },
  
  // Registrar ação realizada
  async recordAction(leadId, action, result) {
    const memory = await this.getMemory(leadId);
    
    memory.last_action = action;
    memory.last_action_at = new Date();
    memory.last_action_result = result;
    memory.contact_attempts++;
    
    if (result === 'success' || result === 'positive') {
      memory.successful_contacts++;
    }
    
    await this.saveMemory(leadId, memory);
  },
  
  // Definir próxima ação
  async setNextAction(leadId, action, date, type) {
    const memory = await this.getMemory(leadId);
    
    memory.next_action = action;
    memory.next_action_at = date;
    memory.next_action_type = type;
    
    await this.saveMemory(leadId, memory);
  },
  
  // Registrar objeção
  async recordObjection(leadId, objectionText, objectionType) {
    const memory = await this.getMemory(leadId);
    
    memory.objections.push({
      date: new Date(),
      type: objectionType,
      text: objectionText,
      handled: false
    });
    
    await this.saveMemory(leadId, memory);
  },
  
  // Adicionar nota do BETO
  async addBetoNote(leadId, note, priority = 'medium') {
    const memory = await this.getMemory(leadId);
    
    memory.beto_notes.push({
      date: new Date(),
      note,
      priority
    });
    
    await this.saveMemory(leadId, memory);
  }
};
```

---

## 📦 MÓDULO 16: BACKUP E EXPORT 💾

### 16.1 Tipos de Export

| Formato | Dados | Planos |
|---------|-------|--------|
| **CSV** | Leads, básico | Growth+ |
| **Excel** | Leads + Análises | Pro+ |
| **JSON** | Tudo (backup completo) | Pro+ |
| **PDF** | Relatórios | Pro+ |

### 16.2 Funcionalidades

```javascript
// js/services/ExportService.js
export const ExportService = {
  // Export de Leads para CSV
  async exportLeadsCSV() {
    const leads = await getLeads();
    
    const csvData = leads.map(lead => ({
      id: lead.mtc_id,
      nome: lead.title,
      telefone: lead.phone,
      email: lead.emails?.[0] || '',
      cidade: lead.city,
      status: lead.status_contato,
      temperatura: lead.temperatura_lead,
      score: lead.beto_score,
      criado_em: lead.data_cadastro
    }));
    
    const csv = Papa.unparse(csvData);
    this.downloadFile(csv, 'leads_export.csv', 'text/csv');
  },
  
  // Export completo para JSON (backup)
  async exportFullBackup() {
    const company = await getCurrentCompany();
    
    const backup = {
      exported_at: new Date().toISOString(),
      company: company,
      data: {
        leads: await supabase.from('leads_pipeline').select('*').eq('company_id', company.id),
        pipelines: await supabase.from('pipelines').select('*').eq('company_id', company.id),
        tasks: await supabase.from('tasks').select('*').eq('company_id', company.id),
        contracts: await supabase.from('contracts').select('*').eq('company_id', company.id),
        tags: await supabase.from('tags').select('*').eq('company_id', company.id),
        team_members: await supabase.from('team_members').select('*').eq('company_id', company.id),
        timeline_events: await supabase.from('timeline_events').select('*'),
        lead_memory: await supabase.from('lead_memory').select('*').eq('company_id', company.id),
        settings: company.settings
      }
    };
    
    const json = JSON.stringify(backup, null, 2);
    this.downloadFile(json, `backup_${company.slug}_${Date.now()}.json`, 'application/json');
  },
  
  // Restaurar backup
  async restoreBackup(backupFile) {
    const backup = JSON.parse(await backupFile.text());
    
    // Validar backup
    if (!backup.data || !backup.exported_at) {
      throw new Error('Arquivo de backup inválido');
    }
    
    // Confirmar com usuário
    if (!confirm('ATENÇÃO: Isso substituirá TODOS os seus dados atuais. Continuar?')) {
      return;
    }
    
    // Restaurar dados...
    for (const [table, data] of Object.entries(backup.data)) {
      if (data.data && data.data.length > 0) {
        await supabase.from(table).upsert(data.data);
      }
    }
    
    alert('✅ Backup restaurado com sucesso!');
    window.location.reload();
  },
  
  // Export para Excel
  async exportLeadsExcel() {
    // Usar biblioteca como SheetJS
    const leads = await getLeadsWithAnalysis();
    
    const workbook = XLSX.utils.book_new();
    
    // Aba 1: Leads
    const leadsSheet = XLSX.utils.json_to_sheet(leads);
    XLSX.utils.book_append_sheet(workbook, leadsSheet, 'Leads');
    
    // Aba 2: Análises
    const analysisSheet = XLSX.utils.json_to_sheet(leads.map(l => l.analysis));
    XLSX.utils.book_append_sheet(workbook, analysisSheet, 'Análises');
    
    XLSX.writeFile(workbook, 'leads_completo.xlsx');
  },
  
  // Helper para download
  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
};
```

### 16.3 Backup Automático

```sql
-- Configuração de backup automático por empresa
ALTER TABLE companies 
  ADD COLUMN auto_backup_enabled BOOLEAN DEFAULT false,
  ADD COLUMN auto_backup_frequency TEXT DEFAULT 'weekly', -- daily, weekly, monthly
  ADD COLUMN last_backup_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN backup_email TEXT; -- Email para enviar backup

-- Histórico de backups
CREATE TABLE company_backups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  type TEXT NOT NULL, -- 'auto', 'manual'
  size_bytes BIGINT,
  file_url TEXT, -- URL no storage
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE -- Backups expiram após X dias
);
```

### 16.4 Interface de Backup

```html
<div class="settings-section" id="backup-section">
  <div class="section-header">
    <h3>💾 Backup e Exportação</h3>
    <p>Faça backup dos seus dados ou exporte para outros formatos</p>
  </div>
  
  <div class="backup-options">
    <!-- Export Rápido -->
    <div class="backup-card">
      <h4>📊 Exportar Leads</h4>
      <p>Baixe seus leads em CSV ou Excel</p>
      <div class="backup-actions">
        <button class="btn-secondary" onclick="ExportService.exportLeadsCSV()">
          <i data-lucide="file-text"></i> CSV
        </button>
        <button class="btn-secondary" onclick="ExportService.exportLeadsExcel()">
          <i data-lucide="file-spreadsheet"></i> Excel
        </button>
      </div>
    </div>
    
    <!-- Backup Completo -->
    <div class="backup-card">
      <h4>💾 Backup Completo</h4>
      <p>Salve todos os dados da sua empresa</p>
      <div class="backup-info">
        <span>Último backup: 05/12/2024 às 14:30</span>
      </div>
      <button class="btn-primary" onclick="ExportService.exportFullBackup()">
        <i data-lucide="download"></i> Baixar Backup
      </button>
    </div>
    
    <!-- Restaurar -->
    <div class="backup-card">
      <h4>🔄 Restaurar Backup</h4>
      <p>Restaure dados de um backup anterior</p>
      <input type="file" id="backup-file" accept=".json" style="display: none;">
      <button class="btn-secondary" onclick="document.getElementById('backup-file').click()">
        <i data-lucide="upload"></i> Selecionar Arquivo
      </button>
    </div>
    
    <!-- Backup Automático (Pro+) -->
    <div class="backup-card ${!hasFeature('auto_backup') ? 'locked' : ''}">
      <h4>⏰ Backup Automático</h4>
      <p>Receba backups por email automaticamente</p>
      <div class="form-group">
        <label>Frequência</label>
        <select id="backup-frequency">
          <option value="daily">Diário</option>
          <option value="weekly" selected>Semanal</option>
          <option value="monthly">Mensal</option>
        </select>
      </div>
      <div class="form-group">
        <label>Email para envio</label>
        <input type="email" id="backup-email" placeholder="seu@email.com">
      </div>
      <button class="btn-primary">Salvar Configurações</button>
    </div>
  </div>
</div>
```

---

## 📦 MÓDULO 17: TUTORIAL INTERATIVO (ONBOARDING) 🎓

### 17.1 Conceito

Sempre que o usuário acessar algo pela **primeira vez** ou "descobrir" uma funcionalidade nova, aparece um **guia interativo** explicando como usar.

### 17.2 Sistema de Descobertas

```sql
-- Registro do que o usuário já viu/aprendeu
CREATE TABLE user_discoveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES team_members(id),
  discovery_key TEXT NOT NULL, -- 'leads_list', 'pipeline_drag', 'beto_chat', etc.
  discovered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  tutorial_completed BOOLEAN DEFAULT false,
  skipped BOOLEAN DEFAULT false,
  UNIQUE(user_id, discovery_key)
);
```

### 17.3 Definição dos Tutoriais

```javascript
// js/config/tutorials.js
export const TUTORIALS = {
  // Primeira vez no sistema
  first_login: {
    name: 'Bem-vindo ao BETO!',
    steps: [
      {
        target: '.sidebar',
        title: 'Menu de Navegação',
        content: 'Use este menu para navegar entre as diferentes áreas do sistema.',
        position: 'right'
      },
      {
        target: '#leads-list',
        title: 'Seus Leads',
        content: 'Aqui você verá todos os seus leads. Clique em um para ver detalhes.',
        position: 'bottom'
      },
      {
        target: '.beto-link',
        title: 'Conheça o BETO',
        content: 'O BETO é seu assistente de IA. Converse com ele para tirar dúvidas!',
        position: 'right'
      }
    ]
  },
  
  // Primeira vez na lista de leads
  leads_list: {
    name: 'Lista de Leads',
    trigger: 'page_visit',
    steps: [
      {
        target: '.filters-bar',
        title: 'Filtros',
        content: 'Use os filtros para encontrar leads específicos por status, temperatura ou dono.',
        position: 'bottom'
      },
      {
        target: '.sortable',
        title: 'Ordenação',
        content: 'Clique nos cabeçalhos das colunas para ordenar a lista.',
        position: 'bottom'
      },
      {
        target: '.thermometer-container',
        title: 'Termômetro',
        content: 'O termômetro mostra a "temperatura" do lead: quente 🔴, morno 🟠 ou frio 🔵.',
        position: 'left'
      },
      {
        target: '.beto-score',
        title: 'BETO Score',
        content: 'Este é o score de 0-1000 calculado pelo BETO baseado em análises.',
        position: 'left'
      }
    ]
  },
  
  // Primeira vez no pipeline
  pipeline: {
    name: 'Pipeline de Vendas',
    trigger: 'page_visit',
    steps: [
      {
        target: '.kanban-column',
        title: 'Colunas do Pipeline',
        content: 'Cada coluna representa uma etapa do seu funil de vendas.',
        position: 'bottom'
      },
      {
        target: '.lead-card',
        title: 'Cards de Lead',
        content: 'Arraste os cards entre colunas para atualizar o status do lead.',
        position: 'right'
      }
    ]
  },
  
  // Primeira vez usando arrastar
  first_drag: {
    name: 'Arrastar e Soltar',
    trigger: 'action',
    steps: [
      {
        title: 'Movimento Registrado!',
        content: 'O status do lead foi atualizado automaticamente. O BETO também registrou essa mudança no histórico.',
        position: 'center'
      }
    ]
  },
  
  // Primeira análise do BETO
  first_analysis: {
    name: 'Análise do BETO',
    trigger: 'action',
    steps: [
      {
        target: '.analysis-result',
        title: 'Análise Completa!',
        content: 'O BETO analisou este lead e gerou um score baseado em diversos fatores.',
        position: 'left'
      },
      {
        target: '.reasoning',
        title: 'Justificativa',
        content: 'Aqui você vê o raciocínio do BETO para chegar neste score.',
        position: 'left'
      }
    ]
  },
  
  // Primeira vez nas configurações
  settings: {
    name: 'Configurações',
    trigger: 'page_visit',
    steps: [
      {
        target: '#integrations-section',
        title: 'Integrações',
        content: 'Conecte seu WhatsApp, configure APIs e personalize o BETO.',
        position: 'right'
      }
    ]
  }
};
```

### 17.4 Componente de Tutorial

```javascript
// js/components/TutorialGuide.js
export class TutorialGuide {
  constructor() {
    this.currentStep = 0;
    this.currentTutorial = null;
    this.overlay = null;
  }
  
  async checkAndShow(discoveryKey) {
    const userId = AuthService.getCurrentUser().id;
    
    // Verificar se já viu este tutorial
    const { data } = await supabase
      .from('user_discoveries')
      .select('*')
      .eq('user_id', userId)
      .eq('discovery_key', discoveryKey)
      .single();
    
    if (data) return; // Já viu
    
    // Mostrar tutorial
    const tutorial = TUTORIALS[discoveryKey];
    if (tutorial) {
      this.show(tutorial, discoveryKey);
    }
  }
  
  show(tutorial, discoveryKey) {
    this.currentTutorial = tutorial;
    this.currentStep = 0;
    this.discoveryKey = discoveryKey;
    
    this.createOverlay();
    this.showStep(0);
  }
  
  showStep(index) {
    const step = this.currentTutorial.steps[index];
    const target = document.querySelector(step.target);
    
    // Highlight no elemento
    if (target) {
      target.classList.add('tutorial-highlight');
    }
    
    // Tooltip
    const tooltip = document.createElement('div');
    tooltip.className = `tutorial-tooltip ${step.position}`;
    tooltip.innerHTML = `
      <div class="tooltip-header">
        <h4>${step.title}</h4>
        <span class="step-counter">${index + 1}/${this.currentTutorial.steps.length}</span>
      </div>
      <p>${step.content}</p>
      <div class="tooltip-actions">
        ${index > 0 ? '<button class="btn-sm" onclick="tutorialGuide.prev()">Anterior</button>' : ''}
        ${index < this.currentTutorial.steps.length - 1 
          ? '<button class="btn-primary btn-sm" onclick="tutorialGuide.next()">Próximo</button>' 
          : '<button class="btn-primary btn-sm" onclick="tutorialGuide.finish()">Concluir</button>'}
        <button class="btn-link" onclick="tutorialGuide.skip()">Pular tutorial</button>
      </div>
    `;
    
    document.body.appendChild(tooltip);
    this.positionTooltip(tooltip, target, step.position);
  }
  
  next() {
    this.clearStep();
    this.currentStep++;
    this.showStep(this.currentStep);
  }
  
  prev() {
    this.clearStep();
    this.currentStep--;
    this.showStep(this.currentStep);
  }
  
  async finish() {
    this.clearStep();
    this.removeOverlay();
    
    // Marcar como visto
    await supabase.from('user_discoveries').insert({
      user_id: AuthService.getCurrentUser().id,
      discovery_key: this.discoveryKey,
      tutorial_completed: true
    });
  }
  
  async skip() {
    this.clearStep();
    this.removeOverlay();
    
    // Marcar como pulado
    await supabase.from('user_discoveries').insert({
      user_id: AuthService.getCurrentUser().id,
      discovery_key: this.discoveryKey,
      skipped: true
    });
  }
}

// Instância global
window.tutorialGuide = new TutorialGuide();
```

### 17.5 CSS do Tutorial

```css
/* Tutorial Overlay */
.tutorial-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  z-index: 9998;
  pointer-events: none;
}

.tutorial-highlight {
  position: relative;
  z-index: 9999;
  box-shadow: 0 0 0 4px rgba(139, 92, 246, 0.5),
              0 0 20px rgba(139, 92, 246, 0.3);
  border-radius: 8px;
  pointer-events: auto;
}

.tutorial-tooltip {
  position: fixed;
  max-width: 320px;
  padding: 20px;
  background: linear-gradient(135deg, #1a1a2e, #0f0f1a);
  border: 1px solid rgba(139, 92, 246, 0.5);
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  z-index: 10000;
  animation: tooltipAppear 0.3s ease;
}

@keyframes tooltipAppear {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.tooltip-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.tooltip-header h4 {
  margin: 0;
  color: #fff;
  font-size: 16px;
}

.step-counter {
  color: #8b5cf6;
  font-size: 12px;
  font-weight: 600;
}

.tutorial-tooltip p {
  color: #a0a0b0;
  line-height: 1.6;
  margin-bottom: 16px;
}

.tooltip-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-link {
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  font-size: 12px;
}

.btn-link:hover {
  color: #8b5cf6;
}

/* Posições do tooltip */
.tutorial-tooltip.right::before {
  content: '';
  position: absolute;
  left: -8px;
  top: 50%;
  transform: translateY(-50%);
  border: 8px solid transparent;
  border-right-color: rgba(139, 92, 246, 0.5);
}

.tutorial-tooltip.bottom::before {
  content: '';
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  border: 8px solid transparent;
  border-bottom-color: rgba(139, 92, 246, 0.5);
}
```

---

## 📦 MÓDULO 18: NÍVEL DE RISCO DE PERDA ⚠️

### 18.1 Conceito

Cada lead recebe um **nível de risco de perda** que ajuda a priorizar negociações e evitar que leads "morram" sem atenção.

### 18.2 Níveis de Risco

| Nível | Cor | Significado |
|-------|-----|-------------|
| 🟢 **BAIXO** | Verde | Lead engajado, responde bem |
| 🟡 **MÉDIO** | Amarelo | Sinais de desinteresse, precisa atenção |
| 🔴 **ALTO** | Vermelho | Risco iminente de perder, ação urgente |

### 18.3 Cálculo do Risco

```javascript
// js/services/RiskCalculator.js
export const RiskCalculator = {
  calculateRisk(lead, memory) {
    let riskScore = 0;
    let factors = [];
    
    // FATOR 1: Tempo sem resposta
    const daysSinceResponse = this.daysSince(memory.last_contact_at);
    if (daysSinceResponse > 14) {
      riskScore += 40;
      factors.push({ factor: 'Sem resposta há mais de 14 dias', impact: 40 });
    } else if (daysSinceResponse > 7) {
      riskScore += 25;
      factors.push({ factor: 'Sem resposta há mais de 7 dias', impact: 25 });
    } else if (daysSinceResponse > 3) {
      riskScore += 10;
      factors.push({ factor: 'Sem resposta há mais de 3 dias', impact: 10 });
    }
    
    // FATOR 2: Histórico de objeções não tratadas
    const untreatedObjections = memory.objections.filter(o => !o.handled).length;
    if (untreatedObjections >= 3) {
      riskScore += 30;
      factors.push({ factor: `${untreatedObjections} objeções não tratadas`, impact: 30 });
    } else if (untreatedObjections >= 1) {
      riskScore += 15;
      factors.push({ factor: `${untreatedObjections} objeção(ões) pendente(s)`, impact: 15 });
    }
    
    // FATOR 3: Última negativa recente
    if (memory.last_negative_at) {
      const daysSinceNegative = this.daysSince(memory.last_negative_at);
      if (daysSinceNegative <= 3) {
        riskScore += 35;
        factors.push({ factor: 'Negativa recente (últimos 3 dias)', impact: 35 });
      } else if (daysSinceNegative <= 7) {
        riskScore += 20;
        factors.push({ factor: 'Negativa na última semana', impact: 20 });
      }
    }
    
    // FATOR 4: Taxa de resposta baixa
    if (memory.response_rate !== null && memory.response_rate < 30) {
      riskScore += 20;
      factors.push({ factor: 'Taxa de resposta baixa (<30%)', impact: 20 });
    }
    
    // FATOR 5: Muitas tentativas de contato sem sucesso
    const failedAttempts = memory.contact_attempts - memory.successful_contacts;
    if (failedAttempts >= 5) {
      riskScore += 25;
      factors.push({ factor: `${failedAttempts} tentativas sem sucesso`, impact: 25 });
    } else if (failedAttempts >= 3) {
      riskScore += 15;
      factors.push({ factor: `${failedAttempts} tentativas sem sucesso`, impact: 15 });
    }
    
    // FATOR 6: Sentimento negativo nas últimas respostas
    const recentResponses = memory.response_history.slice(-3);
    const negativeCount = recentResponses.filter(r => r.sentiment === 'negative').length;
    if (negativeCount >= 2) {
      riskScore += 25;
      factors.push({ factor: 'Respostas recentes negativas', impact: 25 });
    }
    
    // FATOR 7: Score caindo
    if (memory.score_trend === 'down') {
      riskScore += 10;
      factors.push({ factor: 'Score em queda', impact: 10 });
    }
    
    // Determinar nível
    let level;
    if (riskScore >= 60) {
      level = 'ALTO';
    } else if (riskScore >= 30) {
      level = 'MÉDIO';
    } else {
      level = 'BAIXO';
    }
    
    return {
      level,
      score: Math.min(riskScore, 100),
      factors,
      recommendation: this.getRecommendation(level, factors)
    };
  },
  
  getRecommendation(level, factors) {
    if (level === 'ALTO') {
      return 'AÇÃO URGENTE: Contate o lead imediatamente ou reavalie se vale manter no funil.';
    } else if (level === 'MÉDIO') {
      return 'O lead precisa de atenção. Considere uma abordagem diferente ou follow-up personalizado.';
    } else {
      return 'Lead saudável. Continue o processo normal de vendas.';
    }
  },
  
  daysSince(date) {
    if (!date) return 999;
    const now = new Date();
    const then = new Date(date);
    return Math.floor((now - then) / (1000 * 60 * 60 * 24));
  }
};
```

### 18.4 Visualização na Lista de Leads

```javascript
function renderRiskBadge(lead) {
  const risk = lead.risk_level || 'BAIXO';
  
  const config = {
    'BAIXO': { color: '#10b981', icon: '🟢', text: 'Baixo' },
    'MÉDIO': { color: '#f59e0b', icon: '🟡', text: 'Médio' },
    'ALTO': { color: '#ef4444', icon: '🔴', text: 'Alto' }
  };
  
  const { color, icon, text } = config[risk];
  
  return `
    <div class="risk-badge" style="background: ${color}20; color: ${color}; border: 1px solid ${color}40;">
      <span class="risk-icon">${icon}</span>
      <span class="risk-text">${text}</span>
    </div>
  `;
}
```

### 18.5 Detalhes do Risco no Lead

```html
<div class="lead-risk-section">
  <div class="risk-header ${riskLevel.toLowerCase()}">
    <span class="risk-icon">
      ${riskLevel === 'ALTO' ? '🔴' : riskLevel === 'MÉDIO' ? '🟡' : '🟢'}
    </span>
    <div>
      <h4>Risco de Perda: ${riskLevel}</h4>
      <p>${risk.recommendation}</p>
    </div>
  </div>
  
  <div class="risk-factors">
    <h5>Fatores de Risco:</h5>
    <ul>
      ${risk.factors.map(f => `
        <li>
          <span class="factor-name">${f.factor}</span>
          <span class="factor-impact">+${f.impact} pts</span>
        </li>
      `).join('')}
    </ul>
  </div>
  
  <div class="risk-score-bar">
    <div class="bar-fill" style="width: ${risk.score}%"></div>
    <span class="score-label">${risk.score}/100</span>
  </div>
  
  ${riskLevel === 'ALTO' ? `
    <div class="risk-actions">
      <button class="btn-primary" onclick="scheduleUrgentFollowup('${leadId}')">
        📞 Agendar Contato Urgente
      </button>
      <button class="btn-secondary" onclick="moveToLost('${leadId}')">
        ❌ Marcar como Perdido
      </button>
    </div>
  ` : ''}
</div>
```

### 18.6 Coluna na Tabela

```javascript
// Adicionar coluna de risco na lista de leads
function renderLeadRow(lead) {
  return `
    <tr>
      <td>${lead.mtc_id}</td>
      <td>${lead.title}</td>
      <td>${renderThermometer(lead.temperatura_lead)}</td>
      <td>${renderRiskBadge(lead)}</td>  <!-- NOVA COLUNA -->
      <td>${lead.beto_score || 0}</td>
      <!-- ... -->
    </tr>
  `;
}
```

### 18.7 Alertas de Risco Alto

```javascript
// Gerar alertas automáticos para leads de alto risco
async function checkHighRiskLeads() {
  const company = await getCurrentCompany();
  
  const { data: highRiskLeads } = await supabase
    .from('leads_pipeline')
    .select('*, lead_memory(*)')
    .eq('company_id', company.id)
    .eq('risk_level', 'ALTO');
  
  if (highRiskLeads.length > 0) {
    await createNotification({
      type: 'warning',
      title: `⚠️ ${highRiskLeads.length} leads em risco alto!`,
      message: 'Esses leads precisam de atenção urgente para não serem perdidos.',
      related_leads: highRiskLeads.map(l => l.id)
    });
  }
}
```

---

## 📅 CRONOGRAMA DE DESENVOLVIMENTO

### Fase 1: Fundação (2 semanas)
- [ ] Módulo 1: Multi-Tenant (tabelas, RLS)
- [ ] Módulo 6: Migração OpenAI
- [ ] Módulo 8: Responsividade básica

### Fase 2: Core Features (3 semanas)
- [ ] Módulo 2: Rating 0-1000
- [ ] Módulo 12: Entrevista to Gol
- [ ] Módulo 7: Configurações avançadas

### Fase 3: Automação (2 semanas)
- [ ] Módulo 3: Disparo Top 15
- [ ] Módulo 4: Follow-up automático
- [ ] Módulo 5: Temperatura automática

### Fase 4: Polish (2 semanas)
- [ ] Módulo 9: Ordenação lista
- [ ] Módulo 10: Alertas
- [ ] Módulo 11: Pipelines customizáveis

### Fase 5: Integração (1 semana)
- [ ] Evolution API dinâmica
- [ ] Testes E2E
- [ ] Deploy

---

## 🔧 PRÓXIMOS PASSOS IMEDIATOS

1. **Aprovar este escopo** ✅
2. **Criar branch `feature/v1.3-saas`**
3. **Criar migrations SQL para novas tabelas**
4. **Implementar tela de registro de empresa**
5. **Implementar sistema de permissões**

---

**Documentação gerada por:** Claude AI  
**Data:** 07/12/2024  
**Versão do Documento:** 1.0
