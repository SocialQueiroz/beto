# 🚀 BETO - ROADMAP DE VERSÕES

## 📋 Histórico de Versões

---

## V0 - Protótipo Inicial
**Status:** ✅ Completo

- Sistema básico de CRM
- Login simples
- Listagem de leads estática
- Sem integrações

---

## V1.0 - Lançamento Base
**Status:** ✅ Completo

- Autenticação com Supabase
- CRUD de leads
- Pipeline visual (Kanban)
- Importação de CSV básica
- Dashboard com métricas

---

## V1.1 - Melhorias de UX
**Status:** ✅ Completo

- Sidebar melhorada
- Termômetro de temperatura
- Sistema de tags
- Filtros avançados
- Responsividade básica

---

## V1.2 - Integrações
**Status:** ✅ Completo

- Integração WhatsApp (Evolution API)
- Sistema de tarefas
- Calendário interno
- Painel financeiro (Asaas)
- Chat com IA (Beto)

---

## V1.3 - Mateus Engine (Sistema Inteligente)
**Status:** 🔄 Em Desenvolvimento

### ✅ Implementado:

1. **Sistema de Análise de Leads (Mateus Engine)**
   - AnalysisService.js - Motor de análise
   - CalibrationService.js - Aprendizado automático
   - Score de 0-1000 baseado em 5 pilares
   - Fallback heurístico inteligente

2. **Ordenação de Colunas**
   - Headers clicáveis na tabela de leads
   - Ordenação por: ID, Nome, Status, Temperatura, Beto Score, Avaliação
   - Toggle ASC/DESC

### 🔄 Em Implementação:

3. **Integração n8n**
   - API Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   - Webhook para disparo de mensagens
   - Automação de atendimento

4. **Sistema de Atendimento Automático (Beto Sales Agent)**
   ```
   Fluxo:
   1. Selecionar 15 leads com maior score não contatados
   2. Disparar mensagem via WhatsApp
   3. IA aprende qual mensagem converte melhor
   4. Meta: Marcar reunião (goal scoring)
   5. Ciclo de aprendizado contínuo
   ```

### 📋 Pendente:

5. **Configurações Avançadas**
   - [ ] Dark mode
   - [ ] Mais opções de temas
   - [ ] Notificações do Beto
   - [ ] Alertas de reuniões

---

## V1.4 - SaaS Multi-tenant (FUTURO)
**Status:** 📋 Planejado

### Arquitetura Multi-empresa:

```
Hierarquia:
├── Master (Você - Administrador Global)
│   └── Empresas
│       └── Empresa SM
│           ├── Master_SM (Admin da empresa)
│           └── Usuários
│               ├── João (RH)
│               ├── Maria (Vendas)
│               └── Pedro (Marketing)
```

### Features Planejadas:

1. **Cadastro de Empresas**
   - Código da empresa
   - Senha padrão inicial
   - Criação automática de bancos de dados

2. **Onboarding de Usuários**
   - Tooltips explicativos
   - Walkthrough interativo
   - Coach marks

3. **Níveis de Permissão**
   - Admin (tudo)
   - Gerente (ver + editar equipe)
   - Vendedor (ver + editar próprios leads)
   - Visualizador (apenas ver)

4. **Configurações por Empresa**
   - Quem pode ver painel financeiro
   - Quem pode importar leads
   - Quem pode ver relatórios

5. **Bancos de Dados Separados**
   - MTC: Supabase (mantém)
   - Clientes: Bancos criados dinamicamente

---

## 🎯 Cronograma Sugerido

| Versão | Feature Principal | Estimativa |
|--------|-------------------|------------|
| V1.3.1 | Ordenação + Fix Scores | ✅ Feito |
| V1.3.2 | Integração n8n | 1 semana |
| V1.3.3 | Atendimento Automático | 2 semanas |
| V1.3.4 | Configurações | 1 semana |
| V1.4.0 | Multi-tenant (SaaS) | 4+ semanas |

---

## 📝 Notas Técnicas

### APIs Utilizadas:
- **Groq (IA):** llama-3.1-70b-versatile
- **Supabase:** Banco de dados + Auth
- **Evolution:** WhatsApp Business
- **Asaas:** Pagamentos
- **n8n:** Automações

### Chave n8n:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5MzczMjM0My0zMzM0LTQ1MzEtODlhOC1jZDA5NjNmNzY4MDEiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY0OTM4NzYzfQ.XmCB7e5h13cKhqekOv52hY5T9P7zdBxNScZzSj9wIOo
```

---

**Última atualização:** 05/12/2024
