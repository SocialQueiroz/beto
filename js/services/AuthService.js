import { supabase } from '../lib/supabase.js';

export const AuthService = {
  // Usuário atual (armazenado no localStorage)
  getCurrentUser() {
    const userStr = localStorage.getItem('beto_user');
    return userStr ? JSON.parse(userStr) : null;
  },

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem('beto_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('beto_user');
    }
  },

  // Login (verificação simples por enquanto)
  async login(email, password) {
    // Buscar usuário
    const { data: users, error } = await supabase
      .from('team_members')
      .select('*')
      .eq('email', email)
      .limit(1);

    if (error) throw new Error('Erro ao buscar usuário');
    if (!users || users.length === 0) throw new Error('Usuário não encontrado');

    const user = users[0];

    // Lógica de Verificação de Senha
    let isValid = false;

    if (user.must_change_password) {
      // Se precisa trocar senha, aceita APENAS a senha padrão
      if (password === '123456789') {
        isValid = true;
      }
    } else {
      // Se já trocou, compara com a senha salva no banco (que estará em texto plano neste MVP)
      // Nota: O hash inicial do banco é bcrypt, mas ao trocar salvamos em texto plano por não ter backend Node.js aqui.
      // Então se a senha for igual ao "hash" (nova senha), está ok.
      if (password === user.password_hash) {
        isValid = true;
      }
    }

    if (!isValid) {
      throw new Error('Senha incorreta');
    }

    // Atualizar status online
    await supabase
      .from('team_members')
      .update({ is_online: true, last_seen: new Date().toISOString() })
      .eq('id', user.id);

    // Salvar usuário no localStorage
    this.setCurrentUser(user);

    return user;
  },

  // Logout
  async logout() {
    const user = this.getCurrentUser();
    if (user) {
      // Atualizar status offline
      await supabase
        .from('team_members')
        .update({ is_online: false, last_seen: new Date().toISOString() })
        .eq('id', user.id);
    }
    this.setCurrentUser(null);
  },

  // Trocar senha
  async changePassword(userId, newPassword) {
    // Salva a nova senha diretamente no campo password_hash
    const { data, error } = await supabase
      .from('team_members')
      .update({ 
        password_hash: newPassword, 
        must_change_password: false
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new Error('Erro ao alterar senha: ' + error.message);
    
    // Atualizar localStorage com os novos dados
    if (data) {
      this.setCurrentUser(data);
    }
    
    return data;
  },

  // Criar novo usuário (apenas email)
  async createUser(email, fullName, role = 'member') {
    const { data, error } = await supabase
      .from('team_members')
      .insert([{
        email,
        full_name: fullName || email.split('@')[0],
        password_hash: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', // 123456789
        role,
        must_change_password: true
      }])
      .select()
      .single();

    if (error) throw new Error('Erro ao criar usuário: ' + error.message);
    return data;
  },

  // Verificar se está autenticado
  isAuthenticated() {
    return this.getCurrentUser() !== null;
  },

  // Verificar se precisa trocar senha
  mustChangePassword() {
    const user = this.getCurrentUser();
    return user && user.must_change_password;
  }
};
