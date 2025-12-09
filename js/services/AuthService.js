import { supabase } from '../lib/supabase.js';

export const AuthService = {
  // =====================================================
  // GETTERS E SETTERS
  // =====================================================
  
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
  
  // Super Admin atual
  getCurrentSuperAdmin() {
    const adminStr = sessionStorage.getItem('beto_super_admin');
    return adminStr ? JSON.parse(adminStr) : null;
  },
  
  setCurrentSuperAdmin(admin) {
    if (admin) {
      sessionStorage.setItem('beto_super_admin', JSON.stringify(admin));
    } else {
      sessionStorage.removeItem('beto_super_admin');
    }
  },

  // =====================================================
  // LOGIN NORMAL (USUÁRIO DE EMPRESA)
  // =====================================================
  
  async login(email, password) {
    // Buscar usuário com dados da empresa
    const { data: users, error } = await supabase
      .from('team_members')
      .select(`
        *,
        company:companies(id, name, slug, plan, is_active, settings, onboarding_completed)
      `)
      .eq('email', email)
      .limit(1);

    if (error) throw new Error('Erro ao buscar usuário');
    if (!users || users.length === 0) throw new Error('Usuário não encontrado');

    const user = users[0];
    
    // Verificar se a empresa está ativa
    if (user.company && !user.company.is_active) {
      throw new Error('Empresa suspensa. Entre em contato com o suporte.');
    }

    // Lógica de Verificação de Senha
    let isValid = false;

    if (user.must_change_password) {
      if (password === '123456789') {
        isValid = true;
      }
    } else {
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
  
  // =====================================================
  // REGISTRO (CRIAR NOVA CONTA)
  // =====================================================
  
  async register(companyName, fullName, email, password) {
    // 1. Criar a empresa
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .insert({
        name: companyName,
        plan: 'basic',
        setup_completed: false
      })
      .select()
      .single();
    
    if (companyError) {
      throw new Error('Erro ao criar empresa: ' + companyError.message);
    }
    
    // 2. Criar o usuário (owner da empresa)
    const { data: user, error: userError } = await supabase
      .from('team_members')
      .insert({
        company_id: company.id,
        full_name: fullName,
        email: email,
        password: password, // Em produção, fazer hash!
        role: 'admin',
        is_owner: true,
        is_company_admin: true,
        first_login: false,
        password_changed: true
      })
      .select()
      .single();
    
    if (userError) {
      // Deletar a empresa criada se falhar ao criar usuário
      await supabase.from('companies').delete().eq('id', company.id);
      throw new Error('Erro ao criar usuário: ' + userError.message);
    }
    
    // 3. Criar pipeline padrão
    await supabase.from('pipelines').insert({
      company_id: company.id,
      nome: 'Pipeline Principal',
      etapas: JSON.stringify(['Lead', 'Contato Inicial', 'Qualificado', 'Proposta', 'Negociação', 'Fechado']),
      color: '#8b5cf6',
      created_by: user.id
    });
    
    // 4. Criar integrações padrão
    await supabase.from('company_integrations').insert([
      { company_id: company.id, integration_type: 'whatsapp', is_active: false },
      { company_id: company.id, integration_type: 'email', is_active: false },
      { company_id: company.id, integration_type: 'calendar', is_active: false }
    ]);
    
    // 5. Montar objeto do usuário com empresa
    const fullUser = {
      ...user,
      company: company,
      must_change_password: false
    };
    
    this.setCurrentUser(fullUser);
    
    return fullUser;
  },
  
  // =====================================================
  // LOGIN SUPER ADMIN (GOD MODE)
  // =====================================================
  
  async loginSuperAdmin(email, password) {
    const { data: admins, error } = await supabase
      .from('super_admins')
      .select('*')
      .eq('email', email)
      .eq('is_active', true)
      .limit(1);
    
    if (error) throw new Error('Erro ao buscar admin');
    if (!admins || admins.length === 0) throw new Error('Admin não encontrado');
    
    const admin = admins[0];
    
    // Verificar senha
    if (password !== admin.password_hash) {
      throw new Error('Senha incorreta');
    }
    
    // Atualizar last_login
    await supabase
      .from('super_admins')
      .update({ last_login: new Date().toISOString() })
      .eq('id', admin.id);
    
    // Salvar sessão
    this.setCurrentSuperAdmin(admin);
    
    return admin;
  },

  // =====================================================
  // LOGOUT
  // =====================================================
  
  async logout() {
    const user = this.getCurrentUser();
    if (user) {
      try {
        await supabase
          .from('team_members')
          .update({ is_online: false, last_seen: new Date().toISOString() })
          .eq('id', user.id);
      } catch (e) {
        console.error('Error updating logout status:', e);
      }
    }
    
    this.setCurrentUser(null);
    this.setCurrentSuperAdmin(null);
    
    // Limpar caches
    if (window.CompanyService) {
      window.CompanyService.clearCache();
    }
    if (window.PlanService) {
      window.PlanService.clearCache();
    }
  },
  
  // =====================================================
  // IMPERSONAR EMPRESA (SUPER ADMIN)
  // =====================================================
  
  async impersonateCompany(companyId) {
    const superAdmin = this.getCurrentSuperAdmin();
    if (!superAdmin) throw new Error('Apenas super admins podem impersonar');
    
    // Buscar owner da empresa
    const { data: owner, error } = await supabase
      .from('team_members')
      .select(`
        *,
        company:companies(id, name, slug, plan, is_active, settings)
      `)
      .eq('company_id', companyId)
      .eq('is_owner', true)
      .single();
    
    if (error) throw new Error('Erro ao buscar owner');
    
    // Salvar sessão de super admin (para poder voltar)
    sessionStorage.setItem('beto_impersonating', JSON.stringify({
      superAdmin: superAdmin,
      startedAt: new Date().toISOString()
    }));
    
    // Logar como owner
    this.setCurrentUser({
      ...owner,
      _impersonated_by: superAdmin.id,
      _impersonated_at: new Date().toISOString()
    });
    
    return owner;
  },
  
  // Verificar se está impersonando
  isImpersonating() {
    const user = this.getCurrentUser();
    return user && user._impersonated_by;
  },
  
  // Sair da impersonação
  async exitImpersonation() {
    const impersonateData = sessionStorage.getItem('beto_impersonating');
    
    if (impersonateData) {
      const { superAdmin } = JSON.parse(impersonateData);
      sessionStorage.removeItem('beto_impersonating');
      
      // Restaurar super admin
      this.setCurrentSuperAdmin(superAdmin);
      this.setCurrentUser(null);
      
      return true;
    }
    
    return false;
  },

  // =====================================================
  // GERENCIAMENTO DE SENHA
  // =====================================================
  
  async changePassword(userId, newPassword) {
    const { data, error } = await supabase
      .from('team_members')
      .update({ 
        password_hash: newPassword, 
        must_change_password: false
      })
      .eq('id', userId)
      .select(`
        *,
        company:companies(id, name, slug, plan, is_active, settings)
      `)
      .single();

    if (error) throw new Error('Erro ao alterar senha: ' + error.message);
    
    if (data) {
      this.setCurrentUser(data);
    }
    
    return data;
  },

  // =====================================================
  // CRIAR USUÁRIO (COM COMPANY_ID)
  // =====================================================
  
  async createUser(email, fullName, role = 'member', companyId = null) {
    // Se não passou companyId, pegar do usuário atual
    if (!companyId) {
      const currentUser = this.getCurrentUser();
      companyId = currentUser?.company_id;
    }
    
    if (!companyId) {
      throw new Error('Company ID é obrigatório');
    }
    
    const { data, error } = await supabase
      .from('team_members')
      .insert([{
        email,
        full_name: fullName || email.split('@')[0],
        password_hash: '123456789', // Senha padrão
        role,
        company_id: companyId,
        must_change_password: true,
        is_owner: false
      }])
      .select()
      .single();

    if (error) throw new Error('Erro ao criar usuário: ' + error.message);
    return data;
  },

  // =====================================================
  // VERIFICAÇÕES
  // =====================================================
  
  isAuthenticated() {
    return this.getCurrentUser() !== null;
  },
  
  isSuperAdmin() {
    return this.getCurrentSuperAdmin() !== null;
  },

  mustChangePassword() {
    const user = this.getCurrentUser();
    return user && user.must_change_password;
  },
  
  isOwner() {
    const user = this.getCurrentUser();
    return user && user.is_owner;
  },
  
  getRole() {
    const user = this.getCurrentUser();
    return user?.role || 'member';
  },
  
  getCompanyId() {
    const user = this.getCurrentUser();
    return user?.company_id || null;
  },
  
  // Verificar permissão específica
  hasPermission(permission) {
    const user = this.getCurrentUser();
    if (!user) return false;
    
    // Owner tem todas as permissões
    if (user.is_owner) return true;
    
    // Admin tem quase todas
    if (user.role === 'admin') return true;
    
    // Verificar permissões customizadas
    if (user.permissions && user.permissions[permission]) {
      return true;
    }
    
    return false;
  }
};

// Expor globalmente
window.AuthService = AuthService;
