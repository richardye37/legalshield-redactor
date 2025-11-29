import React from 'react';
import { RedactionConfig } from '../types';
import { User, Calendar, MapPin, CreditCard, Building2, FileDigit, Gavel, FileBadge, PenTool } from 'lucide-react';

interface Props {
  config: RedactionConfig;
  onChange: (key: keyof RedactionConfig, value?: any) => void;
}

export const RedactionConfigPanel: React.FC<Props> = ({ config, onChange }) => {
  const items = [
    { key: 'names', label: 'People Names', icon: User, desc: 'Clients, Witnesses (姓名)' },
    { key: 'idNumbers', label: 'ID Numbers', icon: FileDigit, desc: 'ID Card, Passport (身份证)' },
    { key: 'financials', label: 'Financial Data', icon: CreditCard, desc: 'Bank Accts, Amounts (金额/账号)' },
    { key: 'addresses', label: 'Addresses', icon: MapPin, desc: 'Home or Office (地址)' },
    { key: 'organizations', label: 'Companies', icon: Building2, desc: 'Corporations (公司名称)' },
    { key: 'dates', label: 'Specific Dates', icon: Calendar, desc: 'DOB, Incident Dates (日期)' },
    { key: 'courtNames', label: 'Court Names', icon: Gavel, desc: 'Court/Tribunal Names (法院名称)' },
    { key: 'caseNumbers', label: 'Case Numbers', icon: FileBadge, desc: 'Legal Case IDs (案号)' },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Redaction Targets</h3>
      
      {/* Toggles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = config[item.key as keyof RedactionConfig] as boolean;
          
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key as keyof RedactionConfig)}
              className={`flex items-start p-3 rounded-lg border transition-all duration-200 text-left h-full ${
                isActive 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <div className={`p-2 rounded-md mr-3 flex-shrink-0 ${isActive ? 'bg-blue-200 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className={`font-medium text-sm ${isActive ? 'text-blue-900' : 'text-gray-900'}`}>
                  {item.label}
                </div>
                <div className="text-xs text-gray-500 mt-1 truncate">{item.desc}</div>
              </div>
              <div className="ml-2 mt-0.5">
                 <div className={`w-4 h-4 rounded border flex items-center justify-center ${isActive ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'}`}>
                    {isActive && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                 </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Instruction */}
      <div className="border-t border-gray-100 pt-4">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-purple-100 rounded-md text-purple-600 mt-1">
            <PenTool size={18} />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Custom Redaction Instructions</label>
            <input 
              type="text" 
              value={config.customInstructions}
              onChange={(e) => onChange('customInstructions', e.target.value)}
              placeholder="E.g., Redact the name 'Zhang San' specifically, or remove all mentions of 'Project X'..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
};