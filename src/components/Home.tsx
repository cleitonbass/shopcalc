import React, { useState, useEffect, useMemo } from 'react';
import { ShoppingCart, Plus, FileText, Download, Trash2, ArrowRight } from 'lucide-react';
import { getSessions, createNewSession, deleteSession } from '../lib/storage';
import { ShoppingSession } from '../types';
import { exportToPDF, exportToCSV } from '../lib/export';
import { formatCurrency } from '../lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface HomeProps {
  onStartSession: (id: string) => void;
}

export function Home({ onStartSession }: HomeProps) {
  const [sessions, setSessions] = useState<ShoppingSession[]>([]);
  const [establishment, setEstablishment] = useState('');
  const [budget, setBudget] = useState('');

  const loadSessions = () => {
    // Sort descending by date
    const loaded = getSessions().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setSessions(loaded);
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!establishment.trim()) return;
    
    // Parse budget (comma to dot, remove non-numeric except dot/comma)
    const normalizedBudget = budget.replace(/[^0-9.,]/g, '').replace(',', '.');
    const budgetValue = parseFloat(normalizedBudget) || 0;
    
    const newSession = createNewSession(establishment.trim(), budgetValue);
    onStartSession(newSession.id);
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja apagar este histórico?')) {
      deleteSession(id);
      loadSessions();
    }
  };

  // Monthly summary
  const currentMonthTotal = useMemo(() => {
    const now = new Date();
    return sessions
      .filter(s => {
        const d = new Date(s.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .map(s => s.items.reduce((acc, i) => acc + (i.price * i.quantity), 0))
      .reduce((a, b) => a + b, 0);
  }, [sessions]);

  return (
    <div className="flex flex-col h-full bg-white overflow-y-auto w-full">
      <div className="bg-white border-b border-gray-200 px-8 py-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-blue-600">SmartCart</h1>
            <p className="text-xs text-gray-400 mt-1">Gestão de Compras Inteligente</p>
          </div>
          <div className="text-right">
             <p className="text-xs text-gray-400 uppercase tracking-widest font-medium">Total Mensal</p>
             <p className="text-2xl font-bold font-mono text-gray-900 leading-none mt-1">{formatCurrency(currentMonthTotal)}</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="bg-gray-50 border border-gray-200 p-5 rounded-lg space-y-4">
          <h2 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <Plus size={16} className="text-gray-500" />
            Nova Compra
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Mercado/Loja</label>
              <input 
                type="text" 
                maxLength={50}
                required
                value={establishment}
                onChange={(e) => setEstablishment(e.target.value)}
                placeholder="Ex: Supermercado XYZ"
                className="w-full bg-white px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Orçamento (Opcional)</label>
              <input 
                type="text" 
                inputMode="decimal"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="R$ 0,00"
                className="w-full bg-white px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="w-full bg-gray-900 text-white font-semibold py-2 rounded-lg shadow-sm hover:bg-black transition flex items-center justify-center gap-2 text-sm">
            Iniciar Compra <ArrowRight size={16} />
          </button>
        </form>
      </div>

      <div className="flex-1 px-8 py-6 bg-white">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Compras Anteriores</h3>
        
        {sessions.length === 0 ? (
          <div className="text-center py-10 bg-gray-50 border border-gray-200 rounded-lg border-dashed">
            <FileText size={32} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-sm">Nenhum histórico encontrado.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => {
              const totalItems = session.items.reduce((acc, i) => acc + i.quantity, 0);
              const totalCost = session.items.reduce((acc, i) => acc + (i.price * i.quantity), 0);
              const dateStr = format(new Date(session.date), "dd 'de' MMMM, yyyy", { locale: ptBR });

              return (
                <div key={session.id} className="p-4 rounded-lg bg-gray-50 border border-gray-200 hover:bg-white transition-colors cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1" onClick={() => onStartSession(session.id)}>
                    <div className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition truncate">{session.establishment}</div>
                    <div className="text-xs text-gray-500 flex gap-4 mt-1">
                      <span>{dateStr}</span>
                      <span>{totalItems} itens</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-auto">
                    <span className="font-mono font-bold text-gray-900">{formatCurrency(totalCost)}</span>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={(e) => { e.stopPropagation(); exportToPDF(session); }}
                        className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-2.5 py-1.5 rounded flex items-center gap-1.5 hover:bg-gray-50 transition-colors"
                        title="Baixar PDF"
                      >
                        PDF
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); exportToCSV(session); }}
                        className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-2.5 py-1.5 rounded flex items-center gap-1.5 hover:bg-gray-50 transition-colors"
                        title="Baixar Planilha"
                      >
                         XLS
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDelete(session.id); }}
                        className="text-gray-400 hover:text-red-500 p-1.5 transition-colors ml-2"
                        title="Apagar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  );
}
