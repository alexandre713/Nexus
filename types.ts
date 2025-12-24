import type { Tables } from './lib/database.types';

export enum FonteReceita {
  MUNICIPAL = 'Municipal',
  ESTADUAL = 'Estadual',
  FEDERAL = 'Federal',
  RECURSO_PROPRIO = 'Recurso Próprio (Compensação)'
}

export enum CategoriaDespesa {
  BENS_PERMANENTES = 'Bens e Materiais Permanentes',
  COMBUSTIVEL = 'Combustível',
  FINANCEIRAS = 'Despesas Financeiras e Bancárias',
  ALIMENTICIOS = 'Gêneros Alimentícios',
  LOCACAO_IMOVEIS = 'Locação de Imóveis',
  LOCACOES_DIVERSAS = 'Locações Diversas',
  MATERIAL_MEDICO = 'Material Médico e Hospitalar',
  MEDICAMENTOS = 'Medicamentos',
  OBRAS = 'Obras',
  OUTRAS = 'Outras Despesas',
  MAT_CONSUMO = 'Outros Materiais de Consumo',
  TERCEIROS = 'Outros Serviços de Terceiros',
  RH = 'R.H.',
  SERV_MEDICOS = 'Serviços Médicos',
  UTILIDADES = 'Utilidades Públicas'
}

export enum StatusGlosa {
  REGULAR = 'Regular',
  GLOSADA_PENDENTE = 'Glosada - Pendente',
  GLOSADA_DEVOLVIDA = 'Glosada - Devolvida ao Erário',
  GLOSADA_COMPENSADA_RP = 'Glosada - Compensada com Recurso Próprio',
  GLOSADA_JUSTIFICADA = 'Glosada - Justificativa Aceita'
}

// Re-map legacy types to Supabase types to minimize broken imports
export type OscData = Tables<'oscs'>;
export type ProjectData = Tables<'projects'>;
export type Receita = Tables<'receitas'>;
export type Despesa = Tables<'despesas'>;
export type DadosMensais = Tables<'dados_mensais'>;
export type ImportTemplate = Tables<'import_templates'>;
export type SystemSettings = Tables<'system_settings'>;

export interface DashboardStats {
  totalReceitas: number;
  totalDespesas: number;
  saldoAtual: number;
  glosasPendentes: number;
}
