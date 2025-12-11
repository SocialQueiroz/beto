# 🧪 GUIA DE TESTE COMPLETO - BETO CRM

## 📋 PRÉ-REQUISITOS

1. ✅ Execute `database/FINAL_SETUP_CHECK.sql` no Supabase
2. ✅ Verifique se todas as colunas aparecem na query final
3. ✅ Limpe o localStorage do navegador (F12 → Application → Local Storage → Clear All)
4. ✅ Recarregue a página (Ctrl + Shift + R)

---

## 🎯 TESTE 1: CRIAÇÃO DE CONTA DE EMPRESA

### Passos:
1. Acesse `http://localhost:3000`
2. Clique em "Criar Conta"
3. Preencha:
   - **Nome da Empresa:** Empresa Teste
   - **Nome Completo:** João Silva
   - **Email:** joao@empresateste.com
   - **Senha:** senha123
4. Clique em "Criar Conta"

### ✅ Resultado Esperado:
- Conta criada com sucesso
- Redirecionado para o sistema
- Empresa criada no banco com `setup_completed = false`

---

## 🎯 TESTE 2: PRIMEIRO LOGIN - TROCA DE SENHA

### Cenário:
Se você criar um colaborador manualmente no banco com `first_login = true` e `password_changed = false`

### ✅ Resultado Esperado:
- Modal de "Bem-vindo! Este é seu primeiro acesso"
- Solicita nova senha
- Após trocar, marca `password_changed = true` e `first_login = false`

---

## 🎯 TESTE 3: SETUP DA EMPRESA

### Passos:
1. Após criar a conta, o sistema deve automaticamente:
   - Mostrar overlay "Preparando seu ambiente"
   - Criar pipeline padrão
   - Configurar preferências
   - Preparar estrutura de equipe
   - Preparar integrações
   - Configurar sistema de leads
   - Ativar o Beto AI

### ✅ Resultado Esperado:
- Overlay aparece
- Barra de progresso avança
- Mensagem "Tudo pronto! 🎉"
- Campo `setup_completed = true` no banco
- Redirecionado para o dashboard

---

## 🎯 TESTE 4: ONBOARDING (GUIA DO USUÁRIO)

### Passos:
1. Se `onboarding_completed = false` na empresa
2. Sistema deve mostrar tutorial/guia

### ✅ Resultado Esperado:
- Guia de boas-vindas aparece
- Explica funcionalidades principais
- Ao finalizar, marca `onboarding_completed = true`

---

## 🎯 TESTE 5: ENTREVISTA (DNA DA EMPRESA)

### Passos:
1. Acesse `#/goal-interview`
2. Responda as perguntas sobre:
   - Objetivos da empresa
   - Metas de vendas
   - Processo de vendas
   - Desafios

### ✅ Resultado Esperado:
- Perguntas aparecem
- Respostas são salvas no campo `dna` (JSONB) da tabela `companies`
- Beto usa essas informações para personalizar sugestões

---

## 🎯 TESTE 6: CONVITE PARA COLABORADORES

### Passos:
1. Acesse "Equipe" (sidebar)
2. Clique em "Convidar Membro"
3. Preencha:
   - **Nome:** Maria Santos
   - **Email:** maria@empresateste.com
   - **Cargo:** Vendedora
   - **Setor:** Vendas
4. Envie convite

### ✅ Resultado Esperado:
- Novo registro em `team_members`
- `first_login = true` (para forçar troca de senha)
- `company_id` = ID da empresa
- Aparece na lista de equipe

---

## 🎯 TESTE 7: CONFIGURAÇÃO DE SETORES

### Passos:
1. Acesse "Configurações" → "Setores"
2. Clique em "Criar Setor"
3. Preencha:
   - **Nome:** Vendas
   - **Descrição:** Equipe de vendas
   - **Líder:** João Silva
4. Salve

### ✅ Resultado Esperado:
- Novo registro em `sectors`
- `company_id` = ID da empresa
- `leader_id` = ID do João
- Aparece na lista de setores

---

## 🎯 TESTE 8: PAINEL DO LÍDER (ADMIN)

### Passos:
1. Faça login como admin/owner
2. Verifique se aparece "Sugestões" na sidebar
3. Clique em "Sugestões"
4. Acesse `#/leader`

### ✅ Resultado Esperado:
- Página carrega
- 3 abas: Insights, Solicitações de Acesso, Performance da Equipe
- Exemplos de insights aparecem
- Só admins conseguem acessar

---

## 📊 CHECKLIST FINAL

Após executar todos os testes, verifique:

- [ ] ✅ Criação de conta funciona
- [ ] ✅ Primeiro login solicita troca de senha
- [ ] ✅ Setup da empresa executa automaticamente
- [ ] ✅ Onboarding aparece para novos usuários
- [ ] ✅ Entrevista salva DNA da empresa
- [ ] ✅ Convite de colaboradores funciona
- [ ] ✅ Setores podem ser criados e gerenciados
- [ ] ✅ Painel do líder aparece para admins
- [ ] ✅ Sem erros 400/404/406 no console
- [ ] ✅ Todos os dados são isolados por `company_id`

---

## 🐛 SE ALGO NÃO FUNCIONAR

### Problema: Setup não executa
**Solução:** Verifique se `setup_completed = false` na tabela `companies`

### Problema: Primeiro login não solicita senha
**Solução:** Verifique se `first_login = true` e `password_changed = false` na tabela `profiles` ou `team_members`

### Problema: Onboarding não aparece
**Solução:** Verifique se `onboarding_completed = false` na tabela `companies`

### Problema: Erros 400 no console
**Solução:** Execute `database/ADD_MISSING_COLUMNS.sql` novamente

---

## 🚀 APÓS TODOS OS TESTES

Se tudo funcionar:
1. ✅ O Beto está pronto para produção!
2. ✅ Faça backup do banco de dados
3. ✅ Configure variáveis de ambiente de produção
4. ✅ Deploy! 🎉
