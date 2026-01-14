
import Papa from 'papaparse';
import { parseCurrency } from './formatters';
import { CategoriaDespesa, FonteReceita, StatusGlosa } from '../types';

export const parseFileData = (file: File, onComplete: (data: Record<string, unknown>[], originalHeaders: string[]) => void): void => {
  const isJSON = file.name.toLowerCase().endsWith('.json');

  if (isJSON) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        const data = Array.isArray(json) ? (json as Record<string, unknown>[]) : [json as Record<string, unknown>];
        const headers = data.length > 0 ? Object.keys(data[0]) : [];
        onComplete(data, headers);
      } catch (err) {
        console.error("Erro ao ler JSON:", err);
        onComplete([], []);
      }
    };
    reader.readAsText(file);
  } else {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      encoding: "UTF-8",
      delimitersToGuess: [',', ';', '\t', '|'],
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        onComplete(results.data, results.meta.fields || []);
      }
    });
  }
};

/**
 * Normaliza uma entrada de data para o padrão ISO (YYYY-MM-DD).
 * Implementa heurística para distinguir entre formato Brasileiro (DD/MM) e Americano (MM/DD).
 * 
 * @param dateStr Entrada bruta da data (string, número Excel, etc)
 * @param preferredFormat Formato a ser assumido em caso de ambiguidade (ex: 05/06/2024)
 */
