
/**
 * Exportador para Excel/CSV com formatação
 * Compatível com Excel, Google Sheets, LibreOffice
 */

import { Receita, Despesa, DadosMensais } from '../types';
import { formatDate } from './formatters';

interface ExportOptions {
  filename: string;
  sheetName?: string;
  includeHeaders?: boolean;
  dateFormat?: 'iso' | 'br';
}

// Função para escapar valores CSV
const escapeCSV = (value: any): string => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Se contém vírgula, aspas ou quebra de linha, envolve em aspas
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

// Exportar Receitas
export const exportReceitasToCSV = (
  receitas: Receita[], 
  options: ExportOptions
): void => {
  const headers = [
    'Data Crédito',
    'Nº Empenho',
    'Descrição',
    'Valor',
    'Fonte',
    'Conciliado'
  ];

  const rows = receitas.map(r => [
    options.dateFormat === 'br' ? formatDate(r.data_credito) : r.data_credito,
    r.numero_empenho,
    r.descricao,
    r.valor.toFixed(2).replace('.', ','),
    r.fonte,
    r.conciliado ? 'Sim' : 'Não'
  ]);

  downloadCSV(headers, rows, options);
};

// Exportar Despesas
export const exportDespesasToCSV = (
  despesas: Despesa[], 
  options: ExportOptions
): void => {
  const headers = [
    'Data Pagamento',
    'Tipo Doc',
    'Nº Documento',
    'Credor',
    'Valor',
    'Fonte',
    'Categoria',
    'Status Glosa',
    'Valor Glosa',
    'Valor Devolução'
  ];

  const rows = despesas.map(d => [
    options.dateFormat === 'br' ? formatDate(d.data_pagamento) : d.data_pagamento,
    d.tipo_documento,
    d.numero_documento,
    d.credor,
    d.valor.toFixed(2).replace('.', ','),
    d.fonte,
    d.categoria,
    d.status_glosa,
    d.glosa_valor.toFixed(2).replace('.', ','),
    d.devolucao_valor.toFixed(2).replace('.', ',')
  ]);

  downloadCSV(headers, rows, options);
};

// Exportar Dados Mensais
export const exportRendimentosToCSV = (
  dados: DadosMensais[], 
  options: ExportOptions
): void => {
  const headers = [
    'Mês/Ano',
    'Rendimentos Financeiros'
  ];

  const rows = dados.map(d => [
    d.mes_ano,
    d.rendimentos_financeiros.toFixed(2).replace('.', ',')
  ]);

  downloadCSV(headers, rows, options);
};

// Função genérica de download
const downloadCSV = (
  headers: string[], 
  rows: (string | number)[][], 
  options: ExportOptions
): void => {
  const BOM = '\uFEFF'; // UTF-8 BOM para Excel reconhecer acentos
  const separator = ';'; // Ponto e vírgula para Excel pt-BR
  
  let content = BOM;
  
  if (options.includeHeaders !== false) {
    content += headers.map(escapeCSV).join(separator) + '\r\n';
  }
  
  content += rows.map(row => 
    row.map(escapeCSV).join(separator)
  ).join('\r\n');

  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `${options.filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Exportação completa do projeto
export const exportProjectDataToCSV = (
  receitas: Receita[],
  despesas: Despesa[],
  rendimentos: DadosMensais[],
  projectName: string
): void => {
  const timestamp = new Date().toISOString().slice(0, 10);
  const baseFilename = `${projectName.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp}`;
  
  if (receitas.length > 0) {
    exportReceitasToCSV(receitas, { 
      filename: `${baseFilename}_receitas`, 
      dateFormat: 'br' 
    });
  }
  
  if (despesas.length > 0) {
    exportDespesasToCSV(despesas, { 
      filename: `${baseFilename}_despesas`, 
      dateFormat: 'br' 
    });
  }
  
  if (rendimentos.length > 0) {
    exportRendimentosToCSV(rendimentos, { 
      filename: `${baseFilename}_rendimentos`, 
      dateFormat: 'br' 
    });
  }
};
