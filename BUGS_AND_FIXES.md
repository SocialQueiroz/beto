# 🚨 RELATÓRIO DE BUGS E CORREÇÕES PENDENTES (BETO CRM)

## 1. Erro na Troca de Senha (AuthService)
**Problema:** O usuário relata erro persistente ao tentar alterar a senha no primeiro login.
**Causa Provável:**
- O update no Supabase pode estar falhando silenciosamente ou retornando erro não tratado.
- O objeto `user` no `localStorage` pode não estar sendo atualizado após a troca, fazendo com que o sistema ache que a senha ainda precisa ser trocada.
**Solução Técnica:**
- Revisar `AuthService.changePassword`.
- Garantir que o campo `must_change_password` seja setado para `false` no banco.
- Forçar atualização do `localStorage` com os novos dados do usuário imediatamente após o sucesso do update.

## 2. Layout da Sidebar Quebrado (Visual)
**Problema:** A parte inferior da sidebar (perfil do usuário, data, botão sair) está desconfigurada, com elementos vazando e sobrepostos.
**Solução Técnica:**
- Refazer o CSS de `.sidebar-footer` e `.user-info`.
- Ajustar tamanhos de fonte e espaçamentos para evitar overflow.
- Corrigir o botão de "Sair" para ter tamanho proporcional.
- Garantir que a data não quebre o layout horizontalmente.

## 3. Funcionalidade de Importar CSV Sumiu
**Problema:** A importação de CSV, que é o "coração" do sistema, não está presente na página de Configurações.
**Solução Técnica:**
- Reimplementar a lógica de Importação de CSV (usando `PapaParse`).
- Adicionar uma seção dedicada "Importação de Dados" na página de Configurações.
- Garantir que a importação permita associar Tags e Responsáveis (como solicitado anteriormente).

## 4. Layout da Página de Configurações
**Problema:** O layout atual usa "Abas" (Tabs), mas o usuário solicitou uma "Landing Page Contínua" (scroll vertical).
**Solução Técnica:**
- Remover o sistema de abas (`initTabs`).
- Renderizar todos os componentes (Usuários, Tags, Importação) sequencialmente na página `Settings.js`.
- Adicionar âncoras ou apenas separar por títulos claros (`<h2>` ou cartões distintos).

---
**Status:** Aguardando execução das correções acima.
