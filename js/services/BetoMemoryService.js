// =====================================================
// BETO MEMORY SERVICE - Memória Persistente do Beto
// Salva notas, preferências e contextos no banco
// =====================================================

import { supabase } from '../lib/supabase.js';
import { AuthService } from './AuthService.js';

export class BetoMemoryService {
  
  /**
   * Salva uma nota do Beto no banco
   */
  static async saveNote(noteData) {
    const user = AuthService.getCurrentUser();
    if (!user?.company?.id) return null;
    
    const note = {
      company_id: user.company.id,
      user_id: user.id,
      note_type: noteData.type || 'general',
      title: noteData.title || null,
      content: noteData.content,
      lead_id: noteData.leadId || null,
      context: noteData.context || {},
      expires_at: noteData.expiresAt || null
    };
    
    try {
      const { data, error } = await supabase
        .from('beto_notes')
        .insert([note])
        .select()
        .single();
      
      if (error) throw error;
      console.log('🧠 Beto memória salva:', data.id);
      return data;
    } catch (error) {
      console.error('Erro ao salvar nota:', error);
      return null;
    }
  }
  
  /**
   * Busca notas por tipo
   */
  static async getNotesByType(noteType) {
    const user = AuthService.getCurrentUser();
    if (!user?.company?.id) return [];
    
    try {
      const { data, error } = await supabase
        .from('beto_notes')
        .select('*')
        .eq('company_id', user.company.id)
        .eq('note_type', noteType)
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erro ao buscar notas:', error);
      return [];
    }
  }
  
  /**
   * Busca todas as notas ativas
   */
  static async getAllNotes() {
    const user = AuthService.getCurrentUser();
    if (!user?.company?.id) return [];
    
    try {
      const { data, error } = await supabase
        .from('beto_notes')
        .select('*')
        .eq('company_id', user.company.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erro ao buscar notas:', error);
      return [];
    }
  }
  
  /**
   * Busca preferências do usuário
   */
  static async getUserPreferences() {
    return this.getNotesByType('user_preference');
  }
  
  /**
   * Salva preferência do usuário
   */
  static async saveUserPreference(title, content) {
    return this.saveNote({
      type: 'user_preference',
      title,
      content
    });
  }
  
  /**
   * Salva memória de tarefa (ex: "sempre que receber email com anexo, contabilizar")
   */
  static async saveTaskMemory(title, content, context = {}) {
    return this.saveNote({
      type: 'task_memory',
      title,
      content,
      context
    });
  }
  
  /**
   * Busca memórias de tarefas ativas
   */
  static async getTaskMemories() {
    return this.getNotesByType('task_memory');
  }
  
  /**
   * Descativa uma nota
   */
  static async deactivateNote(noteId) {
    try {
      const { error } = await supabase
        .from('beto_notes')
        .update({ is_active: false })
        .eq('id', noteId);
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Erro ao desativar nota:', error);
      return false;
    }
  }
  
  /**
   * Retorna resumo das memórias para o system prompt
   */
  static async getMemorySummary() {
    const notes = await this.getAllNotes();
    
    if (notes.length === 0) return '';
    
    let summary = '\n\n📝 MEMÓRIAS SALVAS:\n';
    
    const preferences = notes.filter(n => n.note_type === 'user_preference');
    const tasks = notes.filter(n => n.note_type === 'task_memory');
    
    if (preferences.length > 0) {
      summary += '\nPreferências do usuário:\n';
      preferences.forEach(p => {
        summary += `- ${p.title || p.content}\n`;
      });
    }
    
    if (tasks.length > 0) {
      summary += '\nTarefas automáticas:\n';
      tasks.forEach(t => {
        summary += `- ${t.title}: ${t.content}\n`;
      });
    }
    
    return summary;
  }
}
