import { ShoppingSession } from '../types';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { formatCurrency } from './utils';
import { format } from 'date-fns';

export function exportToCSV(session: ShoppingSession) {
  const headers = ['Nome', 'Categoria', 'Preço Unitário', 'Quantidade', 'Subtotal', 'Notas'];
  
  const rows = session.items.map(item => [
    `"${item.name.replace(/"/g, '""')}"`,
    `"${item.category}"`,
    item.price.toString().replace('.', ','),
    item.quantity.toString(),
    (item.price * item.quantity).toString().replace('.', ','),
    `"${item.notes.replace(/"/g, '""')}"`
  ]);

  const csvContent = [
    headers.join(';'),
    ...rows.map(row => row.join(';'))
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Compra_${session.establishment.replace(/\s+/g, '_')}_${new Date(session.date).toLocaleDateString('pt-BR')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function exportToPDF(session: ShoppingSession) {
  const doc = new jsPDF();
  const dateStr = new Date(session.date).toLocaleDateString('pt-BR');
  
  doc.setFontSize(18);
  doc.text('Relatório de Compras', 14, 22);
  
  doc.setFontSize(11);
  doc.text(`Estabelecimento: ${session.establishment}`, 14, 30);
  doc.text(`Data: ${dateStr}`, 14, 36);
  doc.text(`Orçamento: ${formatCurrency(session.budget)}`, 14, 42);
  
  const total = session.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  doc.text(`Total Gasto: ${formatCurrency(total)}`, 14, 48);

  const tableColumn = ["Item", "Categoria", "Preço (Un)", "Qtd", "Subtotal"];
  const tableRows: any[] = [];

  session.items.forEach(item => {
    const itemData = [
      item.name,
      item.category,
      formatCurrency(item.price),
      item.quantity.toString(),
      formatCurrency(item.price * item.quantity)
    ];
    tableRows.push(itemData);
  });

  (doc as any).autoTable({
    startY: 55,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    styles: { fontSize: 10 },
    headStyles: { fillColor: [63, 131, 248] }, // Tailwind blue-500
  });

  doc.save(`Compra_${session.establishment.replace(/\s+/g, '_')}_${dateStr}.pdf`);
}