export const normalizeDate = (
  dateStr: unknown, 
  preferredFormat: 'BR' | 'US' = 'BR'
): string | null => {
  if (!dateStr) return null;
  const cleanStr = String(dateStr).trim().replace(/['"]/g, '');
  if (!cleanStr || cleanStr.toLowerCase() === 'null' || cleanStr === '0') return null;
  
  // 1. Tratamento de números de série do Excel (5 dígitos)
  if (/^\d{5}$/.test(cleanStr)) {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + parseInt(cleanStr) * 86400000);
    return date.toISOString().slice(0, 10);
  }

  // 2. Formato ISO já definido (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}/.test(cleanStr)) {
    return cleanStr.slice(0, 10);
  }

  // 3. Heurística para formatos com separadores (/, -, .)
  const match = cleanStr.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (match) {
    let [_, p1, p2, year] = match;
    const val1 = parseInt(p1);
    const val2 = parseInt(p2);

    // Ajuste de ano com 2 dígitos
    if (year.length === 2) {
      const currentYearShort = new Date().getFullYear() % 100;
      year = (parseInt(year) > currentYearShort + 10 ? '19' : '20') + year;
    }

    let day: number, month: number;

    /**
     * Lógica de Heurística:
     * - Se o primeiro número > 12, obrigatoriamente é o DIA (DD/MM - Formato BR)
     * - Se o segundo número > 12, obrigatoriamente é o DIA (MM/DD - Formato US)
     * - Se ambos <= 12, a data é ambígua (ex: 01/02). Usamos a preferência.
     */
    if (val1 > 12) {
      day = val1;
      month = val2;
    } else if (val2 > 12) {
      day = val2;
      month = val1;
    } else {
      // Caso ambíguo
      if (preferredFormat === 'BR') {
        day = val1;
        month = val2;
      } else {
        day = val2;
        month = val1;
      }
    }

    // Validação final dos componentes
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  // 4. Fallback: Tentativa padrão do motor JS
  const d = new Date(cleanStr);
  if (!isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }

  return null;
};

export const normalizeCategory = (category: string | null | undefined): CategoriaDespesa => {
  if (!category) return CategoriaDespesa.OUTRAS;
  const clean = String(category).trim().toLowerCase();
  
  if (clean === 'rh' || clean.includes('recursos humanos') || clean.includes('pessoal') || clean.includes('folha')) {
    return CategoriaDespesa.RH;
  }

  const validCategories = Object.entries(CategoriaDespesa);
  for (const [_, value] of validCategories) {
    const normalizedValue = value.toLowerCase();
    if (normalizedValue === clean || normalizedValue.includes(clean) || clean.includes(normalizedValue)) {
      return value as CategoriaDespesa;
    }
  }

  return CategoriaDespesa.OUTRAS;
};

// Dicionário expandido para integração gratuita com extratos bancários (BB, Caixa, Bradesco, Itaú)
const SYNONYMS: Record<string, string[]> = {
  valor: ['valor', 'total', 'preço', 'preco', 'quantia', 'val', 'vlr', 'vl', 'valor_total', 'valor do lançamento', 'valor lancamento', 'entrada', 'saida', 'debito', 'credito'],
  data_pagamento: ['data', 'data_pagamento', 'pagamento', 'dt_pagto', 'vencimento', 'date', 'data_pgto', 'data movimento', 'data lancamento', 'data do lancamento'],
  data_credito: ['data', 'data_credito', 'dt_cred', 'recebimento', 'date', 'data_recebimento', 'data movimento', 'data deposito'],
  numero_empenho: ['num_emp', 'numero_empenho', 'empenho', 'n_empenho', 'ne', 'empenhado'],
  numero_documento: ['documento', 'doc', 'n_doc', 'numero doc', 'n_documento', 'num_documento', 'comprovante'],
  descricao: ['d_empenho', 'descricao', 'descrição', 'historico', 'histórico', 'objeto', 'obs', 'detalhe', 'complemento'],
  credor: ['credor', 'fornecedor', 'nome', 'beneficiario', 'razao_social', 'empresa', 'favorecido', 'destinatario', 'pagador'],
  categoria: ['despesa', 'categoria', 'tipo', 'grupo', 'natureza', 'classificacao', 'natureza da despesa'],
  fonte: ['fonte', 'recurso', 'origem', 'fonte_recurso', 'codigo_recurso']
};

export const identifyHeaders = (headers: string[], mapping: Record<string, string>, fields: string[]): Record<string, string> => {
  const result: Record<string, string> = {};
  const lowerHeaders = headers.map(h => h.toLowerCase().trim());

  fields.forEach(field => {
    // 1. Prioridade para mapeamento explícito do usuário
    const explicit = mapping[field]?.toLowerCase().trim();
    if (explicit && lowerHeaders.includes(explicit)) {
      result[field] = headers[lowerHeaders.indexOf(explicit)];
      return;
    }

    // 2. Busca por sinônimos conhecidos
    const synonyms = SYNONYMS[field] || [];
    for (const s of synonyms) {
      if (lowerHeaders.includes(s)) {
        result[field] = headers[lowerHeaders.indexOf(s)];
        return;
      }
    }
    
    // 3. Busca por inclusão parcial (Fuzzy light)
    for (const h of headers) {
      const lh = h.toLowerCase().trim();
      if (lh.includes(field) || (synonyms[0] && lh.includes(synonyms[0]))) {
         result[field] = h;
         return;
      }
    }
  });

  return result;
};

export const processImportData = (
  rawData: Record<string, unknown>[], 
  mapping: Record<string, string>, 
  type: 'receitas' | 'despesas',
  osc_id: string,
  project_id: string,
  filename?: string
): { processed: any[], usedMapping: Record<string, string> } => {
  if (!rawData || !Array.isArray(rawData) || rawData.length === 0) return { processed: [], usedMapping: {} };

  const originalHeaders = Object.keys(rawData[0]);
  const fieldsNeeded = type === 'receitas' 
    ? ['data_credito', 'valor', 'descricao', 'numero_empenho', 'fonte'] 
    : ['data_pagamento', 'valor', 'credor', 'categoria', 'fonte', 'numero_documento'];
    
  const usedMapping = identifyHeaders(originalHeaders, mapping, fieldsNeeded);

  const processed = rawData.map(row => {
    const getVal = (field: string): string => {
      const header = usedMapping[field];
      return header ? String(row[header] || '') : '';
    };

    const valorRaw = getVal('valor');
    const valor = parseCurrency(valorRaw);
    const dataRaw = getVal(type === 'receitas' ? 'data_credito' : 'data_pagamento');
    const dataNormalizada = normalizeDate(dataRaw);

    // Validação básica para o "Preview"
    const isValid = dataNormalizada && !isNaN(valor) && valor !== 0;

    if (type === 'receitas') {
      return {
        osc_id,
        project_id,
        data_credito: dataNormalizada,
        numero_empenho: getVal('numero_empenho'),
        descricao: getVal('descricao') || 'Repasse de Recurso',
        valor: Math.abs(valor), // Receitas sempre positivas
        fonte: FonteReceita.MUNICIPAL,
        conciliado: false,
        origem_arquivo: filename || 'Upload',
        _error: !isValid
      };
    } else {
      const catInput = getVal('categoria');
      return {
        osc_id,
        project_id,
        data_pagamento: dataNormalizada,
        credor: getVal('credor') || 'Fornecedor',
        valor: Math.abs(valor), 
        categoria: normalizeCategory(catInput),
        tipo_documento: 'NF',
        numero_documento: getVal('numero_documento') || 'S/N',
        fonte: FonteReceita.MUNICIPAL,
        status_glosa: StatusGlosa.REGULAR,
        glosa_valor: 0,
        devolucao_valor: 0,
        conciliado: false,
        origem_arquivo: filename || 'Upload',
        _error: !isValid
      };
    }
  });

  return { processed, usedMapping };
};
