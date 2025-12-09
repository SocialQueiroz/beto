# 🔧 Guia Completo - Configuração Google Cloud para o Beto

## Visão Geral
O Beto precisa das seguintes APIs do Google:
- **Gmail API** - Envio de emails
- **Google Calendar API** - Agendamentos
- **Google Drive API** - Armazenamento de arquivos da equipe

---

## PASSO 1: Criar ou Acessar o Projeto

1. Acesse: https://console.cloud.google.com/
2. Faça login com sua conta Google
3. No topo da página, clique no dropdown de projetos
4. Clique em **"Novo Projeto"**
   - Nome: `Beto CRM`
   - Organização: deixe padrão
5. Clique **"Criar"** e aguarde
6. Selecione o projeto recém-criado

---

## PASSO 2: Habilitar as APIs

1. No menu lateral, vá em **"APIs & Services"** > **"Library"**

2. **Habilitar Gmail API:**
   - Busque: `Gmail API`
   - Clique no resultado
   - Clique **"Enable"** (azul)

3. **Habilitar Google Calendar API:**
   - Busque: `Google Calendar API`
   - Clique no resultado
   - Clique **"Enable"**

4. **Habilitar Google Drive API:**
   - Busque: `Google Drive API`
   - Clique no resultado
   - Clique **"Enable"**

5. **Habilitar Google+ API (para login):**
   - Busque: `Google+ API` ou `People API`
   - Clique **"Enable"**

---

## PASSO 3: Configurar Tela de Consentimento OAuth

1. Vá em **"APIs & Services"** > **"OAuth consent screen"**

2. Selecione **"External"** (para permitir qualquer conta Google)
   - Clique **"Create"**

3. **Preencha as informações:**
   - **App name:** `Beto CRM`
   - **User support email:** seu email
   - **App logo:** (opcional) upload do logo do Beto
   - **App domain:** (deixe em branco por enquanto)
   - **Developer contact email:** seu email

4. Clique **"Save and Continue"**

5. **Scopes (Permissões):**
   - Clique **"Add or Remove Scopes"**
   - Adicione os seguintes escopos:
   
   ```
   https://www.googleapis.com/auth/userinfo.email
   https://www.googleapis.com/auth/userinfo.profile
   https://www.googleapis.com/auth/calendar
   https://www.googleapis.com/auth/gmail.send
   https://www.googleapis.com/auth/drive.file
   ```
   
   - Você pode buscar cada um ou colar diretamente
   - Clique **"Update"**
   - Clique **"Save and Continue"**

6. **Test Users (Usuários de Teste):**
   - Enquanto o app estiver em modo de teste, adicione emails que podem usar:
   - Clique **"Add Users"**
   - Adicione seu email e outros testadores
   - Clique **"Save and Continue"**

7. Revise e clique **"Back to Dashboard"**

---

## PASSO 4: Criar Credenciais OAuth 2.0

1. Vá em **"APIs & Services"** > **"Credentials"**

2. Clique **"+ Create Credentials"** > **"OAuth client ID"**

3. **Configure:**
   - **Application type:** `Web application`
   - **Name:** `Beto Web Client`

4. **Authorized JavaScript origins:**
   ```
   http://localhost:3000
   https://beto.mtc.center
   ```

5. **Authorized redirect URIs:**
   ```
   http://localhost:3000/auth/google/callback
   https://beto.mtc.center/auth/google/callback
   ```


6. Clique **"Create"**

7. **COPIE E SALVE:**
   - **Client ID:** `XXXXXXXXX.apps.googleusercontent.com`
   - **Client Secret:** `GOCSPX-XXXXXXXX`

---

## PASSO 5: Atualizar config.js no Beto

Abra `js/lib/config.js` e atualize:

```javascript
google: {
  clientId: 'SEU_CLIENT_ID_AQUI.apps.googleusercontent.com',
  clientSecret: 'SEU_CLIENT_SECRET_AQUI',
  redirectUri: 'http://localhost:3000/auth/google/callback',
  scopes: [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/drive.file'
  ]
}
```

---

## PASSO 6: Criar Página de Callback

Crie o arquivo `auth/google/callback/index.html` na raiz do projeto:

```html
<!DOCTYPE html>
<html>
<head>
  <title>Autenticando...</title>
  <style>
    body { 
      font-family: 'Inter', sans-serif; 
      display: flex; 
      align-items: center; 
      justify-content: center; 
      min-height: 100vh; 
      background: #0f172a;
      color: white;
      text-align: center;
    }
    .loader { 
      width: 40px; 
      height: 40px; 
      border: 4px solid rgba(139, 92, 246, 0.2); 
      border-top-color: #8b5cf6; 
      border-radius: 50%; 
      animation: spin 1s linear infinite; 
      margin: 0 auto 20px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div>
    <div class="loader"></div>
    <h2>Conectando com Google...</h2>
    <p id="status">Processando autorização...</p>
  </div>
  
  <script>
    // Pegar o código de autorização da URL
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');
    
    if (error) {
      document.getElementById('status').textContent = 'Erro: ' + error;
      setTimeout(() => window.close(), 3000);
    } else if (code) {
      document.getElementById('status').textContent = 'Autorização recebida! Salvando...';
      
      // Recuperar estado salvo
      const state = JSON.parse(localStorage.getItem('google_oauth_state') || '{}');
      
      // Aqui precisamos enviar o código para um backend trocar por tokens
      // Por enquanto, vamos salvar que a integração foi iniciada
      
      // Simular sucesso (em produção, isso seria feito pelo backend)
      setTimeout(() => {
        document.getElementById('status').textContent = '✅ Conectado com sucesso!';
        localStorage.removeItem('google_oauth_state');
        
        // Fechar popup e recarregar página pai
        if (window.opener) {
          window.opener.location.reload();
          window.close();
        } else {
          window.location.href = '/#/settings';
        }
      }, 1500);
    } else {
      document.getElementById('status').textContent = 'Nenhum código recebido.';
    }
  </script>
</body>
</html>
```

---

## PASSO 7: Testar

1. Reinicie o servidor: `npx serve -l 3000`
2. Acesse: http://localhost:3000/index.html
3. Faça login no Beto
4. Vá em **Configurações** > **Integrações**
5. Clique em **Conectar** no Gmail, Calendar ou Drive
6. Uma janela do Google deve abrir
7. Autorize os acessos
8. Deve redirecionar de volta e mostrar "Conectado"

---

## ⚠️ IMPORTANTE: Backend Necessário

Para a integração funcionar 100%, você precisa de um backend que:

1. Receba o `code` do callback
2. Troque por `access_token` e `refresh_token` usando a API do Google
3. Salve os tokens no Supabase (`company_integrations`)
4. Renove tokens quando expirarem

**Opções de backend:**
- Supabase Edge Functions
- Vercel Serverless Functions
- Node.js/Express

Quer que eu crie uma Edge Function no Supabase para isso?

---

## 📋 Checklist Final

- [ ] Projeto criado no Google Cloud
- [ ] Gmail API habilitada
- [ ] Calendar API habilitada
- [ ] Drive API habilitada
- [ ] Tela de consentimento configurada
- [ ] Escopos adicionados
- [ ] Usuários de teste adicionados
- [ ] Credenciais OAuth criadas
- [ ] Client ID e Secret copiados
- [ ] config.js atualizado
- [ ] Página de callback criada
- [ ] Testado e funcionando

---

*Guia criado para o Beto CRM - Master Technologies*
