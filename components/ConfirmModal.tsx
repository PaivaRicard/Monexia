
import React from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-dark-950 w-full max-w-sm rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
          <div className="flex items-center space-x-2 text-amber-500">
            <AlertTriangle size={20} />
            <h3 className="text-lg font-bold text-white">Atenção</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <h4 className="text-lg font-semibold text-white">{title}</h4>
          <p className="text-gray-400 text-sm leading-relaxed">
            {message}
          </p>
          <div className="bg-red-900/20 border border-red-900/30 rounded-lg p-3 text-xs text-red-200">
            Esta ação é irreversível e pode afetar saldos ou históricos vinculados.
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-dark-900 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-transparent border border-gray-700 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-lg shadow-red-500/20 transition-all"
          >
            Sim, Excluir
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
