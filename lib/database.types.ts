export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      oscs: {
        Row: {
          id: string
          cnpj: string
          razao_social: string
          responsavel: string | null
          responsavel_cpf: string | null
          responsavel_tecnico: string | null
          endereco: string | null
          telefone: string | null
          email: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          cnpj: string
          razao_social: string
          responsavel?: string | null
          responsavel_cpf?: string | null
          responsavel_tecnico?: string | null
          endereco?: string | null
          telefone?: string | null
          email?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          cnpj?: string
          razao_social?: string
          responsavel?: string | null
          responsavel_cpf?: string | null
          responsavel_tecnico?: string | null
          endereco?: string | null
          telefone?: string | null
          email?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      projects: {
        Row: {
          id: string
          osc_id: string
          numero_ajuste: string
          tipo_concessao: string | null
          orgao_concessor: string | null
          gestor: string | null
          lei_autorizadora: string | null
          vigencia_inicio: string | null
          vigencia_fim: string | null
          objeto_parceria: string | null
          saldo_ano_anterior: number
          saldo_glosas_ano_anterior: number
          publicado: boolean
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          osc_id: string
          numero_ajuste: string
          tipo_concessao?: string | null
          orgao_concessor?: string | null
          gestor?: string | null
          lei_autorizadora?: string | null
          vigencia_inicio?: string | null
          vigencia_fim?: string | null
          objeto_parceria?: string | null
          saldo_ano_anterior?: number
          saldo_glosas_ano_anterior?: number
          publicado?: boolean
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          osc_id?: string
          numero_ajuste?: string
          tipo_concessao?: string | null
          orgao_concessor?: string | null
          gestor?: string | null
          lei_autorizadora?: string | null
          vigencia_inicio?: string | null
          vigencia_fim?: string | null
          objeto_parceria?: string | null
          saldo_ano_anterior?: number
          saldo_glosas_ano_anterior?: number
          publicado?: boolean
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      receitas: {
        Row: {
          id: string
          osc_id: string
          project_id: string
          data_credito: string
          numero_empenho: string | null
          descricao: string | null
          valor: number
          fonte: Database['public']['Enums']['fonte_receita']
          conciliado: boolean
          origem_arquivo: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          osc_id: string
          project_id: string
          data_credito: string
          numero_empenho?: string | null
          descricao?: string | null
          valor: number
          fonte?: Database['public']['Enums']['fonte_receita']
          conciliado?: boolean
          origem_arquivo?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          osc_id?: string
          project_id?: string
          data_credito?: string
          numero_empenho?: string | null
          descricao?: string | null
          valor?: number
          fonte?: Database['public']['Enums']['fonte_receita']
          conciliado?: boolean
          origem_arquivo?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      despesas: {
        Row: {
          id: string
          osc_id: string
          project_id: string
          data_pagamento: string
          tipo_documento: string | null
          numero_documento: string | null
          credor: string
          valor: number
          fonte: Database['public']['Enums']['fonte_receita']
          categoria: Database['public']['Enums']['categoria_despesa']
          status_glosa: Database['public']['Enums']['status_glosa']
          glosa_tipo: string | null
          glosa_valor: number
          devolucao_valor: number
          observacao_glosa: string | null
          conciliado: boolean
          origem_arquivo: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          osc_id: string
          project_id: string
          data_pagamento: string
          tipo_documento?: string | null
          numero_documento?: string | null
          credor: string
          valor: number
          fonte?: Database['public']['Enums']['fonte_receita']
          categoria?: Database['public']['Enums']['categoria_despesa']
          status_glosa?: Database['public']['Enums']['status_glosa']
          glosa_tipo?: string | null
          glosa_valor?: number
          devolucao_valor?: number
          observacao_glosa?: string | null
          conciliado?: boolean
          origem_arquivo?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          osc_id?: string
          project_id?: string
          data_pagamento?: string
          tipo_documento?: string | null
          numero_documento?: string | null
          credor?: string
          valor?: number
          fonte?: Database['public']['Enums']['fonte_receita']
          categoria?: Database['public']['Enums']['categoria_despesa']
          status_glosa?: Database['public']['Enums']['status_glosa']
          glosa_tipo?: string | null
          glosa_valor?: number
          devolucao_valor?: number
          observacao_glosa?: string | null
          conciliado?: boolean
          origem_arquivo?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      dados_mensais: {
        Row: {
          id: string
          osc_id: string
          project_id: string
          mes_ano: string
          rendimentos_financeiros: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          osc_id: string
          project_id: string
          mes_ano: string
          rendimentos_financeiros?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          osc_id?: string
          project_id?: string
          mes_ano?: string
          rendimentos_financeiros?: number
          created_at?: string
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          email: string
          nome: string
          role: Database['public']['Enums']['user_role']
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          nome: string
          role?: Database['public']['Enums']['user_role']
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          nome?: string
          role?: Database['public']['Enums']['user_role']
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      system_settings: {
        Row: {
          id: string
          municipio_nome: string
          municipio_cnpj: string
          municipio_uf: string
          municipio_endereco: string | null
          municipio_brasao_url: string | null
          admin_nome: string | null
          admin_cargo: string | null
          admin_email: string | null
          admin_departamento: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          municipio_nome: string
          municipio_cnpj: string
          municipio_uf: string
          municipio_endereco?: string | null
          municipio_brasao_url?: string | null
          admin_nome?: string | null
          admin_cargo?: string | null
          admin_email?: string | null
          admin_departamento?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          municipio_nome?: string
          municipio_cnpj?: string
          municipio_uf?: string
          municipio_endereco?: string | null
          municipio_brasao_url?: string | null
          admin_nome?: string | null
          admin_cargo?: string | null
          admin_email?: string | null
          admin_departamento?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      import_templates: {
        Row: {
          id: string
          name: string
          type: string
          mapping: Json
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          name: string
          type: string
          mapping: Json
          created_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          type?: string
          mapping?: Json
          created_at?: string
          created_by?: string | null
        }
      }
    }
    Views: {
      v_project_summary: {
        Row: {
          id: string
          numero_ajuste: string
          osc_id: string
          osc_nome: string
          objeto_parceria: string | null
          vigencia_inicio: string | null
          vigencia_fim: string | null
          saldo_ano_anterior: number
          publicado: boolean
          total_receitas: number
          total_despesas: number
          total_rendimentos: number
          total_devolucoes: number
          saldo_atual: number
        }
      }
      v_glosas_pendentes: {
        Row: {
          id: string
          osc_id: string
          project_id: string
          data_pagamento: string
          credor: string
          valor: number
          glosa_valor: number
          status_glosa: string
          numero_ajuste: string
          osc_nome: string
        }
      }
    }
    Enums: {
      fonte_receita: 'Municipal' | 'Estadual' | 'Federal' | 'Recurso Próprio (Compensação)'
      categoria_despesa: 
        | 'Bens e Materiais Permanentes'
        | 'Combustível'
        | 'Despesas Financeiras e Bancárias'
        | 'Gêneros Alimentícios'
        | 'Locação de Imóveis'
        | 'Locações Diversas'
        | 'Material Médico e Hospitalar'
        | 'Medicamentos'
        | 'Obras'
        | 'Outras Despesas'
        | 'Outros Materiais de Consumo'
        | 'Outros Serviços de Terceiros'
        | 'R.H.'
        | 'Serviços Médicos'
        | 'Utilidades Públicas'
      status_glosa:
        | 'Regular'
        | 'Glosada - Pendente'
        | 'Glosada - Devolvida ao Erário'
        | 'Glosada - Compensada com Recurso Próprio'
        | 'Glosada - Justificativa Aceita'
      user_role: 'admin' | 'gestor' | 'visualizador'
    }
  }
}

// Helper types
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]
export type InsertTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']
