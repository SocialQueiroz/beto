# BETO SCORE — DOCUMENTAÇÃO OFICIAL (v1)

## 📌 O que é o BETO Score

BETO Score é um sistema de inteligência de qualificação de leads baseado em pesquisa externa, compilação de dados, análise com LLM e refinamento contínuo via aprendizado estatístico, capaz de entregar uma nota real de compatibilidade (0–1000) entre um lead e o Score Match Profile definido pelo usuário durante a Entrevista de Gol.

**Não é apenas um "lead score".**
**É um motor de avaliação evolutivo.**

---

## 🌐 1. Objetivo central

Responder uma única pergunta:

> "Esse lead combina com a minha forma de vender?"

A gente não avalia só o lead.
A gente avalia o lead contra a estratégia do usuário.

---

## 🧩 2. Componentes fundamentais

O BETO Score possui quatro camadas principais:

1. **Coleta externa de informações**
2. **Filtragem e organização**
3. **Análise por critérios**
4. **Refinamento por aprendizagem**

---

## 🧩 3. Coleta externa (Data Gathering)

Sempre que um lead é cadastrado no BETO, o sistema faz pesquisas ativas utilizando nome da empresa + endereço para garantir desambiguação.

Ele busca em fontes públicas:
- Site institucional
- LinkedIn (empresa e principais líderes)
- Facebook
- Instagram Business
- Google Business
- Econodata
- CNPJ público
- Dados de avaliações públicas
- Observações extraídas de páginas "Sobre nós", "Serviços" e "Time"

> **Importante:** BETO não lê HTML bruto inteiro.
> Ele só busca trechos relevantes usando uma API externa de filtragem como Jina (ou equivalente).

---

## 🧩 4. Filtragem (Data Cleaning)

Depois da coleta, vem a etapa de limpeza:

Cada página coletada vira um JSON enxuto com dados como:
- Segmento
- Região de atuação
- Tamanho do time
- Linguagem utilizada
- Serviços oferecidos
- Palavras-chave
- Posicionamento de marca
- Indícios de orçamento / nível de maturidade

Esse JSON filtrado é pequeno, barato para processar e extremamente útil.

---

## 🧩 5. Análise inteligente com LLM

Cada JSON filtrado é analisado pelo modelo **ChatGPT 4o Mini** usando um prompt fixo:

> "Com base no conjunto de dados fornecido, avalie os 100 critérios listados no Score Match Profile ativo e gere uma nota final (0–1000).
> Retorne também uma justificativa resumida e os critérios com maior impacto positivo e negativo."

**Por que 4o Mini?**
- ✅ Barato
- ✅ Rápido
- ✅ Ideal para classificação
- ✅ Baixa latência
- ✅ Mantém consistência

---

## 🧩 6. Score Match Profile (SMP)

O SMP é o segredo do BETO.

Ele é definido durante a **Entrevista de Gol**.

O usuário responde perguntas simples como:
- Sua meta é reuniões marcadas?
- Ou portfólio visualizado?
- Você chama o lead por telefone?
- Você manda e-mail?
- Você vende contrato longo ou pontual?
- Ticket médio
- Região
- Nicho preferencial

Isso gera um **perfil de pesos**.

### Exemplo de pesos (simplificado)

| Critério | Peso |
|----------|------|
| Prioridade reunião | 200 |
| Prioridade WhatsApp | 150 |
| Ticket ≥ 5k | 100 |
| CNPJ ativa | 50 |
| Time > 10 pessoas | 30 |

**Dois usuários não terão o mesmo SMP.**
**Isso torna cada BETO único.**

---

## 🧩 7. Avaliação por 100 critérios

Esses 100 critérios são divididos em:

- **50 critérios fixos** (nível universal)
- **30 critérios comportamentais**
- **20 critérios personalizáveis**

### Exemplos de critérios fixos:
- CNPJ ativo?
- Site funcional?
- Possui redes sociais atualizadas?
- Tem equipe comercial?
- Tem mais de 1 canal de contato?

### Exemplos de comportamentais:
- Linguagem corporativa (formal x casual)
- Maturidade digital
- Frequência de postagens
- Estratégia ativa de marketing detectável

### Exemplos de personalizáveis:
- Região-alvo
- Nicho ideal
- Tipo de contrato preferido
- Público decisor

### Nota final (0 a 1000)

A nota é calculada por:

```
BETO_SCORE = SOMA(critério.valor * critério.peso)
```

Simples, legível e lógico.

---

## 🧩 8. Justificativa

Além da nota, o BETO entrega:
- 5 pontos fortes relevantes
- 5 pontos fracos relevantes
- Recomendação de contato (Sim/Não)

Em linguagem humana simples:

> "Empresa com boa presença digital e maturidade jurídica, mas sinais fracos de orçamento e equipe enxuta. Recomendado enviar portfólio antes de marcar reunião."

---

## 🧩 9. Refinamento automático (aprendizagem)

Quando o usuário fecha um lead, ele clica em:
**"Contrato fechado"**

O BETO então:
1. Salva os critérios usados nesse lead
2. Analisa quais critérios se repetem
3. Aumenta o peso desses critérios no SMP

### Forma simples de "inteligência"

**Regra:**
> Quanto mais um critério aparece em leads fechados, mais peso ele ganha automaticamente.

Isso gera:
- ✅ Precisão crescente
- ✅ Personalização real
- ✅ Melhoria contínua

**Você não precisa treinar nada.**
**BETO treina a si mesmo.**

---

## 🧩 10. Estrutura de dados (modelo oficial)

### Lead
```json
{
  "nome": "string",
  "endereco": "string",
  "fontes": [],
  "dadosFiltrados": {},
  "criterios": {},
  "notaFinal": 0,
  "justificativa": "string",
  "scoreMatchID": "uuid"
}
```

### Score Match Profile
```json
{
  "usuarioID": "uuid",
  "criterios": [],
  "pesos": {},
  "historicoFechados": [],
  "atualizacaoPesosAutomatica": true
}
```

---

## 📁 Arquivos implementados

- `js/services/BetoScoreService.js` - Serviço completo
- `js/pages/LeadsList.js` - Coluna BETO Score + botão Analisar
- `css/beto-score.css` - Estilos visuais
- `database/beto_score_migration.sql` - Migração do banco

---

**Status:** ✅ Implementado
**Versão:** 1.0
**Data:** 07/12/2024
