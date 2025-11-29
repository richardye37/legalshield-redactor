import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Download, Shield, Loader2, RefreshCw, Server, Cloud, FileType } from 'lucide-react';
import { RedactionConfig, FileStatus, ProcessedFile, AIConfig } from './types';
import { AiService } from './services/geminiService';
import { fileToBase64, downloadAsDocx, downloadAsText, downloadAsPdf } from './services/fileService';
import { ApiKeyModal } from './components/ApiKeyModal';
import { RedactionConfigPanel } from './components/RedactionConfigPanel';

const CONFIG_STORAGE_KEY = 'legalshield_ai_config';

function App() {
  // Initialize config from localStorage
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Error loading config from storage:', error);
      return null;
    }
  });

  const [config, setConfig] = useState<RedactionConfig>({
    names: true,
    dates: false,
    addresses: true,
    idNumbers: true,
    financials: true,
    organizations: false,
    courtNames: true,
    caseNumbers: true,
    customInstructions: ''
  });
  
  const [currentFile, setCurrentFile] = useState<ProcessedFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleConfigSave = (newConfig: AIConfig) => {
    setAiConfig(newConfig);
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
  };

  const handleResetConfig = () => {
    setAiConfig(null);
    localStorage.removeItem(CONFIG_STORAGE_KEY);
  };

  const updateConfig = (key: keyof RedactionConfig, value?: any) => {
    if (key === 'customInstructions') {
      setConfig(prev => ({ ...prev, customInstructions: value }));
    } else {
      setConfig(prev => ({ ...prev, [key]: !prev[key] }));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset current file state
    const newFile: ProcessedFile = {
      id: Date.now().toString(),
      name: file.name,
      originalSize: file.size,
      status: FileStatus.IDLE,
      fileType: file.type.includes('pdf') ? 'pdf' : file.type.includes('word') ? 'docx' : 'image',
    };

    setCurrentFile(newFile);

    // Prepare Base64
    try {
      const base64 = await fileToBase64(file);
      setCurrentFile(prev => prev ? { ...prev, base64Data: base64, mimeType: file.type } : null);
    } catch (err) {
      setCurrentFile(prev => prev ? { ...prev, status: FileStatus.ERROR, error: 'Failed to read file' } : null);
    }
  };

  const processDocument = async () => {
    if (!currentFile || !currentFile.base64Data || !aiConfig) return;

    setCurrentFile(prev => prev ? { ...prev, status: FileStatus.PROCESSING, error: undefined } : null);

    try {
      const service = new AiService(aiConfig);
      const resultText = await service.desensitizeDocument(
        currentFile.base64Data,
        currentFile.mimeType || 'application/pdf',
        config
      );

      setCurrentFile(prev => prev ? {
        ...prev,
        status: FileStatus.COMPLETED,
        desensitizedText: resultText
      } : null);

    } catch (error: any) {
       setCurrentFile(prev => prev ? {
        ...prev,
        status: FileStatus.ERROR,
        error: error.message
      } : null);
    }
  };

  const handleDownload = (format: 'docx' | 'txt' | 'pdf') => {
    if (!currentFile || !currentFile.desensitizedText) return;
    
    if (format === 'docx') {
      downloadAsDocx(currentFile.desensitizedText, currentFile.name);
    } else if (format === 'pdf') {
      downloadAsPdf(currentFile.desensitizedText, currentFile.name);
    } else {
      downloadAsText(currentFile.desensitizedText, currentFile.name);
    }
  };

  const reset = () => {
    setCurrentFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (!aiConfig) {
    return <ApiKeyModal onSave={handleConfigSave} />;
  }

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Shield className="h-8 w-8 text-blue-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">LegalShield AI Redactor</span>
            </div>
            <div className="flex items-center space-x-4">
               {aiConfig.provider === 'gemini' ? (
                 <span className="flex items-center text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                   <Cloud className="w-3 h-3 mr-2 text-blue-500" /> Gemini 2.5 Flash
                 </span>
               ) : (
                 <span className="flex items-center text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                   <Server className="w-3 h-3 mr-2 text-green-500" /> Local: {aiConfig.localConfig?.modelName}
                 </span>
               )}
               
               <button 
                onClick={handleResetConfig}
                className="text-sm text-red-500 hover:text-red-700 font-medium"
               >
                 Change Model
               </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* Intro / Instructions */}
        {!currentFile && (
           <div className="text-center py-12">
             <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight sm:text-5xl mb-4">
               Secure Document Desensitization
             </h1>
             <p className="max-w-2xl mx-auto text-xl text-gray-500 mb-8">
               Upload legal documents (PDF, Docx, Scans). Our AI identifies and replaces sensitive entities 
               with semantic placeholders (e.g., [CLIENT_NAME]) to maintain context.
             </p>
           </div>
        )}

        <div className="grid grid-cols-1 gap-8">
          {/* Configuration */}
          <RedactionConfigPanel config={config} onChange={updateConfig} />

          {/* Upload Area */}
          {!currentFile && (
            <div 
              className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer group"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-blue-100 rounded-full group-hover:bg-blue-200 transition-colors">
                  <Upload className="h-10 w-10 text-blue-600" />
                </div>
              </div>
              <h3 className="text-lg font-medium text-gray-900">Upload a document</h3>
              <p className="mt-1 text-gray-500">PDF, Word (.docx), or Images</p>
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept=".pdf,.docx,.doc,.jpg,.png,.jpeg"
                onChange={handleFileUpload}
              />
            </div>
          )}

          {/* Processing Area */}
          {currentFile && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <FileText className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">{currentFile.name}</h3>
                    <p className="text-sm text-gray-500">{(currentFile.originalSize / 1024).toFixed(1)} KB • {currentFile.status.toUpperCase()}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  {currentFile.status === FileStatus.IDLE && (
                    <>
                      <button 
                        onClick={reset}
                        className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={processDocument}
                        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center"
                      >
                        <Shield className="w-4 h-4 mr-2" />
                        Start Desensitization
                      </button>
                    </>
                  )}
                  {currentFile.status === FileStatus.PROCESSING && (
                    <div className="flex items-center text-blue-600 font-medium animate-pulse">
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing...
                    </div>
                  )}
                  {currentFile.status === FileStatus.COMPLETED && (
                    <button onClick={reset} className="p-2 text-gray-500 hover:text-gray-700" title="Start Over">
                      <RefreshCw className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 h-[70vh] flex flex-col">
                {currentFile.status === FileStatus.ERROR && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start mb-4">
                    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3" />
                    <div>
                      <h4 className="font-medium text-red-900">Processing Failed</h4>
                      <p className="text-red-700 mt-1">{currentFile.error}</p>
                      <button onClick={reset} className="mt-3 text-sm text-red-600 font-medium hover:underline">Try Again</button>
                    </div>
                  </div>
                )}

                {/* Main Split View */}
                {currentFile.status === FileStatus.IDLE || currentFile.status === FileStatus.PROCESSING || currentFile.status === FileStatus.COMPLETED ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                    
                    {/* LEFT COLUMN: Original Preview */}
                    <div className="flex flex-col h-full border border-gray-200 rounded-lg overflow-hidden bg-gray-100">
                       <div className="bg-gray-200 px-4 py-2 border-b border-gray-300 flex justify-between items-center">
                         <span className="text-sm font-semibold text-gray-700">Original Document</span>
                       </div>
                       <div className="flex-1 relative overflow-auto flex items-center justify-center">
                          {currentFile.fileType === 'pdf' ? (
                            <iframe 
                              src={`data:application/pdf;base64,${currentFile.base64Data}`} 
                              className="w-full h-full"
                              title="Original PDF"
                            />
                          ) : (
                             <img 
                              src={`data:${currentFile.mimeType};base64,${currentFile.base64Data}`} 
                              alt="Original" 
                              className="max-w-full max-h-full object-contain" 
                            />
                          )}
                          
                          {currentFile.status === FileStatus.PROCESSING && (
                             <div className="absolute inset-0 bg-white bg-opacity-80 flex flex-col items-center justify-center z-10">
                               <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
                               <p className="text-gray-600 font-medium">Scanning Document...</p>
                             </div>
                          )}
                       </div>
                    </div>

                    {/* RIGHT COLUMN: Output */}
                    <div className="flex flex-col h-full border border-gray-200 rounded-lg overflow-hidden bg-white">
                       <div className="bg-blue-50 px-4 py-2 border-b border-blue-100 flex justify-between items-center">
                         <span className="text-sm font-semibold text-blue-900">Desensitized Output</span>
                         {currentFile.status === FileStatus.COMPLETED && (
                           <div className="flex space-x-2">
                              <button onClick={() => handleDownload('txt')} className="text-xs flex items-center px-2 py-1 bg-white hover:bg-gray-100 rounded text-gray-700 border border-gray-300">
                                <FileText className="w-3 h-3 mr-1" /> TXT
                              </button>
                              <button onClick={() => handleDownload('docx')} className="text-xs flex items-center px-2 py-1 bg-white hover:bg-gray-100 rounded text-blue-700 border border-blue-200">
                                <FileType className="w-3 h-3 mr-1" /> DOCX
                              </button>
                              <button onClick={() => handleDownload('pdf')} className="text-xs flex items-center px-2 py-1 bg-white hover:bg-gray-100 rounded text-red-700 border border-red-200">
                                <FileType className="w-3 h-3 mr-1" /> PDF
                              </button>
                           </div>
                         )}
                       </div>
                       
                       <div className="flex-1 relative overflow-auto bg-white p-6">
                          {currentFile.status === FileStatus.IDLE && (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400">
                               <Shield className="w-12 h-12 mb-3 opacity-20" />
                               <p>Waiting to process...</p>
                            </div>
                          )}
                          
                          {currentFile.status === FileStatus.PROCESSING && (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400">
                               <div className="w-full max-w-xs space-y-3">
                                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                     <div className="h-full bg-blue-500 animate-pulse w-2/3"></div>
                                  </div>
                                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                     <div className="h-full bg-blue-500 animate-pulse w-1/2"></div>
                                  </div>
                                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                     <div className="h-full bg-blue-500 animate-pulse w-3/4"></div>
                                  </div>
                               </div>
                               <p className="mt-4 text-sm">Generating safe version...</p>
                            </div>
                          )}

                          {currentFile.status === FileStatus.COMPLETED && (
                             <div className="font-mono text-sm leading-relaxed whitespace-pre-wrap text-gray-800">
                                {currentFile.desensitizedText}
                             </div>
                          )}
                       </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
        
        <div className="mt-12 text-center text-sm text-gray-400">
          <p>
            {aiConfig.provider === 'gemini' 
              ? "Running in Cloud Mode via Google Gemini 2.5 Flash." 
              : `Running in Local Mode connected to ${aiConfig.localConfig?.baseUrl}.`}
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;