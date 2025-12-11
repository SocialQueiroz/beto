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
  },
  
  // Google OAuth - Login com Google + Calendar + Gmail + Drive
  google: {
    clientId: '768362122414-3qrh3d1h3i8pf4hcorvhvgjl8lp2jef5.apps.googleusercontent.com',
    clientSecret: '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',

    // Detecta automaticamente se está em localhost ou produção
    get redirectUri() {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://beto.mtc.center';
      return `${origin}/auth/google/callback`;
    },
    scopes: [
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/drive.file'
    ]
  },

  
  // Stripe - Pagamentos de Assinatura
  stripe: {
    publicKey: 'pk_test_51S3474GhRxEKAVqOc0crPyEAc350J9EgGGXAnhXmM6wpXCUetXbled26tGOvXUSf0pKssR6GREGL8LcaOi0g9QLM00rpf2OLW5',
    secretKey: 'sk_test_51S3474GhRxEKAVqOuDjhGLnak0Q6Bqe8qA7eYty3SUKGAzcRMNzKwhNci6visiJtmym5cse8B3xTdP8pFZG5h3DG002xvvkCyd'
  },

  // Apify - Prospecção de Leads (Google Maps Email Extractor)
  apify: {
    apiKey: 'apify_api_n2Mz5vMGMtfqkArMbkuk3svPWUfyUo358kQu',
    baseUrl: 'https://api.apify.com/v2',
    actorId: 'compass/google-maps-email-extractor' // Google Maps Email Extractor
  }
};


