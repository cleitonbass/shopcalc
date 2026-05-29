import { ShoppingSession, PriceHistoryInfo } from '../types';
import { generateId } from './utils';

const STORAGE_KEY = '@smartcart:sessions';

export function getSessions(): ShoppingSession[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading sessions', error);
    return [];
  }
}

export function saveSession(session: ShoppingSession): void {
  const sessions = getSessions();
  const index = sessions.findIndex((s) => s.id === session.id);
  
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.push(session);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function deleteSession(id: string): void {
  const sessions = getSessions();
  const newSessions = sessions.filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(newSessions));
}

export function createNewSession(establishment: string, budget: number): ShoppingSession {
  const newSession: ShoppingSession = {
    id: generateId(),
    establishment,
    budget,
    date: new Date().toISOString(),
    items: [],
  };
  saveSession(newSession);
  return newSession;
}

export function getPriceHistory(itemName: string, currentSessionId: string): PriceHistoryInfo {
  if (!itemName.trim()) {
    return { lastPrice: null, avgPrice: null, isCheaper: null };
  }

  const sessions = getSessions();
  const normalizedSearch = itemName.toLowerCase().trim();
  
  let pastPrices: number[] = [];
  
  // Iterar pelas sessões passadas (excluindo a atual)
  for (const session of sessions) {
    if (session.id === currentSessionId) continue;
    
    // Pegar preços de itens com nome similiar
    for (const item of session.items) {
      if (item.name.toLowerCase().trim() === normalizedSearch) {
        pastPrices.push(item.price);
      }
    }
  }

  if (pastPrices.length === 0) {
    return { lastPrice: null, avgPrice: null, isCheaper: null };
  }

  // O último preço (assumindo que a ordem em sessions é cronológica, o último match é o mais recente)
  const lastPrice = pastPrices[pastPrices.length - 1];
  const sum = pastPrices.reduce((a, b) => a + b, 0);
  const avgPrice = sum / pastPrices.length;

  return { lastPrice, avgPrice, isCheaper: null }; // isCheaper é calculado no componente
}
