# 🔐 Sistema de Segurança do Beto

## Conceito de Segurança Multi-Camada

O Beto tem acesso total aos dados da empresa, mas implementa um sistema de segurança para evitar abusos.

### 1. Ações Críticas Bloqueadas

O Beto **NÃO PODE** executar diretamente:
- Mudanças de cargo/role
- Alteração de permissões de acesso
- Exclusão de dados sensíveis
- Transferência de propriedade
- Acesso a módulos financeiros sem aprovação
- Qualquer ação que afete a hierarquia

### 2. Solicitações de Acesso

Quando um colaborador pede algo crítico ao Beto:

```
Colaborador: "Beto, preciso urgentemente do acesso ao financeiro"

Beto: "Entendi sua necessidade. Não posso liberar esse acesso diretamente,
mas enviei uma solicitação para o líder da empresa. Ele será notificado
e poderá aprovar ou negar sua solicitação.

Enquanto isso, posso te ajudar com outras informações que você tem acesso?"
```

### 3. Fluxo de Aprovação

1. **Colaborador** faz solicitação via Beto
2. **Beto** analisa o pedido e avalia o risco
3. **Beto** cria uma entrada em `beto_access_requests`
4. **Líder** recebe notificação no Painel de Sugestões
5. **Líder** aprova, nega ou solicita mais informações
6. **Beto** notifica o colaborador sobre a decisão

### 4. Análise de Risco do Beto

Para cada solicitação, o Beto avalia:
- Histórico do colaborador
- Contexto da solicitação (urgência, horário)
- Padrão de comportamento (solicitações frequentes?)
- Alinhamento com as funções do cargo
- Potencial de dano se aprovado

### 5. Insights Proativos

O Beto monitora padrões e gera insights:

**Performance:**
- Taxa de conclusão de tarefas
- Tempo médio de resposta
- Leads convertidos

**Comportamento:**  
- Tom das mensagens (análise de sentimento)
- Padrões de horário de trabalho
- Interação com colegas

**Alertas:**
- Quedas bruscas de performance
- Sentimentos negativos persistentes
- Solicitações suspeitas

### 6. Multi-Tenant

- Cada empresa tem seu próprio conjunto de dados
- RLS (Row Level Security) garante isolamento
- Beto só acessa dados da empresa autenticada
- Nenhum dado vaza entre empresas

## Tabelas Relacionadas

- `beto_leader_insights` - Insights e sugestões para o líder
- `beto_access_requests` - Solicitações de acesso/permissão
- `beto_team_analytics` - Métricas agregadas da equipe
- `beto_monitoring_config` - Configurações de monitoramento

## Implementação no Beto AI

O system prompt do Beto deve incluir:

```
REGRAS DE SEGURANÇA:
1. NUNCA execute ações que mudem permissões, cargos ou acessos
2. Se o usuário pedir algo sensível, crie uma solicitação de aprovação
3. Avise o usuário que a solicitação foi enviada para o líder
4. Não forneça dados financeiros detalhados para não-autorizados
5. Em caso de dúvida, SEMPRE pergunte ao líder antes de agir
```
