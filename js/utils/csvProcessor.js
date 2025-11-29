import { supabase } from '../lib/supabase.js';

// Simple hash function for mtc_id generation
const generateMtcId = (name, city) => {
  const str = `${name || ''}-${city || ''}`.toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return `mtc-${Math.abs(hash)}`;
};

// Função para extrair múltiplos valores de colunas
const extractArray = (row, prefix) => {
  const arr = [];
  let index = 0;
  while (row[`${prefix}/${index}`]) {
    arr.push(row[`${prefix}/${index}`]);
    index++;
  }
  return arr;
};

export async function processCSV(file, onProgress) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const rows = results.data;
          const total = rows.length;
          
          console.log('CSV parsed successfully. Total rows:', total);
          console.log('First row sample:', rows[0]);
          
          const batchSize = 500;
          let processed = 0;
          let successCount = 0;

          for (let i = 0; i < total; i += batchSize) {
            const batch = rows.slice(i, i + batchSize);
            const mappedBatch = batch.map((row, index) => {
              try {
                // Dados básicos
                const title = row['title'] || row['Title'] || '';
                const city = row['city'] || row['City'] || '';
                
                if (!title) {
                  console.warn(`Row ${i + index} skipped: no title`);
                  return null;
                }

                // Phone cleaning
                let phone = row['phone'] || row['Phone'] || '';
                phone = phone.replace(/[^\d+]/g, '');

                // Arrays de redes sociais e emails
                const instagrams = extractArray(row, 'instagrams');
                const facebooks = extractArray(row, 'facebooks');
                const linkedIns = extractArray(row, 'linkedIns');
                const youtubes = extractArray(row, 'youtubes');
                const tiktoks = extractArray(row, 'tiktoks');
                const twitters = extractArray(row, 'twitters');
                const emails = extractArray(row, 'emails');

                // Google data
                const totalScore = row['totalScore'] ? parseFloat(row['totalScore']) : null;
                const reviewsCount = row['reviewsCount'] ? parseInt(row['reviewsCount']) : null;

                const mtc_id = generateMtcId(title, city);

                return {
                  mtc_id,
                  title,
                  image_url: row['imageUrl'] || null,
                  city,
                  phone,
                  website: row['website'] || null,
                  google_maps_url: row['url'] || null,
                  total_score: totalScore,
                  reviews_count: reviewsCount,
                  instagrams: JSON.stringify(instagrams),
                  facebooks: JSON.stringify(facebooks),
                  linkedins: JSON.stringify(linkedIns),
                  youtubes: JSON.stringify(youtubes),
                  tiktoks: JSON.stringify(tiktoks),
                  twitters: JSON.stringify(twitters),
                  emails: JSON.stringify(emails),
                  status_contato: 'Não Contatado',
                  temperatura_lead: 'COLD',
                  historico_atividades: JSON.stringify([])
                };
              } catch (rowError) {
                console.error(`Error processing row ${i + index}:`, rowError, row);
                return null;
              }
            }).filter(item => item !== null);

            console.log(`Batch ${i / batchSize + 1}: ${mappedBatch.length} items to insert`);

            if (mappedBatch.length > 0) {
              const { data, error } = await supabase
                .from('leads_pipeline')
                .upsert(mappedBatch, { 
                  onConflict: 'mtc_id', 
                  ignoreDuplicates: true 
                });

              if (error) {
                console.error('Supabase error:', error);
                throw new Error(`Database error: ${error.message}`);
              }
              
              successCount += mappedBatch.length;
              console.log(`Successfully inserted batch. Total success: ${successCount}`);
            }

            processed += batch.length;
            if (onProgress) {
              onProgress(Math.min(100, Math.round((processed / total) * 100)));
            }
          }
          
          console.log('Import complete! Total processed:', successCount);
          resolve(successCount);
        } catch (err) {
          console.error('Processing error:', err);
          reject(err);
        }
      },
      error: (err) => {
        console.error('Parse error:', err);
        reject(err);
      }
    });
  });
}
