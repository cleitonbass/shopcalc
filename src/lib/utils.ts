import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function parseFormattedNumber(value: string): number {
  // Remove tudo que não for número, vírgula ou ponto
  const cleanStr = value.replace(/[^0-9.,]/g, '');
  if (!cleanStr) return 0;
  
  // Se tiver vírgula, tratamos como separador decimal.
  // Transformamos pontos em nada (são separadores de milhar) e vírgulas em pontos.
  if (cleanStr.includes(',')) {
    return parseFloat(cleanStr.replace(/\./g, '').replace(',', '.'));
  }
  
  // Se só tiver ponto, assumimos que é o separador decimal americano
  return parseFloat(cleanStr);
}

export function generateId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).substring(2, 15);
}
