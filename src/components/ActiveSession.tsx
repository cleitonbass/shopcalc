import React, { useState, useEffect, useMemo } from 'react';
import { ShoppingSession, ShoppingItem, SortField, SortOrder } from '../types';
import { getSessions, saveSession } from '../lib/storage';
import { exportToPDF, exportToCSV } from '../lib/export';
import { formatCurrency, generateId } from '../lib/utils';
import { ItemForm } from './ItemForm';
import { 
  ArrowLeft, Search, Plus, Filter, Download, 
  Trash2, Edit2, AlertTriangle, List, SortAsc, SortDesc, Box, FileText
} from 'lucide-react';

interface ActiveSessionProps {
  sessionId: string;
  onBack: () => void;
}

const DEFAULT_CATEGORIES = ['Alimentação', 'Limpeza', 'Higiene', 'Bebidas', 'Outros'];

export function ActiveSession({ sessionId, onBack }: ActiveSessionProps) {
  const [session, setSession] = useState<ShoppingSession | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | undefined>(undefined);
  
  // Filtering & Sorting
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  useEffect(() => {
    const s = getSessions().find(x => x.id === sessionId);
    if (s) setSession(s);
  }, [sessionId]);

  const handleSaveItem = (itemData: Omit<ShoppingItem, 'id' | 'createdAt'>) => {
    if (!session) return;
    
    let updatedItems = [...session.items];
    
    if (editingItem) {
      updatedItems = updatedItems.map(item => 
        item.id === editingItem.id 
          ? { ...itemData, id: item.id, createdAt: item.createdAt }
          : item
      );
    } else {
      updatedItems.push({
        ...itemData,
        id: generateId(),
        createdAt: new Date().toISOString()
      });
    }

    const updatedSession = { ...session, items: updatedItems };
    setSession(updatedSession);
    saveSession(updatedSession);
    setIsFormOpen(false);
    setEditingItem(undefined);
  };

  const handleDeleteItem = (id: string) => {
    if (!session) return;
    if (confirm('Remover este item?')) {
      const updatedItems = session.items.filter(i => i.id !== id);
      const updatedSession = { ...session, items: updatedItems };
      setSession(updatedSession);
      saveSession(updatedSession);
    }
  };

  const handleClearList = () => {
    if (!session) return;
    if (confirm('Apagar TODOS os itens desta lista? Esta ação não pode ser desfeita.')) {
      const updatedSession = { ...session, items: [] };
      setSession(updatedSession);
      saveSession(updatedSession);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(DEFAULT_CATEGORIES);
    if (session) {
      session.items.forEach(i => cats.add(i.category));
    }
    return Array.from(cats);
  }, [session]);

  const filteredAndSortedItems = useMemo(() => {
    if (!session) return [];
    
    let result = session.items;

    if (search.trim()) {
      const lowerSearch = search.toLowerCase();
      result = result.filter(i => 
        i.name.toLowerCase().includes(lowerSearch) || 
        i.category.toLowerCase().includes(lowerSearch) ||
        i.notes?.toLowerCase().includes(lowerSearch)
      );
    }

    if (selectedCategory !== 'all') {
      result = result.filter(i => i.category === selectedCategory);
    }

    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'price') {
        comparison = a.price - b.price;
      } else if (sortField === 'quantity') {
        comparison = a.quantity - b.quantity;
      } else if (sortField === 'total') {
        comparison = (a.price * a.quantity) - (b.price * b.quantity);
      } else if (sortField === 'createdAt') {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [session, search, selectedCategory, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
        setSortField(field);
        setSortOrder('desc'); // Default to desc for new fields, typical for dates
    }
  };


  if (!session) return null;

  const totalSum = session.items.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
  const isOverBudget = session.budget > 0 && totalSum > session.budget;
  const budgetPercentage = session.budget > 0 ? Math.min(100, (totalSum / session.budget) * 100) : 0;

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 z-10 sticky top-0 px-8 py-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex gap-3">
            <button onClick={onBack} className="mt-1 p-1 -ml-2 rounded text-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-colors">
              <ArrowLeft size={22} />
            </button>
            <div className="overflow-hidden">
              <span className="text-[10px] font-medium text-gray-400 uppercase tracking-widest block mb-1">Estabelecimento</span>
              <h2 className="text-2xl font-bold text-gray-900 truncate" title={session.establishment}>
                {session.establishment}
              </h2>
            </div>
          </div>
          
          {session.budget > 0 && (
            <div className="text-right shrink-0">
               <span className="text-[10px] font-medium text-gray-400 uppercase tracking-widest block mb-1">Orçamento Restante</span>
               <div className={`text-2xl font-mono font-bold ${isOverBudget ? 'text-red-500' : 'text-green-600'}`}>
                 {formatCurrency(session.budget - totalSum)}
               </div>
            </div>
          )}
        </div>

        {session.budget > 0 && (
          <>
            <div className="relative w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
              <div 
                className={`absolute top-0 left-0 h-full transition-all duration-500 ${isOverBudget ? 'bg-red-500' : (budgetPercentage > 85 ? 'bg-amber-400' : 'bg-blue-500')}`}
                style={{ width: `${Math.min(100, budgetPercentage)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-medium text-gray-500">
              <span>Gasto: {formatCurrency(totalSum)} ({budgetPercentage.toFixed(1)}%)</span>
              {isOverBudget ? (
                <span className="text-red-500 font-bold">ALERTA: Orçamento Estourado</span>
              ) : budgetPercentage > 80 ? (
                <span className="text-amber-500 font-bold">ALERTA: Próximo ao limite</span>
              ) : null}
              <span>Meta: {formatCurrency(session.budget)}</span>
            </div>
          </>
        )}
      </header>

      {/* Toolbar */}
      <div className="px-8 py-3 bg-white border-b border-gray-200 sticky top-[138px] z-10 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-1">
           <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
           <input 
             type="text" 
             placeholder="Pesquisar item..." 
             value={search}
             onChange={e => setSearch(e.target.value)}
             className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
           />
        </div>
        
        <div className="flex items-center gap-2">
           <select 
             value={selectedCategory} 
             onChange={e => setSelectedCategory(e.target.value)}
             className="bg-gray-50 border border-gray-200 text-sm rounded-lg px-3 py-2 outline-none text-gray-700"
           >
             <option value="all">Todas</option>
             {categories.map(c => <option key={c} value={c}>{c}</option>)}
           </select>
           
           <button onClick={() => toggleSort('createdAt')} className={`flex items-center gap-1 border px-3 py-2 rounded-lg text-sm font-medium transition ${sortField === 'createdAt' ? 'bg-gray-100 border-gray-200 text-gray-900' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              Entrada {sortField === 'createdAt' && (sortOrder === 'asc' ? <SortAsc size={16}/> : <SortDesc size={16}/>)}
           </button>
           <button onClick={() => toggleSort('name')} className={`flex items-center gap-1 border px-3 py-2 rounded-lg text-sm font-medium transition ${sortField === 'name' ? 'bg-gray-100 border-gray-200 text-gray-900' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              A-Z {sortField === 'name' && (sortOrder === 'asc' ? <SortAsc size={16}/> : <SortDesc size={16}/>)}
           </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-8 py-6 bg-white pb-24">
         {filteredAndSortedItems.length === 0 ? (
           <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-gray-200 rounded-xl">
             <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 mb-4">
                <Box size={32} />
             </div>
             <h3 className="text-gray-900 font-medium mb-1">Nenhum item encontrado</h3>
             <p className="text-gray-500 text-sm max-w-[250px]">Adicione produtos para começar a monitorar seus gastos.</p>
           </div>
         ) : (
           <div className="space-y-0">
             <div className="hidden sm:flex text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 pb-3 mb-2 font-semibold">
               <div className="flex-1">Produto</div>
               <div className="w-32 text-center">Cat.</div>
               <div className="w-20 text-center">Qtd.</div>
               <div className="w-24 text-right">Preço Un.</div>
               <div className="w-28 text-right">Subtotal</div>
               <div className="w-16 font-normal"></div>
             </div>
             
             {filteredAndSortedItems.map(item => (
                <div key={item.id} className="group border-b border-gray-100 last:border-b-0 py-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-gray-50/50 transition-colors -mx-4 px-4 sm:mx-0 sm:px-0">
                   <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 break-words leading-tight">{item.name}</h4>
                      {item.notes && <p className="text-[10px] text-gray-400 font-normal italic mt-1 truncate">{item.notes}</p>}
                      {/* Mobile extras */}
                      <div className="flex sm:hidden items-center gap-2 mt-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-gray-100 text-gray-600 rounded whitespace-nowrap">{item.category}</span>
                        <span className="text-xs text-gray-500">
                          {item.quantity} un × {formatCurrency(item.price)}
                        </span>
                      </div>
                   </div>
                   
                   <div className="hidden sm:block w-32 text-center text-xs text-gray-500">
                      {item.category}
                   </div>
                   <div className="hidden sm:block w-20 text-center text-sm text-gray-700">
                      {item.quantity}
                   </div>
                   <div className="hidden sm:block w-24 text-right text-sm text-gray-700">
                      {formatCurrency(item.price)}
                   </div>
                   
                   <div className="flex items-center justify-between sm:justify-end sm:w-28 text-right shrink-0">
                      <p className="text-base sm:text-sm font-bold sm:font-medium text-gray-900 leading-none">{formatCurrency(item.price * item.quantity)}</p>
                      
                      <div className="flex sm:hidden gap-1 ml-4">
                         <button onClick={() => { setEditingItem(item); setIsFormOpen(true); }} className="p-2 text-gray-400 hover:text-gray-900">
                           <Edit2 size={16} />
                         </button>
                         <button onClick={() => handleDeleteItem(item.id)} className="p-2 text-gray-400 hover:text-red-600">
                           <Trash2 size={16} />
                         </button>
                      </div>
                   </div>
                   
                   <div className="hidden sm:flex w-16 justify-end opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                       <button onClick={() => { setEditingItem(item); setIsFormOpen(true); }} className="p-1.5 text-gray-400 hover:text-gray-900 rounded hover:bg-gray-200">
                         <Edit2 size={14} />
                       </button>
                       <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50">
                         <Trash2 size={14} />
                       </button>
                   </div>
                </div>
             ))}
           </div>
         )}
         
         {session.items.length > 0 && (
           <div className="mt-8 mb-6 flex justify-center">
             <button onClick={handleClearList} className="text-xs font-semibold px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
               Limpar Toda a Lista
             </button>
           </div>
         )}
      </div>

      {/* Floating Add Button */}
      <button 
        onClick={() => { setEditingItem(undefined); setIsFormOpen(true); }}
        className="fixed bottom-8 right-8 w-14 h-14 bg-gray-900 hover:bg-black text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95 z-40"
      >
        <Plus size={24} />
      </button>

      {/* Form Dialog */}
      {isFormOpen && (
        <ItemForm 
          sessionId={sessionId}
          item={editingItem}
          categories={categories}
          onSave={handleSaveItem}
          onClose={() => { setIsFormOpen(false); setEditingItem(undefined); }}
        />
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}
