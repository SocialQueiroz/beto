# BETO CRM v2 - Master Plan

Este documento serve como guia mestre para a implementação da versão 2.0 do sistema Beto.

---

## 1. BETO CRM v2 (Core)
Foco: Melhoria da gestão comercial e visualização de dados.

- [x] **Pipeline Visual (Kanban Comercial)**
    - [x] Implementar drag-and-drop real para mover leads entre estágios.
    - [x] Visualização rápida de valor total por coluna.
- [ ] **Múltiplos Pipelines**
    - [x] Suporte para diferentes fluxos: MTC, ZAIA, Route, Outros.
    - [ ] Seletor de pipeline na interface (opcional - por enquanto fixo em MTC).
- [ ] **LifeCycle Completo**
    - [ ] Definir estados: Lead → Qualificado → Cliente → Risco → Cancelado.
    - [ ] Automação de mudança de status baseada em ações.
- [ ] **Mapa de Leads (Geo)**
    - [ ] Integração com Mapbox ou Leaflet.
    - [ ] Plotar pinos baseados na cidade/endereço do lead.
- [ ] **Filtros Avançados**
    - [ ] Sidebar de filtros: Origem, Cidade, Ticket, Responsável, Temperatura.
    - [ ] Salvar filtros personalizados.
- [x] **Timeline Unificada**
    - [x] Aba "Histórico" no modal do lead.
    - [x] Agregar: Tarefas, Mensagens (WPP), Pagamentos, Notas e Mudanças de Status.
- [ ] **Integração WhatsApp**
    - [ ] Link "Click to Chat" inteligente.
    - [ ] (Futuro) Webhook para logar mensagens automaticamente.
- [ ] **Auto-Temperatura (IA)**
    - [ ] Algoritmo para definir HOT/WARM/COLD baseado em: tempo sem contato, interações, valor.

---

## 2. BETO OPS (Operacional)
Foco: Gestão de tarefas internas e processos pós-venda.

- [ ] **Kanban Operacional**
    - [ ] Board separado do comercial.
    - [ ] Colunas: A Fazer, Fazendo, Bloqueado, Concluído.
- [ ] **Sistema de Tarefas**
    - [ ] CRUD de tarefas com Prioridade (Alta/Média/Baixa).
    - [ ] Data de vencimento e atribuição a usuários.
- [ ] **Checklists Automáticos (Onboarding)**
    - [ ] Gatilho: Lead vira "Cliente" → Criar lista de tarefas padrão.
- [ ] **Automação Interna**
    - [ ] Gatilhos de notificação (ex: tarefa atrasada).
- [ ] **Rotinas Agendadas**
    - [ ] Tarefas recorrentes (ex: "Revisão Semanal").
- [ ] **Agenda Compartilhada**
    - [ ] Visualização de tarefas de todos os membros no calendário.
- [ ] **Alertas de Atraso (IA)**
    - [ ] Beto AI monitora prazos e avisa sobre riscos.

---

## 3. BETO DOCS (Jurídico)
Foco: Contratos e propostas.

- [ ] **Editor de Modelos**
    - [ ] Criar templates HTML/Markdown para contratos (Route, ZAIA, etc).
    - [ ] Variáveis dinâmicas (ex: `{{cliente_nome}}`, `{{valor}}`).
- [ ] **Geração Automática**
    - [ ] Botão "Gerar Contrato" no lead.
    - [ ] Preenchimento automático com dados do CRM.
- [ ] **Assinatura Eletrônica**
    - [ ] Integração via API (Clicksign, Shodo ou solução própria simples).
- [ ] **Gestão de Status**
    - [ ] Enviado / Visualizado / Assinado / Pendente.
- [ ] **Histórico de Revisões**
---

## 5. BETO FINANCE (Futuro)
Foco: Gestão financeira integrada.

- [ ] **Integração Stripe/PIX**
    - [ ] Links de pagamento.
- [ ] **Webhooks de Pagamento**
    - [ ] Baixa automática de faturas.
- [ ] **Cobrança Recorrente**
    - [ ] Gestão de assinaturas.
- [ ] **Painel Financeiro**
    - [ ] Recebidos, Atrasados, Previstos.
- [ ] **Histórico Financeiro**
    - [ ] Extrato por cliente.

---

## 6. Requisitos de Banco de Dados (Supabase)

Para suportar a V2, precisaremos criar/alterar as seguintes tabelas:

1.  `pipelines`: id, nome (MTC, ZAIA...), etapas (json).
2.  `tasks`: id, titulo, descricao, prioridade, status, lead_id (opcional), user_id, due_date.
3.  `contracts`: id, lead_id, template_id, status, conteudo, data_assinatura, validade.
4.  `contract_templates`: id, nome, conteudo_base.
5.  `transactions`: id, lead_id, valor, status, data_pagamento, metodo.
6.  `audit_log`: id, user_id, acao, tabela_afetada, timestamp.

---
