// API Configuration - BETO V1.3
export const CONFIG = {
  // OpenAI - IA Principal (GPT-4o-mini)
  openai: {
    apiKey: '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',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    maxTokens: 1000
  },
  
  // Groq - Apenas para transcrição de áudio (Whisper)
  groq: {
    apiKey: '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',
    baseUrl: 'https://api.groq.com/openai/v1',
    whisperModel: 'whisper-large-v3'
  },
  
  // Asaas - Pagamentos
  asaas: {
    apiKey: '$aact_prod_000MzkwODA2MWY2OGM3MWRlMDU2NWM3MzJlNzZmNGZhZGY6OjY0OGE2MjMzLWUyMTItNGVjOS05MTVjLTk4NTlkNTllYTRjOTo6JGFhY2hfOTdhY2RjNmEtMTJjZS00ZjMxLTkxZjEtNWVhYmIxNmZlOWM0',
    baseUrl: 'https://www.asaas.com/api/v3', // Produção
    sandboxUrl: 'https://sandbox.asaas.com/api/v3'
  },
  
  // Evolution API - WhatsApp
  evolution: {
    apiKey: '12346789098765422222345678876543',
    baseUrl: 'https://n8n-evolution.jysluy.easypanel.host',
    instanceName: 'eea22691-b278-4bb9-bdd4-c97182560769'
  },
  
  // N8N - Automação
  n8n: {
    apiKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5MzczMjM0My0zMzM0LTQ1MzEtODlhOC1jZDA5NjNmNzY4MDEiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY0OTM4NzYzfQ.XmCB7e5h13cKhqekOv52hY5T9P7zdBxNScZzSj9wIOo',
    baseUrl: 'https://seu-n8n-url.com'
  },
  
  // Jina AI - Ler conteúdo de páginas web
  jina: {
    baseUrl: 'https://r.jina.ai'
  }
};

