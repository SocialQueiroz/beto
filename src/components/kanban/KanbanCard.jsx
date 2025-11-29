import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Phone, MapPin } from 'lucide-react';

const KanbanCard = ({ lead, isOverlay, onClick }) => {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: lead.id,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  const tempColor = {
    'HOT': 'text-red-400 bg-red-400/10 border-red-400/20',
    'WARM': 'text-orange-400 bg-orange-400/10 border-orange-400/20',
    'COLD': 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  }[lead.temperatura_lead] || 'text-gray-400 bg-gray-400/10 border-gray-400/20';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={`bg-[var(--bg-primary)] p-4 rounded-lg border border-[var(--bg-card)] shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing group relative overflow-hidden ${isOverlay ? 'shadow-2xl rotate-2 scale-105 z-50 ring-2 ring-[var(--accent-primary)]' : ''}`}
    >
      {/* Status Stripe */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${tempColor.split(' ')[1]}`} />

      <div className="flex justify-between items-start mb-2 pl-2">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${tempColor}`}>
          {lead.temperatura_lead}
        </span>
        {lead.score_fechamento > 0 && (
          <span className="text-[10px] font-bold text-green-400 bg-green-400/10 px-1.5 py-0.5 rounded">
            {lead.score_fechamento}/10
          </span>
        )}
      </div>
      
      <h4 className="font-bold text-white mb-1 truncate pl-2" title={lead.nome_estabelecimento}>
        {lead.nome_estabelecimento}
      </h4>
      
      <div className="space-y-1 text-xs text-[var(--text-secondary)] pl-2">
        {lead.cidade && (
          <div className="flex items-center gap-1">
            <MapPin size={12} />
            <span className="truncate">{lead.cidade}</span>
          </div>
        )}
        {lead.telefone_principal && (
          <div className="flex items-center gap-1">
            <Phone size={12} />
            <span className="truncate">{lead.telefone_principal}</span>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-[var(--bg-card)] flex justify-between items-center text-xs text-[var(--text-secondary)] pl-2">
        <span>{new Date(lead.data_cadastro).toLocaleDateString()}</span>
      </div>
    </div>
  );
};

export default KanbanCard;
