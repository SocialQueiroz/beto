import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import KanbanCard from './KanbanCard';

const KanbanColumn = ({ id, title, color, leads, onCardClick }) => {
  const { setNodeRef } = useDroppable({
    id: id,
  });

  return (
    <div 
      ref={setNodeRef}
      className="flex-shrink-0 w-80 bg-[var(--bg-secondary)] rounded-xl flex flex-col border border-[var(--bg-card)] h-full max-h-full shadow-lg"
    >
      <div className={`p-4 border-b border-[var(--bg-card)] flex justify-between items-center bg-opacity-50 ${color.replace('bg-', 'bg-opacity-10 ')}`}>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${color}`} />
          <h3 className="font-semibold text-white">{title}</h3>
        </div>
        <span className="text-xs font-medium px-2 py-1 bg-[var(--bg-card)] rounded-full text-[var(--text-secondary)]">
          {leads.length}
        </span>
      </div>
      
      <div className="p-3 flex-1 overflow-y-auto space-y-3 min-h-[100px] scrollbar-thin">
        {leads.map((lead) => (
          <KanbanCard 
            key={lead.id} 
            lead={lead} 
            onClick={() => onCardClick && onCardClick(lead)}
          />
        ))}
        {leads.length === 0 && (
          <div className="h-24 border-2 border-dashed border-[var(--bg-card)] rounded-lg flex items-center justify-center text-[var(--text-secondary)] text-sm opacity-50">
            Arraste aqui
          </div>
        )}
      </div>
    </div>
  );
};

export default KanbanColumn;
