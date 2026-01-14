
import { describe, it, expect } from 'vitest';
import { calculateFinancialProjection, detectAnomaliesInList } from './useAnalytics';
import { CategoriaDespesa, FonteReceita, StatusGlosa } from '../types';

describe('Analytics Hooks/Logic', () => {
  const mockProject = {
    id: 'p1',
    osc_id: 'osc1',
    numero_ajuste: '001/2024',
    saldo_ano_anterior: 10000,
    vigencia_fim: '2025-12-31',
    publicado: true,
    created_at: '',
    updated_at: '',
    tipo_concessao: 'Fomento',
    orgao_concessor: 'Prefeitura',
    gestor: 'João',
    lei_autorizadora: '123',
    vigencia_inicio: '2024-01-01',
    objeto_parceria: 'Teste',
    saldo_glosas_ano_anterior: 0,
    created_by: null
  };

  describe('calculateFinancialProjection', () => {
    it('should calculate correct runway and burn rate', () => {
      const despesas = [
        { id: '1', valor: 2000, data_pagamento: '2024-01-10', status_glosa: StatusGlosa.REGULAR },
        { id: '2', valor: 2000, data_pagamento: '2024-02-15', status_glosa: StatusGlosa.REGULAR },
      ] as any;

      const projection = calculateFinancialProjection(mockProject, despesas, 6000);
      
      expect(projection).not.toBeNull();
      if (projection) {
        expect(projection.averageBurnRate).toBe(2000);
        expect(projection.monthsRunway).toBe(3);
        expect(projection.status).toBe('critical'); // Since monthsRunway (3) < remaining months (~20+)
      }
    });

    it('should return null if not enough data', () => {
      expect(calculateFinancialProjection(mockProject, [], 1000)).toBeNull();
    });
  });

  describe('detectAnomaliesInList', () => {
    it('should detect WEEKEND payments', () => {
      const despesas = [
        { 
          id: '1', 
          data_pagamento: '2024-03-10', // This was a Sunday
          credor: 'Empresa X', 
          valor: 100, 
          status_glosa: StatusGlosa.REGULAR 
        }
      ] as any;

      // Fixed: detectAnomaliesInList expects 2 arguments
      const anomalies = detectAnomaliesInList(despesas, mockProject);
      expect(anomalies.some(a => a.type === 'WEEKEND')).toBe(true);
    });

    it('should detect high severity GLOSA', () => {
      const despesas = [
        { 
          id: '2', 
          data_pagamento: '2024-03-11', 
          credor: 'Empresa Y', 
          valor: 1000, 
          status_glosa: StatusGlosa.GLOSADA_PENDENTE,
          glosa_valor: 600 // > 50%
        }
      ] as any;

      // Fixed: detectAnomaliesInList expects 2 arguments
      const anomalies = detectAnomaliesInList(despesas, mockProject);
      expect(anomalies.some(a => a.type === 'OUTLIER' && a.severity === 'high')).toBe(true);
    });
  });
});
