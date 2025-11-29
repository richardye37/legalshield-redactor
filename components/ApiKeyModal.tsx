import React, { useState } from 'react';
import { Key, Server, Cloud, Lock, Settings } from 'lucide-react';
import { AIConfig, AIProvider } from '../types';

interface ApiKeyModalProps {
  onSave: (config: AIConfig) => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSave }) => {
  const [provider, setProvider] = useState<AIProvider>('gemini');
  
  // Gemini State
  const [geminiKey, setGeminiKey] = useState('');

  // Local State
  const [localBaseUrl, setLocalBaseUrl] = useState('http://localhost:11434/v1');
  const [localModelName, setLocalModelName] = useState('llava'); // Default to a vision model
  const [localApiKey, setLocalApiKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (provider === 'gemini') {
      if (!geminiKey.trim()) return;
      onSave({
        provider: 'gemini',
        geminiKey: geminiKey.trim()
      });
    } else {
      if (!localBaseUrl.trim() || !localModelName.trim()) return;
      onSave({
        provider: 'local',
        localConfig: {
          baseUrl: localBaseUrl.trim(),
          modelName: localModelName.trim(),
          apiKey: localApiKey.trim()
        }
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-gray-50 p-6 border-b border-gray-100 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-xl mb-4 text-blue-600">
            {provider === 'gemini' ? <Cloud className="w-6 h-6" /> : <Server className="w-6 h-6" />}
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Configure AI Model</h2>
          <p className="text-sm text-gray-500 mt-1">Choose how you want to process your documents</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setProvider('gemini')}
            className={`flex-1 py-4 text-sm font-medium transition-colors flex items-center justify-center ${
              provider === 'gemini' 
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Cloud className="w-4 h-4 mr-2" />
            Google Cloud (Fastest)
          </button>
          <button
            onClick={() => setProvider('local')}
            className={`flex-1 py-4 text-sm font-medium transition-colors flex items-center justify-center ${
              provider === 'local' 
                ? 'text-green-600 border-b-2 border-green-600 bg-green-50/50' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Server className="w-4 h-4 mr-2" />
            Local AI (Private)
          </button>
        </div>
        
        <div className="p-8 overflow-y-auto">
          <form onSubmit={handleSubmit}>
            
            {provider === 'gemini' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Gemini API Key</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Key className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="password"
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none"
                      placeholder="AIzaSy..."
                      required
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    Recommended model: <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">gemini-2.5-flash</span> (Auto-selected)
                  </p>
                </div>
                
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <div className="flex items-start">
                    <Lock className="w-4 h-4 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                    <p className="text-xs text-blue-700">
                      Your key is sent directly to Google. No intermediate servers. Ideal for most non-strict privacy needs.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                 <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-3 mb-4">
                  <p className="text-xs text-yellow-800">
                    <strong>Note:</strong> Ensure your local server (e.g., Ollama) allows CORS. 
                    For scanned documents/PDFs, use a Vision model (e.g., LLaVA).
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Base URL</label>
                  <input
                    type="text"
                    value={localBaseUrl}
                    onChange={(e) => setLocalBaseUrl(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                    placeholder="http://localhost:11434/v1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Model Name</label>
                  <input
                    type="text"
                    value={localModelName}
                    onChange={(e) => setLocalModelName(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                    placeholder="llava, llama3, qwen..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">API Key (Optional)</label>
                  <input
                    type="password"
                    value={localApiKey}
                    onChange={(e) => setLocalApiKey(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                    placeholder="sk-..."
                  />
                </div>
              </div>
            )}

            <div className="mt-8">
              <button
                type="submit"
                className={`w-full font-bold py-3 px-4 rounded-xl transition-all shadow-md flex items-center justify-center ${
                  provider === 'gemini' 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                  : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                {provider === 'gemini' ? 'Start with Gemini' : 'Connect Local AI'}
              </button>
            </div>
            
            {provider === 'gemini' && (
              <div className="mt-4 text-center">
                 <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">
                   Get a free Google API Key
                 </a>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};