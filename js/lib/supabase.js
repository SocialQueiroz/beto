// Supabase Client Configuration
const SUPABASE_URL = 'https://acfcilnkegtvbuxkyxvk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjZmNpbG5rZWd0dmJ1eGt5eHZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5NDE2MjksImV4cCI6MjA3OTUxNzYyOX0.iXI4i3tRXe9qgHeq5kZdrJHn62eEnD47dWOIfiVn3H8';

const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Wrapper para suprimir erros 404 (tabelas que não existem)
const originalFetch = window.fetch;
window.fetch = async function(...args) {
  try {
    const response = await originalFetch.apply(this, args);
    
    // Suprimir logs de erro 404 do Supabase no console
    if (!response.ok && response.status === 404 && args[0]?.includes?.('supabase.co')) {
      // Criar uma cópia da resposta para não afetar o código
      const clonedResponse = response.clone();
      
      // Não mostrar erro no console
      return clonedResponse;
    }
    
    return response;
  } catch (error) {
    // Se for erro de rede, deixar passar
    throw error;
  }
};

export const supabase = _supabase;
