import { processCSV } from '../utils/csvProcessor.js';

let selectedFile = null;
let uploadStatus = 'idle'; // idle | processing | success | error

export function renderImport() {
  const container = document.getElementById('page-container');
  
  container.innerHTML = `
    <div class="animate-fade-in">
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-3xl font-bold text-primary">Importação de Leads</h2>
      </div>

      <div class="import-container">
        <div class="import-card">
          <div class="dropzone" id="dropzone">
            <div class="dropzone-icon">
              <i data-lucide="upload"></i>
            </div>
            <div class="dropzone-text">
              <h3>Arraste e solte seu CSV aqui</h3>
              <p>ou clique para selecionar do computador</p>
            </div>
            <input type="file" accept=".csv" class="file-input" id="file-input">
            <label for="file-input" class="select-file-btn">Selecionar Arquivo</label>
          </div>

          <div id="file-preview-container"></div>
          <div id="progress-container"></div>
          <div id="status-container"></div>
        </div>

        <div class="import-rules">
          <h3>Regras de Importação</h3>
          <ul>
            <li>O arquivo deve ser <strong>.csv</strong>.</li>
            <li>Colunas esperadas: <code>title</code>, <code>phone</code>, <code>emails/0</code>, <code>city</code>.</li>
            <li>Duplicatas são ignoradas automaticamente (baseado em Nome + Cidade).</li>
            <li>Novos leads entram como "Entramos em Contato" e "COLD".</li>
          </ul>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons();
  initImportEvents();
}

function initImportEvents() {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');

  // Drag & Drop
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'text/csv') {
      handleFileSelect(file);
    } else {
      alert('Por favor, envie um arquivo CSV.');
    }
  });

  // File Input
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileSelect(file);
    }
  });
}

function handleFileSelect(file) {
  selectedFile = file;
  uploadStatus = 'idle';
  
  const previewContainer = document.getElementById('file-preview-container');
  previewContainer.innerHTML = `
    <div class="file-preview">
      <div class="file-info">
        <i class="file-icon" data-lucide="file-text"></i>
        <div class="file-details">
          <p>${file.name}</p>
          <span>${(file.size / 1024).toFixed(2)} KB</span>
        </div>
      </div>
      <button class="upload-btn" id="upload-btn">Iniciar Importação</button>
    </div>
  `;

  lucide.createIcons();

  document.getElementById('upload-btn').addEventListener('click', startUpload);
}

async function startUpload() {
  if (!selectedFile || uploadStatus === 'processing') return;

  uploadStatus = 'processing';
  
  const progressContainer = document.getElementById('progress-container');
  const statusContainer = document.getElementById('status-container');
  
  progressContainer.innerHTML = `
    <div class="progress-container">
      <div class="progress-header">
        <span>Processando...</span>
        <span id="progress-percent">0%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" id="progress-fill" style="width: 0%"></div>
      </div>
    </div>
  `;

  statusContainer.innerHTML = '';

  try {
    await processCSV(selectedFile, (percent) => {
      document.getElementById('progress-percent').textContent = `${percent}%`;
      document.getElementById('progress-fill').style.width = `${percent}%`;
    });

    uploadStatus = 'success';
    selectedFile = null;

    statusContainer.innerHTML = `
      <div class="status-message success">
        <i data-lucide="check-circle"></i>
        <span>Importação concluída com sucesso!</span>
      </div>
    `;

    lucide.createIcons();

    // Clear file preview
    setTimeout(() => {
      document.getElementById('file-preview-container').innerHTML = '';
      progressContainer.innerHTML = '';
    }, 3000);

  } catch (error) {
    console.error('Upload error:', error);
    uploadStatus = 'error';

    statusContainer.innerHTML = `
      <div class="status-message error">
        <i data-lucide="alert-circle"></i>
        <span>Erro ao processar arquivo. Verifique o formato e tente novamente.</span>
      </div>
    `;

    lucide.createIcons();
  }
}
