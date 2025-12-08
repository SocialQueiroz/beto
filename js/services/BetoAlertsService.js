// =====================================================
// BETO ALERTS SERVICE
// Sistema de alertas automáticos e inteligentes
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from './AuthService.js';
import { CONFIG } from '../lib/config.js';

export class BetoAlertsService {
  static alerts = [];
  
  // Analisa a situação atual e gera alertas
  static async generateAlerts() {
    const user = AuthService.getCurrentUser();
    if (!user?.company?.id) return [];
    
    const alerts = [];
    const { data: leads } = await supabase
      .from('leads_pipeline')
      .select('*');
    
    if (!leads || leads.length === 0) return [];
    
    const today = new Date();
    
    // 1. Leads esfriando (sem contato há 7+ dias)
    const coldLeads = leads.filter(lead => {
      if (!lead.data_ultimo_contato && lead.status_contato !== 'Fechado') {
        const cadastro = new Date(lead.data_cadastro);
        const daysSince = (today - cadastro) / (1000 * 60 * 60 * 24);
        return daysSince >= 7;
      }
      if (lead.data_ultimo_contato) {
        const lastContact = new Date(lead.data_ultimo_contato);
        const daysSince = (today - lastContact) / (1000 * 60 * 60 * 24);
        return daysSince >= 7 && lead.status_contato !== 'Fechado';
      }
      return false;
    });
    
    if (coldLeads.length > 0) {
      alerts.push({
        type: 'cold_leads',
        priority: 'medium',
        icon: '❄️',
        title: `${coldLeads.length} leads esfriando`,
        message: `Você tem ${coldLeads.length} lead(s) sem contato há mais de 7 dias. Considere fazer um follow-up!`,
        action: 'Ver leads',
        leads: coldLeads.slice(0, 5)
      });
    }
    
    // 2. Oportunidades quentes (HOT com score alto)
    const hotOpportunities = leads.filter(lead => 
      lead.temperatura_lead === 'HOT' && 
      (lead.beto_score >= 7 || lead.score_fechamento >= 70) &&
      lead.status_contato !== 'Fechado'
    );
    
    if (hotOpportunities.length > 0) {
      alerts.push({
        type: 'hot_opportunity',
        priority: 'high',
        icon: '🔥',
        title: `${hotOpportunities.length} oportunidades quentes!`,
        message: `Leads com alta probabilidade de conversão precisam de atenção imediata.`,
        action: 'Priorizar agora',
        leads: hotOpportunities.slice(0, 5)
      });
    }
    
    // 3. Follow-ups pendentes hoje
    const followUpsToday = leads.filter(lead => {
      if (!lead.data_proximo_contato) return false;
      const followUp = new Date(lead.data_proximo_contato);
      return followUp.toDateString() === today.toDateString();
    });
    
    if (followUpsToday.length > 0) {
      alerts.push({
        type: 'follow_up_today',
        priority: 'high',
        icon: '📅',
        title: `${followUpsToday.length} follow-up(s) para hoje`,
        message: `Você tem ${followUpsToday.length} contato(s) agendado(s) para hoje.`,
        action: 'Ver agenda',
        leads: followUpsToday
      });
    }
    
    // 4. Leads não contatados com alto score
    const uncontactedHighScore = leads.filter(lead => 
      (lead.status_contato === 'NÃO CONTATADO' || lead.status_contato === 'Lead') &&
      (lead.beto_score >= 7 || lead.score_fechamento >= 70)
    );
    
    if (uncontactedHighScore.length > 0) {
      alerts.push({
        type: 'high_score_uncontacted',
        priority: 'high',
        icon: '🎯',
        title: `${uncontactedHighScore.length} leads de alta qualidade aguardando`,
        message: `Leads com excelente potencial que ainda não foram contatados!`,
        action: 'Contatar agora',
        leads: uncontactedHighScore.slice(0, 5)
      });
    }
    
    // 5. Métricas de conversão
    const totalLeads = leads.length;
    const closedLeads = leads.filter(l => l.status_contato === 'Fechado').length;
    const conversionRate = totalLeads > 0 ? (closedLeads / totalLeads * 100).toFixed(1) : 0;
    
    if (conversionRate < 10 && totalLeads >= 20) {
      alerts.push({
        type: 'low_conversion',
        priority: 'low',
        icon: '📊',
        title: 'Taxa de conversão baixa',
        message: `Sua taxa de conversão está em ${conversionRate}%. Considere revisar sua abordagem ou calibrar o BETO Score.`,
        action: 'Ver analytics'
      });
    }
    
    this.alerts = alerts;
    return alerts;
  }
  
  // Retorna alertas armazenados
  static getAlerts() {
    return this.alerts;
  }
  
