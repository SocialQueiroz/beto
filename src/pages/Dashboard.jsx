import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import KanbanBoard from '../components/kanban/KanbanBoard';
import LeadModal from '../components/LeadModal';
import { Loader2 } from 'lucide-react';

const Dashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = async () => {
    try {
      const { data, error } = await supabase
        .from('leads_pipeline')
        .select('*')
        .order('data_cadastro', { ascending: false });
      
      if (error) throw error;
      setLeads(data || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const [selectedLead, setSelectedLead] = useState(null);

  const handleDragEnd = async (result) => {
    // ... (existing logic handled by KanbanBoard onStatusChange)
  };

  const updateLeadStatus = async (leadId, newStatus) => {
    // Optimistic update
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status_venda: newStatus } : l));

    try {
      const { error } = await supabase
        .from('leads_pipeline')
        .update({ status_venda: newStatus })
        .eq('id', leadId);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating status:', error);
      fetchLeads(); // Revert on error
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="animate-spin text-[var(--accent-primary)]" size={48} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-white">Pipeline de Vendas</h2>
        <div className="flex gap-2">
          {/* Filters could go here */}
        </div>
      </div>
      
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <KanbanBoard 
          leads={leads} 
          onStatusChange={updateLeadStatus} 
          onCardClick={setSelectedLead}
        />
      </div>

      {selectedLead && (
        <LeadModal 
          lead={selectedLead} 
          onClose={() => setSelectedLead(null)} 
        />
      )}
    </div>
  );
};

export default Dashboard;
