
import { useMemo } from 'react';
import { Despesa, ProjectData, Receita } from '../types';

export interface Anomaly {
  id: string;
  type: 'OUTLIER' | 'WEEKEND' | 'DUPLICATE';
  severity: 'high' | 'medium' | 'low';
  message: string;
  project_id?: string;
  project_name?: string;
}

export interface FinancialProjection {
  averageBurnRate: number;
  monthsRunway: number;
  projectedBalanceEnd: number;
  status: 'critical' | 'warning' | 'healthy' | 'surplus';
}

/**
 * Calcula a projeção financeira baseada no histórico de despesas e saldo atual.
 * Utiliza o campo vigencia_fim para determinar o fôlego necessário.
 */
export const calculateFinancialProjection = (
  project: ProjectData, 
  despesas: Despesa[], 
  currentBalance: number
): FinancialProjection | null => {
    if (!project || despesas.length < 2) return null;

    // Agrupa despesas por mês para calcular o burn rate médio
    const expensesByMonth: Record<string, number> = {};
    despesas.forEach(d => {
      if (!d.data_pagamento || typeof d.data_pagamento !== 'string') return;
      // Garante que a data tem formato suficiente para o substring
      const dateStr = d.data_pagamento.length >= 7 ? d.data_pagamento : new Date().toISOString().slice(0, 10);
      const month = dateStr.substring(0, 7);
      expensesByMonth[month] = (expensesByMonth[month] || 0) + d.valor;
    });

    const monthsValues = Object.values(expensesByMonth);
    const averageBurnRate = monthsValues.reduce((a, b) => a + b, 0) / (monthsValues.length || 1);
    
    if (averageBurnRate <= 0) return null;

    const monthsRunway = currentBalance / averageBurnRate;
    
    // Calcula meses restantes até o fim da vigência usando o novo campo do Supabase
    let monthsRemaining = 0;
    if (project.vigencia_fim) {
        const today = new Date();
        const end = new Date(project.vigencia_fim);
        if (!isNaN(end.getTime())) {
          // Diferença em meses (aproximada)
          monthsRemaining = (end.getFullYear() - today.getFullYear()) * 12 + (end.getMonth() - today.getMonth());
          monthsRemaining = Math.max(0, monthsRemaining);
        }
    }

    let status: FinancialProjection['status'] = 'healthy';
    
    // Se o fôlego (runway) for menor que os meses restantes, o status é de alerta/crítico
    if (monthsRunway < 1 || (monthsRemaining > 0 && monthsRunway < monthsRemaining)) {
        status = monthsRunway < (monthsRemaining / 2) ? 'critical' : 'warning';
    } else if (monthsRunway > 24) {
        status = 'surplus';
    }

    return {
      averageBurnRate,
      monthsRunway,
      // Projeção do saldo ao chegar no final do termo de parceria
      projectedBalanceEnd: currentBalance - (averageBurnRate * monthsRemaining),
      status
    };
};

/**
 * Detecta anomalias em uma lista de despesas (Pagamentos em finais de semana, glosas excessivas, etc)
 */
export const detectAnomaliesInList = (despesas: Despesa[], project_id?: string, project_name?: string): Anomaly[] => {
    const list: Anomaly[] = [];
    
    despesas.forEach(d => {
      if (!d.data_pagamento || typeof d.data_pagamento !== 'string') return;
      
      // 1. Detectar pagamentos em fins de semana
      try {
        const date = new Date(d.data_pagamento + 'T12:00:00');
        if (!isNaN(date.getTime())) {
          const day = date.getDay();
          if (day === 0 || day === 6) {
            list.push({
              id: d.id,
              type: 'WEEKEND',
              severity: 'medium',
              message: `Pagamento realizado em um ${day === 0 ? 'Domingo' : 'Sábado'} por ${d.credor}.`,
              project_id,
              project_name
            });
          }
        }
      } catch (e) {}
      
      // 2. Detectar glosas desproporcionais (mais de 50% do valor da nota)
      if (d.status_glosa !== 'Regular' && d.glosa_valor > (d.valor * 0.5)) {
        list.push({
          id: d.id,
          type: 'OUTLIER',
          severity: 'high',
          message: `Glosa de alto impacto (${((d.glosa_valor/d.valor)*100).toFixed(0)}%) detectada para ${d.credor}.`,
          project_id,
          project_name
        });
      }

      // 3. Detectar falta de numeração de documento
      if (!d.numero_documento || d.numero_documento === 'S/N' || String(d.numero_documento).trim() === '') {
        list.push({
          id: d.id,
          type: 'OUTLIER',
          severity: 'low',
          message: `Despesa sem número de documento para ${d.credor}.`,
          project_id,
          project_name
        });
      }
    });
    
    return list;
};

/**
 * Hook customizado para facilitar o uso do analytics em componentes
 */
export const useAnalytics = (
  project: ProjectData | null, 
  receitas: Receita[], 
  despesas: Despesa[], 
  currentBalance: number
) => {
  return useMemo(() => {
    if (!project) return { projection: null, anomalies: [] as Anomaly[] };
    
    const projection = calculateFinancialProjection(project, despesas, currentBalance);
    const anomalies = detectAnomaliesInList(despesas, project.id, `Ajuste ${project.numero_ajuste}`);
    
    return { projection, anomalies };
  }, [project, receitas, despesas, currentBalance]);
};
