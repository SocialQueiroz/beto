import React, { useState } from 'react';
import { X, Phone, Mail, MapPin } from 'lucide-react';

const LeadModal = ({ lead, onClose }) => {
  const [activeTab, setActiveTab] = useState('details');

  if (!lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[var(--bg-secondary)] w-full max-w-2xl rounded-xl border border-[var(--bg-card)] shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-[var(--bg-card)] flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">{lead.nome_estabelecimento}</h2>
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span className={`px-2 py-0.5 rounded text-xs font-bold bg-[var(--bg-card)] text-white`}>
                {lead.status_venda}
              </span>
              <span>•</span>
              <span>Cadastrado em {new Date(lead.data_cadastro).toLocaleDateString()}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-white p-2 hover:bg-[var(--bg-card)] rounded-lg transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--bg-card)]">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'details' 
                ? 'text-[var(--accent-primary)] border-b-2 border-[var(--accent-primary)] bg-[var(--bg-card)]/50' 
                : 'text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card)]/30'
            }`}
          >
            Detalhes
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'history' 
                ? 'text-[var(--accent-primary)] border-b-2 border-[var(--accent-primary)] bg-[var(--bg-card)]/50' 
                : 'text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card)]/30'
            }`}
          >
            Histórico
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'details' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">Telefone</label>
                  <div className="flex items-center gap-2 text-white p-3 bg-[var(--bg-primary)] rounded-lg border border-[var(--bg-card)]">
                    <Phone size={16} className="text-[var(--accent-primary)]" />
                    {lead.telefone_principal || '-'}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">Email</label>
                  <div className="flex items-center gap-2 text-white p-3 bg-[var(--bg-primary)] rounded-lg border border-[var(--bg-card)]">
                    <Mail size={16} className="text-[var(--accent-primary)]" />
                    {lead.email_principal || '-'}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">Cidade</label>
                  <div className="flex items-center gap-2 text-white p-3 bg-[var(--bg-primary)] rounded-lg border border-[var(--bg-card)]">
                    <MapPin size={16} className="text-[var(--accent-primary)]" />
                    {lead.cidade || '-'}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">Temperatura</label>
                  <div className="flex items-center gap-2 text-white p-3 bg-[var(--bg-primary)] rounded-lg border border-[var(--bg-card)]">
                    <span className={`font-bold ${
                      lead.temperatura_lead === 'HOT' ? 'text-red-400' :
                      lead.temperatura_lead === 'WARM' ? 'text-orange-400' : 'text-blue-400'
                    }`}>
                      {lead.temperatura_lead}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {lead.historico_atividades && lead.historico_atividades.length > 0 ? (
                lead.historico_atividades.map((item, idx) => (
                  <div key={idx} className="flex gap-4 relative pl-4 border-l-2 border-[var(--bg-card)] pb-4 last:pb-0">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-[var(--bg-secondary)] border-2 border-[var(--accent-secondary)]" />
                    <div>
                      <p className="text-sm text-white font-medium">{item.descricao || 'Atividade registrada'}</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {item.data ? new Date(item.data).toLocaleString() : '-'}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center text-[var(--text-secondary)] py-12 bg-[var(--bg-primary)] rounded-lg border border-[var(--bg-card)] border-dashed">
                  Nenhum histórico registrado.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadModal;
