# 📋 BETO V2.0 - Plano de Implementação
## Feedback da Reunião com Cliente - 09/12/2024

---

## 🎯 VISÃO GERAL

O objetivo é transformar o Beto de uma IA **passiva** (responde quando perguntado) para uma IA **ativa** (age como um colaborador independente, envia mensagens proativamente, monitora, avisa).

**Conceito Central:** "O Beto é a peça que faltava" - um colaborador virtual que age por conta própria.

---

## 📁 NOVAS ABAS E ESTRUTURA

### 1. PAINEL CENTRAL (Nova página inicial)
- **Objetivo:** Introdução ao Beto antes de cair nos leads
- **Para quem:** Todos os setores (nem todos trabalham com leads)
- **Conteúdo:**
  - Resumo do dia do usuário
  - Tarefas pendentes do SEU SETOR
  - Alertas do Beto
  - Eventos próximos
  - Mensagens proativas do Beto
  
### 2. CLIENTES (Nova aba)
- **Objetivo:** Organizar clientes JÁ FECHADOS (não leads)
- **Divisão:**
  - Possível (pode voltar a comprar)
  - Consolidado (cliente fiel)
- **Campos:**
  - Histórico de compras
  - Valor total gasto
  - Última interação
  - Próximo contato sugerido

---

## 🎨 MUDANÇAS DE UI/UX

### 3. SIDEBAR RETRÁTIL
**Estado Retraído:**
- Só ícones
- Foto de perfil pequena
- Data do dia

**Estado Expandido (hover):**
- Tudo como é hoje
- Transição suave

**Correção no Perfil:**
- Nome ABAIXO do cargo (não acima)
- Layout: Foto → Cargo → Nome

### 4. CALENDÁRIO COM CORES
- 🔵 **Azul:** Lembretes de EQUIPE
- 🟢 **Verde:** Lembretes INDIVIDUAIS  
- 🩷 **Rosa:** Lembretes do SETOR
- Visão geral + visão individual

---

## 🏢 SISTEMA DE SETORES E EQUIPES

### 5. FILTROS POR SETOR
Em todas as telas, adicionar filtros:
- Ver só MEU setor
- Ver só MINHA equipe
- Ver só EU

**Onde aplicar:**
- Pipeline
- Tarefas
- Calendário
- Leads
- Clientes

### 6. DELEGAÇÃO DE TAREFAS
- Atribuir tarefa a outro colaborador
- Ver tarefas do setor todo (não só as suas)
- Notificar quando delegado

### 7. REUNIÕES COM COLABORADORES
- Agendar reunião interna (não só com leads)
- Participantes: colaboradores da empresa
- Integrar com calendário

### 8. MUDANÇA DE CARGOS VIA IA
- Beto sugere promoções baseado em desempenho
- Análise de métricas do colaborador
- Relatório para RH

---

## 🤖 BETO ATIVO (PRINCIPAL FEATURE)

### 9. COMPORTAMENTO PROATIVO
**O Beto deve:**
- Enviar mensagens SEM ser perguntado
- Monitorar situações e AVISAR
- Agir como um colega de trabalho real

**Exemplos de comportamento:**
- "Oi, só passando pra avisar que o João tá de mal humor ta?"
- "Chegou um link de download, expira em 3 dias!"
- "Você tem 3 tarefas atrasadas, quer que eu priorize?"

### 10. MONITOR DE EMAILS (TransferNow)
**Específico para setor de orçamentos:**
- Beto lê emails do colaborador
- Detecta links do TransferNow
- Avisa: "Link expira em X dias"
- Lembra diariamente até expirar

### 11. DETECTOR DE HUMOR
- Analisar tom das mensagens dos funcionários
- Se detectar grosseria → avisar RH
- Se detectar desmotivação → sugerir ação

---

## 💬 WHATSAPP AUTOMÁTICO

### 12. FLUXO DE ATENDIMENTO
```
1. Recebe mensagem no WhatsApp
2. Beto pergunta ao humano: "Quer atender ou deixo no automático?"
3. Se automático → Beto responde humanizado
4. Beto monitora a conversa
5. Se precisar → "Ei, acho que você deveria intervir aqui"
6. Humano assume quando quiser
```

### 13. CONFIGURAÇÕES
- Ativar/desativar resposta automática
- Lista de contatos bloqueados
- Horários de funcionamento
- Mensagens padrão

---

## 🔗 ECOSSISTEMA LINKADO

### 14. REDE INTERCONECTADA
**Conceito:** Tudo é uma malha, não pontos isolados

**Exemplos:**
- Alterar status de lead → atualiza tarefas → notifica equipe → atualiza métricas
- Fechar negócio → move para Clientes → cria histórico → agenda follow-up
- Criar tarefa → notifica responsável → aparece no calendário → conta nas métricas

---

## 🔍 REVISÃO DO SISTEMA DE ATENDIMENTO

### Pontos de Fragmentação Identificados:
1. WhatsApp desconectado do CRM
2. Emails não integrados
3. Tarefas não vinculadas a setores
4. Métricas individuais, não de equipe
5. Calendário não distingue tipos de eventos

### Melhorias Propostas:
1. Integração profunda WhatsApp ↔ CRM
2. Leitura de emails pelo Beto
3. Sistema de setores em tudo
4. Dashboard por setor
5. Calendário com cores e filtros

---

## 📅 ORDEM DE IMPLEMENTAÇÃO SUGERIDA

### Fase 1 - Estrutura Base
1. [ ] Sidebar retrátil
2. [ ] Sistema de setores no banco
3. [ ] Painel Central

### Fase 2 - Funcionalidades Core
4. [ ] Filtros por setor em todas as telas
5. [ ] Aba Clientes
6. [ ] Calendário com cores

### Fase 3 - Beto Ativo
7. [ ] Comportamento proativo
8. [ ] Delegação de tarefas
9. [ ] Reuniões internas

### Fase 4 - Integrações
10. [ ] WhatsApp automático
11. [ ] Monitor de emails
12. [ ] Detector de humor

### Fase 5 - Ecossistema
13. [ ] Rede interconectada
14. [ ] Mudança de cargos via IA

---

## 📝 NOTAS TÉCNICAS

### Banco de Dados - Novas Tabelas Necessárias:
- `sectors` - Setores da empresa
- `clients` - Clientes fechados
- `sector_members` - Usuários por setor
- `internal_meetings` - Reuniões internas
- `email_monitors` - Monitoramento de emails
- `proactive_messages` - Mensagens proativas do Beto

### Integrações Necessárias:
- Gmail API (leitura de emails)
- Evolution API (WhatsApp automático)
- n8n (automações)

---

## ✅ PRÓXIMOS PASSOS

Qual item você quer que eu comece a implementar primeiro?

1. **Sidebar Retrátil** - Rápido, melhoria visual imediata
2. **Painel Central** - Impacto grande, estrutura base
3. **Sistema de Setores** - Fundamental para tudo
4. **Aba Clientes** - Funcionalidade nova importante
5. **Calendário com Cores** - Visual e organizacional
