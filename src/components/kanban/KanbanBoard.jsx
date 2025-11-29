import React, { useMemo } from 'react';
import { DndContext, DragOverlay, closestCorners, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { SortableContext, arrayMove } from '@dnd-kit/sortable';
import KanbanColumn from './KanbanColumn';
import KanbanCard from './KanbanCard';
import { createPortal } from 'react-dom';

const COLUMNS = [
  { id: 'Entramos em Contato', title: 'Entramos em Contato', color: 'bg-blue-500' },
  { id: 'Qualificação', title: 'Qualificação', color: 'bg-indigo-500' },
  { id: 'Proposta', title: 'Proposta', color: 'bg-purple-500' },
  { id: 'Negociação', title: 'Negociação', color: 'bg-orange-500' },
  { id: 'Fechado', title: 'Fechado', color: 'bg-green-500' },
  { id: 'Perdido', title: 'Perdido', color: 'bg-red-500' },
];

const KanbanBoard = ({ leads, onStatusChange, onCardClick }) => {
  const [activeId, setActiveId] = React.useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const leadsByStatus = useMemo(() => {
    const grouped = {};
    COLUMNS.forEach(col => grouped[col.id] = []);
    leads.forEach(lead => {
      if (grouped[lead.status_venda]) {
        grouped[lead.status_venda].push(lead);
      } else {
        // Fallback for unknown status
        if (!grouped['Entramos em Contato']) grouped['Entramos em Contato'] = [];
        grouped['Entramos em Contato'].push(lead);
      }
    });
    return grouped;
  }, [leads]);

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeLead = leads.find(l => l.id === active.id);
    const overId = over.id;

    // If dropped on a column
    if (COLUMNS.some(col => col.id === overId)) {
      if (activeLead.status_venda !== overId) {
        onStatusChange(activeLead.id, overId);
      }
      return;
    }

    // If dropped on another card
    const overLead = leads.find(l => l.id === overId);
    if (overLead && activeLead.status_venda !== overLead.status_venda) {
      onStatusChange(activeLead.id, overLead.status_venda);
    }
  };

  const activeLead = activeId ? leads.find(l => l.id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full min-w-full pb-4">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            id={col.id}
            title={col.title}
            color={col.color}
            leads={leadsByStatus[col.id] || []}
            onCardClick={onCardClick}
          />
        ))}
      </div>

      {createPortal(
        <DragOverlay>
          {activeLead && (
            <KanbanCard lead={activeLead} isOverlay />
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  );
};

export default KanbanBoard;
