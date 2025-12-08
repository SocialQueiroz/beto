# 🚀 BETO V1.3 ROADMAP: A Era da Inteligência

> **Objetivo:** Transformar o Beto de um CRM passivo em um Agente de Inteligência de Vendas Ativo, Seguro e Mobile.

---

## 1. 🧠 O Cérebro do Mateus (AI Rating System)
Implementação do sistema de pontuação preditiva (0-1000) baseado em inteligência artificial.

### Funcionalidades:
- **🕵️‍♂️ Deep Research (Enriquecimento):**
  - O sistema **não busca novos leads**, mas investiga a fundo os leads já importados.
  - Busca dados na web (Google, LinkedIn, Site) para completar o perfil do lead.
  - Extração de "Pistas Digitais" para qualificação.
  
- **📊 Os 5 Pilares de Avaliação:**
  1. **🎯 Niche Match:** Compatibilidade exata com o nicho alvo.
  2. **🏢 Company Size:** Estimativa de porte e faturamento.
  3. **🚨 Pain Signals:** Identificação de problemas que vendem a solução.
  4. **💻 Digital Maturity:** Nível tecnológico da empresa.
  5. **📈 Growth Signals:** Sinais de expansão e contratação.

- **🔄 Auto-Calibragem (Machine Learning):**
  - O sistema monitora a coluna "FECHADO" do Kanban.
  - Ajusta os pesos dos critérios automaticamente baseando-se no perfil de quem realmente compra.

---

## 2. 🛡️ Blindagem de Segurança (Security First)
Correção crítica das vulnerabilidades da V2.

### Implementações:
- **🔐 Backend-for-Frontend (BFF):**
  - Remoção de todas as chamadas de API do lado do cliente (Browser).
  - Implementação de **Supabase Edge Functions** para intermediar chamadas.
- **🔑 Gestão de Segredos:**
  - API Keys (Grok, Asaas, Evolution) armazenadas apenas em variáveis de ambiente seguras no servidor.
- **🔒 Row Level Security (RLS):**
  - Auditoria e reforço das regras de acesso ao banco de dados.

---

## 3. 📱 UX Mobile & Responsividade
Garantir que o Beto seja uma ferramenta de campo, não apenas de escritório.

### Melhorias:
- **📱 Interface Responsiva:**
  - Refatoração CSS com Media Queries.
  - Kanban adaptativo (Colunas -> Lista Vertical no Mobile).
- **👆 Touch-Friendly:**
  - Botões e áreas de clique otimizados para toque.
  - Menu de navegação mobile (Hambúrguer).

---

## 4. 🏗️ Arquitetura "Smart Cloud" (Custo Zero/Baixo)
Engenharia eficiente para manter o sistema potente sem custos mensais altos.

### Stack Tecnológica V1.3:
- **Banco de Dados:** Supabase (PostgreSQL) - Tabelas `beto_v1_3_*`.
- **Backend:** Supabase Edge Functions (Deno/Node).
- **IA (Cérebro):** Google Gemini 1.5 Flash (Alta velocidade, baixo custo) + Grok (Refinamento).
- **Leitura Web:** Jina AI Reader (HTML -> Markdown para economia de tokens).
- **Fila:** Supabase Realtime + Cron Jobs para processamento em background.

---

## 📅 Fases de Desenvolvimento

### Fase 1: Fundação & Segurança
- [ ] Configurar Supabase Edge Functions.
- [ ] Migrar chamadas de API críticas para o servidor.
- [ ] Criar estrutura de banco de dados `beto_v1_3`.

### Fase 2: Inteligência (Rating)
- [ ] Implementar agente de scraping/leitura.
- [ ] Criar lógica de pontuação (Rating Service).
- [ ] Integrar com IA para análise.

### Fase 3: Interface & Mobile
- [ ] Refatorar CSS para Mobile First.
- [ ] Criar visualização de Score no Kanban/Lista.
- [ ] Dashboards de inteligência.

---

**Status:** 🟢 PLANEJAMENTO CONCLUÍDO
**Início Previsto:** Imediato
