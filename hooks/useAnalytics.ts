import { useMemo } from 'react';
import { Despesa, ProjectData, Receita } from '../types';
import { roundFinancial, formatDate } from '../utils/formatters';

export interface Anomaly {
  id: string;
  type: 'OUTLIER' | 'WEEKEND' | 'DUPLICATE' | 'OUT_OF_VIGENCY';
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

export const calculateFinancialProjection = (
  project: ProjectData, 
  despesas: Despesa[], 
  currentBalance: number
): FinancialProjection | null => {
    if (!project || despesas.length === 0) return null;

    const expensesByMonth: Record<string, number> = {};
    despesas.forEach(d => {
      if (!d.data_pagamento) return;
      const month = d.data_pagamento.substring(0, 7);
      expensesByMonth[month] = roundFinancial((expensesByMonth[month] || 0) + d.valor);
    });

    const monthsValues = Object.values(expensesByMonth);
    const averageBurnRate = roundFinancial(monthsValues.reduce((a, b) => a + b, 0) / (monthsValues.length || 1));
    
    if (averageBurnRate <= 0) return {
      averageBurnRate: 0,
      monthsRunway: 999,
      projectedBalanceEnd: currentBalance,
      status: 'surplus'
    };

    const monthsRunway = roundFinancial(currentBalance / averageBurnRate);
    
    let monthsRemaining = 0;
    if (project.vigencia_fim) {
        const today = new Date();
        const end = new Date(project.vigencia_fim + 'T23:59:59');
        if (!isNaN(end.getTime())) {
          monthsRemaining = (end.getFullYear() - today.getFullYear()) * 12 + (end.getMonth() - today.getMonth());
          monthsRemaining = Math.max(0, monthsRemaining);
        }
    }

    let status: FinancialProjection['status'] = 'healthy';
    
    if (currentBalance < 0) {
      status = 'critical';
    } else if (monthsRunway < 2 || (monthsRemaining > 1 && monthsRunway < monthsRemaining)) {
      status = monthsRunway < (monthsRemaining * 0.5) ? 'critical' : 'warning';
    } else if (monthsRunway > 36) {
      status = 'surplus';
    }

    return {
      averageBurnRate,
      monthsRunway,
      projectedBalanceEnd: roundFinancial(currentBalance - (averageBurnRate * monthsRemaining)),
      status
    };
};

export const detectAnomaliesInList = (despesas: Despesa[], project: ProjectData | null): Anomaly[] => {
    const list: Anomaly[] = [];
    if (!project) return list;

    const vigenciaFimStr = project.vigencia_fim;
    const vigenciaFim = vigenciaFimStr ? new Date(vigenciaFimStr + 'T23:59:59') : null;
    
    despesas.forEach(d => {
      if (!d.data_pagamento) return;
      
      const paymentDate = new Date(d.data_pagamento + 'T12:00:00');

      // 1. Verificação de Fim de Semana
      if (!isNaN(paymentDate.getTime())) {
        const day = paymentDate.getDay();
        if (day === 0 || day === 6) {
          list.push({
            id: d.id,
            type: 'WEEKEND',
            severity: 'medium',
            message: `Pagamento em ${day === 0 ? 'Domingo' : 'Sábado'} (${d.credor}).`,
            project_id: project.id,
            project_name: `Ajuste ${project.numero_ajuste}`
          });
        }

        // 2. Verificação de Vigência (Pagamento fora do prazo do termo)
        if (vigenciaFim && paymentDate > vigenciaFim) {
          list.push({
            id: d.id,
            type: 'OUT_OF_VIGENCY',
            severity: 'high',
            message: `Pagamento realizado APÓS o fim da vigência (${formatDate(d.data_pagamento)}).`,
            project_id: project.id,
            project_name: `Ajuste ${project.numero_ajuste}`
          });
        }
      }
      
      // 3. Glosas Críticas - CORRIGIDO com null check
      if (d.status_glosa !== 'Regular' && (d.glosa_valor || 0) > ((d.valor || 0) * 0.5)) {
        list.push({
          id: d.id,
          type: 'OUTLIER',
          severity: 'high',
          message: `Glosa crítica (>50% do valor) para ${d.credor}.`,
          project_id: project.id,
          project_name: `Ajuste ${project.numero_ajuste}`
        });
      }

      // 4. Ausência de Documento
      if (!d.numero_documento || d.numero_documento === 'S/N' || String(d.numero_documento).trim() === '') {
        list.push({
          id: d.id,
          type: 'OUTLIER',
          severity: 'low',
          message: `Ausência de numeração de documento para ${d.credor}.`,
          project_id: project.id,
          project_name: `Ajuste ${project.numero_ajuste}`
        });
      }
    });
    
    return list;
};

export const useAnalytics = (
  project: ProjectData | null, 
  receitas: Receita[], 
  despesas: Despesa[], 
  currentBalance: number
) => {
  return useMemo(() => {
    if (!project) return { projection: null, anomalies: [] as Anomaly[] };
    
    const projection = calculateFinancialProjection(project, despesas, currentBalance);
    const anomalies = detectAnomaliesInList(despesas, project);
    
    return { projection, anomalies };
  }, [project, receitas, despesas, currentBalance]);
};