import Papa from 'papaparse';
import { parseCurrency } from './formatters';
import { CategoriaDespesa, FonteReceita, StatusGlosa } from '../types';

/**
 * Faz o parsing de arquivos CSV ou JSON.
 */
export const parseFileData = (file: File, onComplete: (data: any[], originalHeaders: string[]) => void) => {
  const isJSON = file.name.toLowerCase().endsWith('.json');

  if (isJSON) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        const data = Array.isArray(json) ? json : [json];
        const headers = data.length > 0 ? Object.keys(data[0]) : [];
        onComplete(data, headers);
      } catch (err) {
        console.error("Erro ao ler JSON:", err);
        onComplete([], []);
      }
    };
    reader.readAsText(file);
  } else {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      encoding: "UTF-8",
      transformHeader: (header) => header.trim(), // Mantém original mas limpa espaços
      complete: (results) => {
        onComplete(results.data, results.meta.fields || []);
      }
    });
  }
};

/**
 * Normalização de data ultra-robusta.
 * Retorna null se não conseguir interpretar para evitar datas repetidas (hoje).
 */
export const normalizeDate = (dateStr: any): string | null => {
  if (!dateStr) return null;
  const cleanStr = String(dateStr).trim().replace(/['"]/g, '');
  if (!cleanStr || cleanStr.toLowerCase() === 'null' || cleanStr === '0') return null;
  
  // 1. Caso seja Excel Serial Date (número)
  if (/^\d{5}$/.test(cleanStr)) {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + parseInt(cleanStr) * 86400000);
    return date.toISOString().slice(0, 10);
  }

  // 2. ISO format (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}/.test(cleanStr)) {
    return cleanStr.slice(0, 10);
  }

  // 3. BR format (DD/MM/YYYY ou DD/MM/YY)
  const matchBR = cleanStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (matchBR) {
    let [_, day, month, year] = matchBR;
    if (year.length === 2) year = '20' + year;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // 4. Fallback Date
  const d = new Date(cleanStr);
  if (!isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }

  return null;
};

/**
 * Normaliza uma categoria de despesa baseada nos sinônimos.
 */
export const normalizeCategory = (category: string | null | undefined): string => {
  if (!category) return CategoriaDespesa.OUTRAS;
  const clean = String(category).trim().toLowerCase();
  
  // Se for "RH" ou similar, mapeia para R.H.
  if (clean === 'rh' || clean.includes('recursos humanos') || clean.includes('pessoal')) {
    return CategoriaDespesa.RH;
  }

  const validCategories = Object.entries(CategoriaDespesa);
  for (const [_, value] of validCategories) {
    const normalizedValue = value.toLowerCase();
    if (normalizedValue === clean || normalizedValue.includes(clean) || clean.includes(normalizedValue)) {
      return value;
    }
  }

  return CategoriaDespesa.OUTRAS;
};

// Sinônimos baseados EXATAMENTE no seu arquivo
const SYNONYMS: Record<string, string[]> = {
  valor: ['valor', 'total', 'preço', 'preco', 'quantia', 'val', 'vlr', 'vl'],
  data_pagamento: ['data', 'data_pagamento', 'pagamento', 'dt_pagto', 'vencimento', 'date'],
  data_credito: ['data', 'data_credito', 'dt_cred', 'recebimento', 'date'],
  numero_empenho: ['num_emp', 'numero_empenho', 'empenho', 'n_empenho', 'ne'],
  descricao: ['d_empenho', 'descricao', 'descrição', 'historico', 'histórico', 'objeto'],
  credor: ['credor', 'fornecedor', 'nome', 'beneficiario', 'razao_social', 'empresa', 'favorecido'],
  categoria: ['despesa', 'categoria', 'tipo', 'grupo', 'natureza'],
  fonte: ['fonte', 'recurso', 'origem']
};

/**
 * Identifica qual coluna do CSV corresponde a qual campo do sistema.
 */
export const identifyHeaders = (headers: string[], mapping: Record<string, string>, fields: string[]): Record<string, string> => {
  const result: Record<string, string> = {};
  const lowerHeaders = headers.map(h => h.toLowerCase().trim());

  fields.forEach(field => {
    // 1. Tenta o mapeamento manual do template
    const explicit = mapping[field]?.toLowerCase().trim();
    if (explicit && lowerHeaders.includes(explicit)) {
      result[field] = headers[lowerHeaders.indexOf(explicit)];
      return;
    }

    // 2. Tenta por sinônimos automáticos
    const synonyms = SYNONYMS[field] || [];
    for (const s of synonyms) {
      if (lowerHeaders.includes(s)) {
        result[field] = headers[lowerHeaders.indexOf(s)];
        return;
      }
    }
    
    // 3. Tenta por busca parcial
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
  rawData: any[], 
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
    : ['data_pagamento', 'valor', 'credor', 'categoria', 'fonte'];
    
  const usedMapping = identifyHeaders(originalHeaders, mapping, fieldsNeeded);

  const processed = rawData.map(row => {
    const getVal = (field: string) => {
      const header = usedMapping[field];
      return header ? row[header] : '';
    };

    const valor = parseCurrency(getVal('valor'));
    const dataRaw = getVal(type === 'receitas' ? 'data_credito' : 'data_pagamento');
    const dataNormalizada = normalizeDate(dataRaw);

    // Se não tiver data ou valor, descartamos a linha
    if (!dataNormalizada || isNaN(valor) || valor <= 0) return null;

    if (type === 'receitas') {
      return {
        osc_id,
        project_id,
        data_credito: dataNormalizada,
        numero_empenho: String(getVal('numero_empenho') || ''),
        descricao: String(getVal('descricao') || 'Repasse de Recurso'),
        valor,
        fonte: FonteReceita.MUNICIPAL,
        conciliado: false,
        origem_arquivo: filename || 'Upload'
      };
    } else {
      const catInput = getVal('categoria');
      return {
        osc_id,
        project_id,
        data_pagamento: dataNormalizada,
        credor: String(getVal('credor') || 'Fornecedor'),
        valor,
        categoria: normalizeCategory(catInput) as CategoriaDespesa,
        tipo_documento: 'NF',
        numero_documento: 'S/N',
        fonte: FonteReceita.MUNICIPAL,
        status_glosa: StatusGlosa.REGULAR,
        glosa_valor: 0,
        devolucao_valor: 0,
        conciliado: false,
        origem_arquivo: filename || 'Upload'
      };
    }
  }).filter(Boolean);

  return { processed, usedMapping };
};
