import Papa from 'papaparse';
import { supabase } from '../lib/supabaseClient';

// Simple hash function for mtc_id generation
const generateMtcId = (name, city) => {
  const str = `${name || ''}-${city || ''}`.toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `mtc-${Math.abs(hash)}`;
};

export const processCSV = (file, onProgress) => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const rows = results.data;
          const total = rows.length;
          const batchSize = 500;
          let processed = 0;

          for (let i = 0; i < total; i += batchSize) {
            const batch = rows.slice(i, i + batchSize);
            const mappedBatch = batch.map(row => {
              // Mapping Logic
              const name = row['title'] || row['Title'] || row['nome'] || '';
              // Try to find city in various common columns
              const city = row['city'] || row['City'] || row['address'] || row['cidade'] || '';
              
              // Phone cleaning: remove non-digits (keep +)
              let phone = row['phone'] || row['Phone'] || row['telefone'] || '';
              phone = phone.replace(/[^\d+]/g, '');

              // Email extraction
              // User specified 'emails/0', but we check others too
              let email = row['emails/0'] || row['email'] || row['Email'] || '';

              // Generate deduplication key
              const mtc_id = generateMtcId(name, city);

              if (!name) return null; // Skip if no name

              return {
                mtc_id,
                nome_estabelecimento: name,
                telefone_principal: phone,
                email_principal: email,
                cidade: city,
                status_venda: 'Entramos em Contato',
                temperatura_lead: 'COLD',
                data_cadastro: new Date().toISOString().split('T')[0],
                historico_atividades: [] // Initialize empty history
              };
            }).filter(item => item !== null);

            if (mappedBatch.length > 0) {
              // Batch Insert with Deduplication (Ignore if exists)
              const { error } = await supabase
                .from('leads_pipeline')
                .upsert(mappedBatch, { 
                  onConflict: 'mtc_id', 
                  ignoreDuplicates: true 
                });

              if (error) {
                console.error('Error inserting batch:', error);
                throw error;
              }
            }

            processed += batch.length;
            if (onProgress) onProgress(Math.min(100, Math.round((processed / total) * 100)));
          }
          resolve(processed);
        } catch (err) {
          reject(err);
        }
      },
      error: (err) => reject(err)
    });
  });
};
