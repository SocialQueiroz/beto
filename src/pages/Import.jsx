import React, { useState } from 'react';
import { Upload, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { processCSV } from '../utils/csvProcessor';

const ImportPage = () => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('idle'); // idle, processing, success, error
  const [errorMsg, setErrorMsg] = useState('');

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'text/csv') {
      setFile(droppedFile);
    } else {
      alert('Por favor, envie um arquivo CSV.');
    }
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setStatus('processing');
    setProgress(0);
    setErrorMsg('');

    try {
      await processCSV(file, (percent) => {
        setProgress(percent);
      });
      setStatus('success');
      setFile(null);
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMsg('Erro ao processar arquivo. Verifique o formato e tente novamente.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-white">Importação de Leads</h2>
      </div>

      <div className="glass rounded-xl p-8 max-w-2xl mx-auto">
        <div 
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 ${
            isDragging 
              ? 'border-[var(--accent-primary)] bg-[var(--bg-card)]' 
              : 'border-[var(--bg-card)] hover:border-[var(--text-secondary)]'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-[var(--bg-primary)] rounded-full">
              <Upload size={32} className="text-[var(--accent-primary)]" />
            </div>
            
            <div>
              <p className="text-lg font-medium text-white mb-1">
                Arraste e solte seu CSV aqui
              </p>
              <p className="text-[var(--text-secondary)] text-sm">
                ou clique para selecionar do computador
              </p>
            </div>

            <input 
              type="file" 
              accept=".csv"
              className="hidden" 
              id="file-upload"
              onChange={handleFileSelect}
            />
            <label 
              htmlFor="file-upload"
              className="px-6 py-2 bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] text-white rounded-lg cursor-pointer transition-colors border border-[var(--glass-border)]"
            >
              Selecionar Arquivo
            </label>
          </div>
        </div>

        {file && (
          <div className="mt-6 p-4 bg-[var(--bg-primary)] rounded-lg flex items-center justify-between border border-[var(--bg-card)]">
            <div className="flex items-center gap-3">
              <FileText className="text-[var(--accent-secondary)]" />
              <div>
                <p className="text-sm font-medium text-white">{file.name}</p>
                <p className="text-xs text-[var(--text-secondary)]">{(file.size / 1024).toFixed(2)} KB</p>
              </div>
            </div>
            {status === 'idle' && (
              <button 
                onClick={handleUpload}
                className="px-4 py-2 bg-[var(--accent-primary)] hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Iniciar Importação
              </button>
            )}
          </div>
        )}

        {status === 'processing' && (
          <div className="mt-6 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Processando...</span>
              <span className="text-white">{progress}%</span>
            </div>
            <div className="h-2 bg-[var(--bg-primary)] rounded-full overflow-hidden">
              <div 
                className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-3 text-green-400">
            <CheckCircle size={20} />
            <span>Importação concluída com sucesso!</span>
          </div>
        )}

        {status === 'error' && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400">
            <AlertCircle size={20} />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      <div className="max-w-2xl mx-auto mt-8">
        <h3 className="text-lg font-semibold text-white mb-4">Regras de Importação</h3>
        <ul className="space-y-2 text-[var(--text-secondary)] text-sm list-disc pl-5">
          <li>O arquivo deve ser <strong>.csv</strong>.</li>
          <li>Colunas esperadas: <code>title</code>, <code>phone</code>, <code>emails/0</code>, <code>city</code>.</li>
          <li>Duplicatas são ignoradas automaticamente (baseado em Nome + Cidade).</li>
          <li>Novos leads entram como "Entramos em Contato" e "COLD".</li>
        </ul>
      </div>
    </div>
  );
};

export default ImportPage;
