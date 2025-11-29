import { CONFIG } from '../lib/config.js';

export const WhatsAppService = {
  // Headers padrão para requisições
  getHeaders() {
    return {
      'Content-Type': 'application/json',
      'apikey': CONFIG.evolution.apiKey
    };
  },

  // Formatar número para o padrão internacional (55...)
  formatPhone(phone) {
    if (!phone) return null;
    let clean = phone.replace(/\D/g, '');
    if (clean.length < 10) return null;
    if (clean.length === 10 || clean.length === 11) {
      clean = '55' + clean; // Assume Brasil se não tiver DDI
    }
    return clean;
  },

  // Verificar conexão da instância
  async checkConnection() {
    const instance = encodeURIComponent(CONFIG.evolution.instanceName);
    try {
      const response = await fetch(`${CONFIG.evolution.baseUrl}/instance/connectionState/${instance}`, {
        method: 'GET',
        headers: this.getHeaders()
      });
      
      if (response.status === 404) {
        return { status: 'ERROR', message: 'Instância não encontrada. Verifique o nome no config.js' };
      }
      
      const data = await response.json();
      return data.instance || data;
    } catch (error) {
      return { status: 'ERROR', message: error.message };
    }
  },

  // Enviar mensagem de texto
  async sendText(phone, message) {
    const formatted = this.formatPhone(phone);
    if (!formatted) throw new Error('Número inválido');

    const instance = encodeURIComponent(CONFIG.evolution.instanceName);

    const response = await fetch(`${CONFIG.evolution.baseUrl}/message/sendText/${instance}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        number: formatted,
        text: message,
        delay: 1200
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Falha ao enviar mensagem');
    }
    return await response.json();
  },

  // Enviar cartão de contato (VCard) via mensagem do WhatsApp
  async sendContactCard(phone, contactName, contactPhone, mtcId) {
    const formatted = this.formatPhone(phone);
    const formattedContactPhone = this.formatPhone(contactPhone);
    
    if (!formatted) throw new Error('Número do destinatário inválido');
    if (!formattedContactPhone) throw new Error('Número do contato inválido');

    const instance = encodeURIComponent(CONFIG.evolution.instanceName);
    const cleanId = mtcId.replace(/^(mtc|MTC)-?/i, '');

    const response = await fetch(`${CONFIG.evolution.baseUrl}/message/sendContact/${instance}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        number: formatted,
        contact: [{
          fullName: `${contactName} | MTC | #${cleanId}`,
          wuid: formattedContactPhone,
          phoneNumber: formattedContactPhone,
          organization: "MTC - Master Technologies Companies"
        }]
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Falha ao enviar cartão de contato');
    }
    return await response.json();
  },

  // Gerar e baixar vCard (Fallback quando não tem WhatsApp ou falha API)
  downloadVCard(phone, name, mtcId) {
    const formatted = this.formatPhone(phone);
    if (!formatted) throw new Error('Número inválido');

    const cleanId = mtcId.replace(/^(mtc|MTC)-?/i, '');
    const fullName = `${name} | MTC | #${cleanId}`;

    // Criar conteúdo do vCard
    const vCardData = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${fullName}`,
      `N:;${fullName};;;`,
      `ORG:MTC - Master Technologies Companies`,
      `TEL;TYPE=CELL:+${formatted}`,
      'END:VCARD'
    ].join('\n');

    // Criar Blob e Link para download
    const blob = new Blob([vCardData], { type: 'text/vcard;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${fullName}.vcf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Abrir conversa (WhatsApp Web)
  openChat(phone, text = '') {
    const formatted = this.formatPhone(phone);
    if (!formatted) return;
    const url = `https://web.whatsapp.com/send?phone=${formatted}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }
};
