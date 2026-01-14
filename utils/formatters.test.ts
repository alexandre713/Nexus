
import { describe, it, expect } from 'vitest';
import { formatCurrency, parseCurrency, formatDate, validateCNPJ, validateCPF } from './formatters';

describe('Formatters Utility', () => {
  describe('formatCurrency', () => {
    it('should format numbers to BRL currency string', () => {
      // Use non-breaking space \u00A0 which is often used by Intl.NumberFormat
      const result = formatCurrency(1234.56).replace(/\u00A0/g, ' ');
      expect(result).toContain('R$');
      expect(result).toContain('1.234,56');
    });

    it('should return R$ 0,00 for zero', () => {
      const result = formatCurrency(0).replace(/\u00A0/g, ' ');
      expect(result).toContain('0,00');
    });
  });

  describe('parseCurrency', () => {
    it('should parse BRL string to number', () => {
      expect(parseCurrency('R$ 1.234,56')).toBe(1234.56);
    });

    it('should parse simple decimal strings', () => {
      expect(parseCurrency('1234,56')).toBe(1234.56);
      expect(parseCurrency('1234.56')).toBe(1234.56);
    });

    it('should return 0 for invalid inputs', () => {
      expect(parseCurrency(null)).toBe(0);
      expect(parseCurrency(undefined)).toBe(0);
      expect(parseCurrency('abc')).toBe(0);
    });
  });

  describe('formatDate', () => {
    it('should format ISO date to BR date string', () => {
      expect(formatDate('2023-12-25')).toBe('25/12/2023');
    });

    it('should return the input if date is invalid', () => {
      expect(formatDate('invalid-date')).toBe('invalid-date');
    });
  });

  describe('validateCNPJ', () => {
    it('should validate correctly formatted valid CNPJ', () => {
      expect(validateCNPJ('11.444.777/0001-61')).toBe(true);
    });

    it('should return false for invalid CNPJ', () => {
      expect(validateCNPJ('00.000.000/0000-00')).toBe(false);
      expect(validateCNPJ('11.111.111/1111-11')).toBe(false);
      expect(validateCNPJ('123')).toBe(false);
    });
  });

  describe('validateCPF', () => {
    it('should validate correctly formatted valid CPF', () => {
      // Example valid CPF
      expect(validateCPF('123.456.789-09')).toBe(true);
    });

    it('should return false for invalid CPF', () => {
      expect(validateCPF('000.000.000-00')).toBe(false);
      expect(validateCPF('123')).toBe(false);
    });
  });
});
