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

// Re-map legacy types to Supabase types
export type OscData = Tables<'oscs'>;
export type ProjectData = Tables<'projects'>;
export type Receita = Tables<'receitas'>;
export type Despesa = Tables<'despesas'>;
export type DadosMensais = Tables<'dados_mensais'>;
export type ImportTemplate = Tables<'import_templates'>;
export type SystemSettingsTable = Tables<'system_settings'>;

/**
 * Interfaces para Formulários (Dados em String para inputs controlados)
 */
export interface ReceitaFormData {
  id?: string;
  data_credito: string;
  valor: string;
  numero_empenho: string;
  descricao: string;
  fonte: FonteReceita;
  conciliado: boolean;
}

export interface DespesaFormData {
  id?: string;
  data_pagamento: string;
  valor: string;
  credor: string;
  categoria: CategoriaDespesa;
  tipo_documento: string;
  numero_documento: string;
  fonte: FonteReceita;
  status_glosa: StatusGlosa;
  glosa_valor: string;
  devolucao_valor: string;
  conciliado: boolean;
}

export interface RendimentoFormData {
  id?: string;
  mes_ano: string;
  rendimentos_financeiros: string;
}

export type TransactionFormData = ReceitaFormData & DespesaFormData & RendimentoFormData;

/**
 * Interfaces para Importação
 */
export interface ImportPreviewItem {
  id?: string;
  osc_id: string;
  project_id: string;
  data_credito?: string;
  data_pagamento?: string;
  numero_empenho?: string;
  descricao?: string;
  valor: number | string;
  fonte: FonteReceita;
  conciliado: boolean;
  origem_arquivo: string;
  credor?: string;
  categoria?: CategoriaDespesa;
  tipo_documento?: string;
  numero_documento?: string;
  status_glosa?: StatusGlosa;
  glosa_valor?: number | string;
  devolucao_valor?: number | string;
  observacao_glosa?: string;
  _error?: boolean;
}

export interface GlosaImportPreviewItem {
  tipo: string;
  glosa: number;
  devolucao: number;
  saldo: number;
  isValid: boolean;
}

/**
 * Interface para Backup e Restauração
 */
export interface NormalizedBackupData {
  oscs?: OscData[];
  projects?: ProjectData[];
  receitas?: Receita[];
  despesas?: Despesa[];
  dados_mensais?: DadosMensais[];
  import_templates?: ImportTemplate[];
  system_settings?: any;
  version?: string;
  exported_at?: string;
}

export interface DashboardStats {
  totalReceitas: number;
  totalDespesas: number;
  saldoAtual: number;
  glosasPendentes: number;
}
