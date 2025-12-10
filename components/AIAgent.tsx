import React from 'react';
import { Bot, Terminal, CheckCircle2, AlertCircle } from 'lucide-react';

const AIAgent: React.FC = () => {
  const logs = [
    { id: 1, type: 'info', message: 'Mensagem recebida do WhatsApp do usuário.', time: '10:30' },
    { id: 2, type: 'action', message: 'Interpretando linguagem natural: "Gastei 50 reais em sushi"', time: '10:30' },
    { id: 3, type: 'db', message: 'Gerando query INSERT para tabela de transações.', time: '10:30' },
    { id: 4, type: 'success', message: 'Transação ID #t99 criada com sucesso.', time: '10:31' },
    { id: 5, type: 'info', message: 'Analisando padrões de gastos...', time: '10:35' },
    { id: 6, type: 'warning', message: 'Alerta: Orçamento de Alimentação excedido em 15%.', time: '10:35' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      <div className="bg-gradient-to-r from-primary-900 to-teal-900 rounded-2xl p-8 text-white shadow-lg">
        <div className="flex items-center space-x-4 mb-4">
          <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/10">
            <Bot size={32} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Monexia AI</h2>
            <p className="text-primary-100">Integrado via n8n & WhatsApp</p>
          </div>
        </div>
        <p className="text-sm text-primary-100/80 max-w-2xl leading-relaxed">
          Seus agentes inteligentes estão monitorando suas finanças em tempo real. Envie mensagens via WhatsApp para registrar gastos ou solicitar relatórios. O agente "Especialista Postgres" garante a segurança de todas as operações no banco de dados.
        </p>
      </div>

      <div className="bg-black text-green-400 p-6 rounded-xl font-mono text-sm shadow-2xl border border-gray-800">
        <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-2">
          <div className="flex items-center space-x-2">
            <Terminal size={16} />
            <span>Log de Atividade do Agente</span>
          </div>
          <div className="flex space-x-2">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
          </div>
        </div>
        
        <div className="space-y-3">
          {logs.map(log => (
            <div key={log.id} className="flex items-start space-x-3 opacity-0 animate-fadeIn" style={{ animationFillMode: 'forwards', animationDelay: `${log.id * 150}ms` }}>
              <span className="text-gray-500 shrink-0">[{log.time}]</span>
              
              {log.type === 'info' && <span className="text-blue-400">INFO:</span>}
              {log.type === 'action' && <span className="text-yellow-400">AÇÃO:</span>}
              {log.type === 'db' && <span className="text-purple-400">DB:</span>}
              {log.type === 'success' && <span className="text-green-500"><CheckCircle2 size={14} className="inline mr-1"/></span>}
              {log.type === 'warning' && <span className="text-orange-500"><AlertCircle size={14} className="inline mr-1"/></span>}
              
              <span className="text-gray-300">{log.message}</span>
            </div>
          ))}
          <div className="animate-pulse">_</div>
        </div>
      </div>
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
            animation: fadeIn 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default AIAgent;