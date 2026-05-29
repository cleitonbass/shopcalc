import React, { useState, useEffect, useRef } from 'react';
import { ShoppingItem } from '../types';
import { getPriceHistory } from '../lib/storage';
import { formatCurrency, parseFormattedNumber } from '../lib/utils';
import { X, Check } from 'lucide-react';

interface ItemFormProps {
  sessionId: string;
  item?: ShoppingItem;
  categories: string[];
  onSave: (item: Omit<ShoppingItem, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

export function ItemForm({ sessionId, item, categories, onSave, onClose }: ItemFormProps) {
  const [name, setName] = useState(item?.name || '');
  const [priceStr, setPriceStr] = useState(item ? (item.price.toString().replace('.', ',')) : '');
  const [quantityStr, setQuantityStr] = useState(item?.quantity.toString() || '1');
  const [category, setCategory] = useState(item?.category || categories[0] || 'Geral');
  const [newCategory, setNewCategory] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [notes, setNotes] = useState(item?.notes || '');
  
  const [priceAlert, setPriceAlert] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Focus Name on mount if adding new
    if (!item && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [item]);

  // Debounced price check
  useEffect(() => {
    const handler = setTimeout(() => {
      if (name.trim().length > 2) {
        const history = getPriceHistory(name, sessionId);
        if (history.lastPrice !== null) {
          const currentPrice = parseFormattedNumber(priceStr);
          if (currentPrice > 0) {
             if (currentPrice > history.lastPrice) {
               setPriceAlert(`Último valor pago: ${formatCurrency(history.lastPrice)}. Está mais CARO.`);
             } else if (currentPrice < history.lastPrice) {
               setPriceAlert(`Último valor pago: ${formatCurrency(history.lastPrice)}. Está mais BARATO!`);
             } else {
               setPriceAlert(`Mesmo preço da última compra.`);
             }
          } else {
            setPriceAlert(`Último valor pago: ${formatCurrency(history.lastPrice)}`);
          }
        } else {
          setPriceAlert(null);
        }
      } else {
        setPriceAlert(null);
      }
    }, 500);

    return () => clearTimeout(handler);
  }, [name, priceStr, sessionId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    const parsedPrice = parseFormattedNumber(priceStr);
    const parsedQty = parseInt(quantityStr, 10);
    
    if (parsedPrice <= 0 || isNaN(parsedPrice)) return alert('Preço inválido');
    if (parsedQty <= 0 || isNaN(parsedQty)) return alert('Quantidade inválida');

    const finalCategory = isAddingCategory && newCategory.trim() ? newCategory.trim() : category;

    onSave({
      name: name.trim(),
      price: parsedPrice,
      quantity: parsedQty,
      category: finalCategory,
      notes: notes.trim().slice(0, 300) // limit notes length for layout safety
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-gray-900/50 backdrop-blur-sm p-4">
      <div 
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
        style={{ animation: 'slideUp 0.3s ease-out' }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">
            {item ? 'Editar Item' : 'Novo Item'}
          </h2>
          <button onClick={onClose} className="p-2 -mr-2 bg-gray-50 rounded-full text-gray-500 hover:text-gray-900 transition">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <form id="itemForm" onSubmit={handleSubmit} className="space-y-4">
            
            {priceAlert && (
              <div className="bg-amber-50 text-amber-800 px-4 py-3 rounded-lg text-sm font-medium border border-amber-100 flex items-start gap-2">
                <span className="text-amber-500 mt-0.5">ℹ</span>
                <p>{priceAlert}</p>
              </div>
            )}

            <div>
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Nome do Produto</label>
              <input
                ref={nameInputRef}
                type="text"
                maxLength={50}
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ex: Arroz 5kg"
                className="w-full bg-white px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Preço (Un)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium font-sans text-sm">R$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={priceStr}
                    onChange={e => {
                      const val = e.target.value.replace(/[^0-9.,]/g, '');
                      setPriceStr(val);
                    }}
                    placeholder="0,00"
                    className="w-full bg-white pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                  />
                </div>
              </div>
              
              <div className="w-1/3">
                <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Qtd</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={quantityStr}
                  onChange={e => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setQuantityStr(val);
                  }}
                  className="w-full bg-white px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-center text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1 flex justify-between items-center">
                <span>Categoria</span>
                {!isAddingCategory && (
                  <button type="button" onClick={() => setIsAddingCategory(true)} className="text-blue-600 hover:underline">
                    + Nova
                  </button>
                )}
              </label>
              
              {isAddingCategory ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    autoFocus
                    maxLength={30}
                    value={newCategory}
                    onChange={e => setNewCategory(e.target.value)}
                    placeholder="Nome da categoria"
                    className="flex-1 bg-white px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                  />
                  <button 
                    type="button" 
                    onClick={() => {
                        if(newCategory.trim()) { setCategory(newCategory.trim()); }
                        setIsAddingCategory(false);
                    }}
                    className="bg-gray-100 px-4 py-2.5 rounded-lg text-gray-600 font-medium hover:bg-gray-200 transition text-sm"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <select 
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full bg-white px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm appearance-none"
                >
                  {categories.map(cat => (
                     <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Notas (Opcional)</label>
              <textarea
                maxLength={300}
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Detalhes, marca, setor..."
                className="w-full bg-white px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none text-sm"
              />
            </div>
          </form>
        </div>
        
        <div className="p-6 border-t border-gray-100 bg-white rounded-b-2xl">
          <button 
            type="submit" 
            form="itemForm"
            className="w-full bg-gray-900 text-white font-semibold py-3 rounded-lg shadow-sm hover:bg-black transition flex items-center justify-center gap-2 text-sm"
          >
             <Check size={18} />
             {item ? 'Atualizar Item' : 'Adicionar Item'}
          </button>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}} />
    </div>
  );
}
