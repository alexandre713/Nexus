
import { describe, it, expect } from 'vitest';
import { normalizeDate, normalizeCategory, identifyHeaders } from './csvHelper';
import { CategoriaDespesa } from '../types';

describe('CSV Helper Utility', () => {
  describe('normalizeDate', () => {
    it('should normalize DD/MM/YYYY to YYYY-MM-DD', () => {
      expect(normalizeDate('25/12/2023')).toBe('2023-12-25');
    });

    it('should handle dates with dashes', () => {
      expect(normalizeDate('25-12-2023')).toBe('2023-12-25');
    });

    it('should handle Excel serial numbers (approximate)', () => {
      // 45285 is 2023-12-25 in Excel epoch
      expect(normalizeDate('45285')).toBe('2023-12-25');
    });

    it('should return null for empty or invalid dates', () => {
      expect(normalizeDate('')).toBeNull();
      expect(normalizeDate('0')).toBeNull();
      expect(normalizeDate('null')).toBeNull();
    });
  });

  describe('normalizeCategory', () => {
    it('should map RH synonyms to RH category', () => {
      expect(normalizeCategory('RH')).toBe(CategoriaDespesa.RH);
      expect(normalizeCategory('Recursos Humanos')).toBe(CategoriaDespesa.RH);
      expect(normalizeCategory('Pessoal')).toBe(CategoriaDespesa.RH);
    });

    it('should return OUTRAS for unknown categories', () => {
      expect(normalizeCategory('Unknown Category')).toBe(CategoriaDespesa.OUTRAS);
      expect(normalizeCategory(null)).toBe(CategoriaDespesa.OUTRAS);
    });
  });

  describe('identifyHeaders', () => {
    it('should match headers with synonyms', () => {
      const headers = ['Data Pgto', 'Vlr Total', 'Favorecido'];
      const mapping = {};
      const fields = ['data_pagamento', 'valor', 'credor'];
      
      const result = identifyHeaders(headers, mapping, fields);
      
      expect(result['data_pagamento']).toBe('Data Pgto');
      expect(result['valor']).toBe('Vlr Total');
      expect(result['credor']).toBe('Favorecido');
    });

    it('should prioritize explicit mapping', () => {
      const headers = ['MinhaColunaData', 'Valor'];
      const mapping = { 'data_pagamento': 'MinhaColunaData' };
      const fields = ['data_pagamento'];
      
      const result = identifyHeaders(headers, mapping, fields);
      expect(result['data_pagamento']).toBe('MinhaColunaData');
    });
  });
});