  // Busca os Top 15 leads para disparo
  static async getTop15ForDispatch() {
    const user = AuthService.getCurrentUser();
    
    const { data: leads } = await supabase
      .from('leads_pipeline')
      .select('*')
      .in('status_contato', ['NÃO CONTATADO', 'Lead'])
      .order('beto_score', { ascending: false });
    
    if (!leads) return [];
    
    // Ordenar por score (BETO Score ou score_fechamento)
    const sorted = leads.sort((a, b) => {
      const scoreA = a.beto_score || (a.score_fechamento / 10) || 0;
      const scoreB = b.beto_score || (b.score_fechamento / 10) || 0;
      return scoreB - scoreA;
    });
    
    // Retornar apenas os que têm telefone
    return sorted.filter(l => l.phone).slice(0, 15);
  }
  
  // Gera mensagem personalizada para um lead
  static async generatePersonalizedMessage(lead, companyDNA) {
    const greeting = this.getBestGreeting();
    const firstName = lead.title.split(' ')[0];
    
    // Usar template se configurado
    const { data: company } = await supabase
      .from('companies')
      .select('settings')
      .eq('id', AuthService.getCurrentUser()?.company?.id)
      .single();
    
    const template = company?.settings?.template_first_contact;
    
    if (template) {
      return template
        .replace(/{{nome}}/gi, firstName)
        .replace(/{{cidade}}/gi, lead.city || '')
        .replace(/{{empresa}}/gi, lead.company || '');
    }
    
    // Mensagem padrão personalizada
    let message = `${greeting} ${firstName}! `;
    
    if (lead.city) {
      message += `Vi que você é de ${lead.city}. `;
    }
    
    if (companyDNA?.product_service) {
      message += `Trabalho com ${companyDNA.product_service} e acredito que posso te ajudar. `;
    }
    
    message += `Posso te explicar rapidinho como funciona?`;
    
    return message;
  }
  
  // Determina melhor horário para contato
  static getBestTimeForContact(lead) {
    // Lógica baseada em dados do lead
    const hour = new Date().getHours();
    
    // Horários comerciais padrão
    const businessHours = [
      { start: 9, end: 11, label: 'Manhã' },
      { start: 14, end: 17, label: 'Tarde' }
    ];
    
    // Se o lead é de outro fuso (baseado na cidade), ajustar
    // Por ora, retorna horário comercial padrão
    if (hour >= 9 && hour < 12) return '10:00';
    if (hour >= 14 && hour < 18) return '15:00';
    return '10:00';
  }
  
  // Saudação baseada no horário
  static getBestGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }
  
  // Executa o disparo do Top 15
  static async executeTop15Dispatch() {
    const user = AuthService.getCurrentUser();
    const leads = await this.getTop15ForDispatch();
    
    if (leads.length === 0) {
      return { success: false, message: 'Nenhum lead disponível para disparo' };
    }
    
    // Buscar DNA da empresa
    const { data: company } = await supabase
      .from('companies')
      .select('dna')
      .eq('id', user?.company?.id)
      .single();
    
    // Buscar instância WhatsApp
    const { data: integration } = await supabase
      .from('company_integrations')
      .select('settings')
      .eq('company_id', user?.company?.id)
      .eq('integration_type', 'whatsapp')
      .eq('is_active', true)
      .single();
    
    if (!integration?.settings?.instance_name) {
      return { success: false, message: 'WhatsApp não conectado' };
    }
    
    const results = [];
    
    for (const lead of leads) {
      try {
        const message = await this.generatePersonalizedMessage(lead, company?.dna);
        
        // Formatar número
        let phone = lead.phone.replace(/\D/g, '');
        if (phone.length === 11) phone = '55' + phone;
        if (phone.length === 10) phone = '55' + phone;
        
        // Enviar via Evolution API
        const response = await fetch(
          `${CONFIG.evolution.baseUrl}/message/sendText/${integration.settings.instance_name}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': CONFIG.evolution.apiKey
            },
            body: JSON.stringify({
              number: phone,
              text: message
            })
          }
        );
        
        if (response.ok) {
          // Atualizar status do lead
          await supabase.from('leads_pipeline').update({
            status_contato: 'Mensagem Enviada',
            data_ultimo_contato: new Date().toISOString()
          }).eq('id', lead.id);
          
          results.push({ lead: lead.title, success: true });
        } else {
          results.push({ lead: lead.title, success: false, error: 'Falha no envio' });
        }
        
        // Intervalo entre mensagens (30 segundos)
        await new Promise(r => setTimeout(r, 30000));
        
      } catch (error) {
        results.push({ lead: lead.title, success: false, error: error.message });
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    
    return {
      success: true,
      message: `Disparo concluído: ${successCount}/${leads.length} mensagens enviadas`,
      results
    };
  }
}
