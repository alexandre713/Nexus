import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  BorderStyle, 
  AlignmentType, 
  VerticalAlign,
  ImageRun,
  PageOrientation,
  Header,
  Footer,
  ShadingType,
  PageNumber,
  HeightRule
} from "docx";
import { formatCurrency, formatDate, formatCNPJ } from "./formatters";
import { OscData, ProjectData } from "../types";
import { SystemSettings } from "../context/AppContext";

/**
 * --- INTERFACES DE DADOS E VALIDAÇÃO ---
 */

export interface CategorizedExpense {
  label: string;
  valorPago: number;
}

/**
 * Interface que representa os dados consolidados para o relatório RP-10.
 * Segue a nomenclatura e estrutura exigida pelo Tribunal de Contas (TCESP).
 */
export interface RP10Data {
  saldoAnterior: number;
  repasses: any[];
  totalRepasses: number;
  totalRendimentos: number;
  outrasReceitas?: number;
  totalRecursosPublicos: number;
  categorizedExpenses: CategorizedExpense[];
  totalDespesasPagas: number;
  recursoPublicoNaoAplicado: number;
  totalDevolvido: number;
  saldoFinal: number;
}

/**
 * Resultado da validação de pré-geração.
 */
export interface RP10ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * --- CONSTANTES DE ESTILO ---
 */

const FONT_FAMILY = "Arial";
const COLOR_PRIMARY = "1E3A5F";    // Azul Marinho Institucional
const COLOR_GRAY_DARK = "374151";  // Slate 700
const COLOR_GRAY_LIGHT = "F3F4F6"; // Slate 100
const COLOR_BORDER = "D1D5DB";     // Slate 300
const COLOR_SUCCESS = "059669";    // Emerald 600
const COLOR_DANGER = "DC2626";     // Red 600

/**
 * --- FUNÇÕES DE VALIDAÇÃO ---
 */

/**
 * Valida se o objeto de dados RP-10 possui integridade matemática e campos obrigatórios.
 * @param data Dados consolidados do relatório
 * @param osc Informações da Organização
 * @param settings Configurações do sistema (Município)
 * @returns RP10ValidationResult
 */
export function validateRP10Data(
  data: RP10Data, 
  osc: OscData, 
  settings: SystemSettings | null
): RP10ValidationResult {
  const result: RP10ValidationResult = { isValid: true, errors: [], warnings: [] };

  // 1. Verificação de Dados Cadastrais
  if (!osc.razao_social || !osc.cnpj) {
    result.errors.push("Dados da OSC (Razão Social ou CNPJ) não identificados.");
  }
  if (!settings?.municipio?.nome) {
    result.warnings.push("Dados do Município (Órgão Concessor) não configurados.");
  }

  // 2. Verificação de Sanidade Numérica
  const numericFields = [
    data.saldoAnterior, data.totalRepasses, data.totalRendimentos, 
    data.totalRecursosPublicos, data.totalDespesasPagas, data.saldoFinal
  ];
  
  if (numericFields.some(val => isNaN(val) || !isFinite(val))) {
    result.errors.push("O relatório contém valores financeiros corrompidos (NaN/Infinity).");
  }

  // 3. Verificação de Consistência TCESP (A+B+C = E)
  const sumABC = data.saldoAnterior + data.totalRepasses + data.totalRendimentos;
  if (Math.abs(sumABC - data.totalRecursosPublicos) > 0.05) {
    result.warnings.push("Divergência matemática detectada: A soma de A, B e C não confere com o Total E.");
  }

  // 4. Verificação de Categorias
  const sumCategorized = data.categorizedExpenses.reduce((acc, curr) => acc + curr.valorPago, 0);
  if (Math.abs(sumCategorized - data.totalDespesasPagas) > 0.05) {
    result.warnings.push("A soma das despesas categorizadas difere do Total Geral das Despesas.");
  }

  result.isValid = result.errors.length === 0;
  return result;
}

/**
 * --- AUXILIARES DE CONSTRUÇÃO DOCX ---
 */

/**
 * Cria uma célula de tabela com estilização financeira padrão.
 */
function createFinanceCell(
  text: string, 
  bold = false, 
  align = AlignmentType.LEFT, 
  fill = "FFFFFF", 
  size = 18, 
  color = "000000"
) {
  return new TableCell({
    shading: { fill, type: ShadingType.CLEAR },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 100, bottom: 100, left: 120, right: 120 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      left: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      right: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
    },
    children: [
      new Paragraph({
        children: [new TextRun({ text: text || "-", bold, font: FONT_FAMILY, size, color })],
        alignment: align,
      })
    ],
  });
}

/**
 * Cria o cabeçalho institucional com Brasão e Títulos.
 */
function createHeaderSection(settings: SystemSettings | null, year: number, brasaoBuffer: ArrayBuffer | null) {
  return new Header({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.NONE },
          left: { style: BorderStyle.NONE },
          right: { style: BorderStyle.NONE },
          bottom: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
        },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 15, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                children: brasaoBuffer ? [
                  new Paragraph({
                    children: [new ImageRun({ data: brasaoBuffer, transformation: { width: 45, height: 45 } })],
                  }),
                ] : [],
              }),
              new TableCell({
                width: { size: 65, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({ text: settings?.municipio?.nome?.toUpperCase() || "ÓRGÃO PÚBLICO CONCESSOR", bold: true, font: FONT_FAMILY, size: 18 }),
                      new TextRun({ text: `\n${settings?.admin?.departamento || "Secretaria Responsável"}`, font: FONT_FAMILY, size: 16, break: 1, color: COLOR_GRAY_DARK }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 20, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: "ANEXO RP-10", bold: true, font: FONT_FAMILY, size: 16, color: COLOR_PRIMARY }),
                      new TextRun({ text: `\nExercício ${year}`, font: FONT_FAMILY, size: 16, break: 1 }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/**
 * Cria o rodapé com CNPJ da OSC e Paginação Automática.
 */
function createFooterSection(osc: OscData) {
  return new Footer({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { top: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE } },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                children: [
                  new Paragraph({
                    spacing: { before: 100 },
                    children: [
                      new TextRun({ text: `OSC: ${osc.razao_social} | CNPJ: ${osc.cnpj ? formatCNPJ(osc.cnpj) : "---"}`, font: FONT_FAMILY, size: 14, color: "6B7280" }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    spacing: { before: 100 },
                    children: [
                      new TextRun({ text: "Página ", font: FONT_FAMILY, size: 14, color: "6B7280" }),
                      new TextRun({ children: [PageNumber.CURRENT], font: FONT_FAMILY, size: 14, color: "6B7280" }),
                      new TextRun({ text: " de ", font: FONT_FAMILY, size: 14, color: "6B7280" }),
                      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT_FAMILY, size: 14, color: "6B7280" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/**
 * --- FUNÇÃO PRINCIPAL DE GERAÇÃO ---
 */

/**
 * Orquestra a geração completa do arquivo Word para o Relatório RP-10.
 * Realiza validações de segurança, busca de ativos externos e montagem de tabelas AUDESP.
 */
export async function generateRP10Docx(
  data: RP10Data,
  settings: SystemSettings | null,
  osc: OscData,
  project: ProjectData | null,
  year: number,
  fonte: string
): Promise<Blob> {
  try {
    // 1. Validação Antecipada
    const validation = validateRP10Data(data, osc, settings);
    if (!validation.isValid) {
      throw new Error(`Falha na validação dos dados: ${validation.errors.join(". ")}`);
    }

    // 2. Carregamento Seguro do Brasão (com Timeout e Try/Catch)
    let brasaoBuffer: ArrayBuffer | null = null;
    if (settings?.municipio?.brasaoUrl) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const resp = await fetch(settings.municipio.brasaoUrl, { signal: controller.signal });
        if (resp.ok) brasaoBuffer = await resp.arrayBuffer();
        clearTimeout(timeoutId);
      } catch (e) {
        console.warn("Gerador RP10: Não foi possível carregar a imagem do brasão (usando fallback de texto).");
      }
    }

    // 3. Construção do Documento
    const doc = new Document({
      title: `Relatório RP-10 - ${osc.razao_social}`,
      creator: "Nexos Intelligence System",
      description: "Demonstrativo Integral de Receitas e Despesas (MROSC)",
      sections: [{
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 }, // 2.0 cm margens padrão
            size: { orientation: PageOrientation.PORTRAIT },
          },
        },
        headers: { default: createHeaderSection(settings, year, brasaoBuffer) },
        footers: { default: createFooterSection(osc) },
        children: [
          // TÍTULO CENTRAL
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 400, after: 600 },
            children: [
              new TextRun({ text: "DEMONSTRATIVO INTEGRAL DAS RECEITAS E DESPESAS", bold: true, font: FONT_FAMILY, size: 28, underline: {} }),
              new TextRun({ text: "\nTERCEIRO SETOR - REPASSES PÚBLICOS", bold: true, font: FONT_FAMILY, size: 24, break: 1 }),
            ],
          }),

          // IDENTIFICAÇÃO DO AJUSTE
          new Paragraph({ 
            alignment: AlignmentType.CENTER, 
            spacing: { before: 200, after: 200 }, 
            children: [new TextRun({ text: "IDENTIFICAÇÃO DO AJUSTE", bold: true, font: FONT_FAMILY, size: 18, color: COLOR_PRIMARY })] 
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              ["Órgão Público Concessor", settings?.municipio?.nome],
              ["CNPJ do Órgão Concessor", settings?.municipio?.cnpj],
              ["Organização Social (OSC)", osc.razao_social],
              ["CNPJ da Organização", osc.cnpj],
              ["Nº do Termo / Ajuste", project?.numero_ajuste],
              ["Objeto da Parceria", project?.objeto_parceria],
              ["Origem dos Recursos", (fonte || "Múltipla").toUpperCase()],
            ].map(([label, value]) => new TableRow({
              children: [
                createFinanceCell(label || "", true, undefined, COLOR_GRAY_LIGHT, 18, COLOR_GRAY_DARK),
                createFinanceCell(value || "Não informado", false, undefined, "FFFFFF", 18),
              ]
            }))
          }),

          // TABELA DE REPASSES RECEBIDOS
          new Paragraph({ 
            spacing: { before: 600, after: 200 }, 
            children: [new TextRun({ text: "REPASSES RECEBIDOS NO EXERCÍCIO", bold: true, font: FONT_FAMILY, size: 18 })] 
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  createFinanceCell("DATA CRÉDITO", true, AlignmentType.CENTER, COLOR_GRAY_LIGHT, 16, COLOR_GRAY_DARK),
                  createFinanceCell("Nº EMPENHO / DOCUMENTO", true, AlignmentType.CENTER, COLOR_GRAY_LIGHT, 16, COLOR_GRAY_DARK),
                  createFinanceCell("VALOR LÍQUIDO (R$)", true, AlignmentType.RIGHT, COLOR_GRAY_LIGHT, 16, COLOR_GRAY_DARK),
                ]
              }),
              ...(data.repasses.length > 0 ? data.repasses.map(r => new TableRow({
                children: [
                  createFinanceCell(formatDate(r.data_credito), false, AlignmentType.CENTER, "FFFFFF", 16),
                  createFinanceCell(r.numero_empenho || "-", false, AlignmentType.CENTER, "FFFFFF", 16),
                  createFinanceCell(formatCurrency(r.valor), false, AlignmentType.RIGHT, "FFFFFF", 16),
                ]
              })) : [
                new TableRow({ 
                  children: [
                    new TableCell({ 
                      columnSpan: 3, 
                      children: [new Paragraph({ text: "Nenhum repasse registrado no período.", alignment: AlignmentType.CENTER, spacing: { before: 200, after: 200 } })] 
                    })
                  ] 
                })
              ])
            ]
          }),

          // RESUMO DE RECURSOS DISPONÍVEIS
          new Paragraph({ 
            spacing: { before: 600, after: 200 }, 
            children: [new TextRun({ text: "DEMONSTRATIVO DE RECURSOS DISPONÍVEIS", bold: true, font: FONT_FAMILY, size: 18 })] 
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [createFinanceCell("(A) Saldo do Período Anterior", false), createFinanceCell(formatCurrency(data.saldoAnterior), false, AlignmentType.RIGHT)] }),
              new TableRow({ children: [createFinanceCell("(B) Repasses Recebidos no Exercício", false), createFinanceCell(formatCurrency(data.totalRepasses), false, AlignmentType.RIGHT)] }),
              new TableRow({ children: [createFinanceCell("(C) Rendimentos de Aplicação Financeira", false), createFinanceCell(formatCurrency(data.totalRendimentos), false, AlignmentType.RIGHT)] }),
              new TableRow({ children: [createFinanceCell("(E) TOTAL DE RECURSOS (A+B+C)", true, undefined, COLOR_GRAY_LIGHT, 18), createFinanceCell(formatCurrency(data.totalRecursosPublicos), true, AlignmentType.RIGHT, COLOR_GRAY_LIGHT, 18)] }),
            ]
          }),

          // CATEGORIAS DE DESPESA (TCESP)
          new Paragraph({ 
            spacing: { before: 600, after: 200 }, 
            children: [new TextRun({ text: "DESPESAS POR CATEGORIA (TCESP / AUDESP)", bold: true, font: FONT_FAMILY, size: 18 })] 
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              ...data.categorizedExpenses.map(c => new TableRow({
                children: [
                  createFinanceCell(c.label, false, undefined, "FFFFFF", 16),
                  createFinanceCell(formatCurrency(c.valorPago), false, AlignmentType.RIGHT, "FFFFFF", 16)
                ]
              })),
              new TableRow({ 
                children: [
                  createFinanceCell("(J) TOTAL GERAL DAS DESPESAS PAGAS", true, undefined, COLOR_GRAY_LIGHT, 18), 
                  createFinanceCell(formatCurrency(data.totalDespesasPagas), true, AlignmentType.RIGHT, COLOR_GRAY_LIGHT, 18)
                ] 
              })
            ]
          }),

          // SALDO FINANCEIRO FINAL
          new Paragraph({ 
            spacing: { before: 600, after: 200 }, 
            children: [new TextRun({ text: "CONCILIAÇÃO DO SALDO PARA O PRÓXIMO PERÍODO", bold: true, font: FONT_FAMILY, size: 18 })] 
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [createFinanceCell("(K) Recurso Público Não Aplicado (E - J)", false), createFinanceCell(formatCurrency(data.recursoPublicoNaoAplicado), false, AlignmentType.RIGHT)] }),
              new TableRow({ children: [createFinanceCell("(L) Valores Devolvidos ao Erário (Glosas/Saldo)", false), createFinanceCell(formatCurrency(data.totalDevolvido), false, AlignmentType.RIGHT)] }),
              new TableRow({ children: [createFinanceCell("(M) SALDO FINAL DISPONÍVEL (K - L)", true, undefined, "EBF8FF", 18, COLOR_PRIMARY), createFinanceCell(formatCurrency(data.saldoFinal), true, AlignmentType.RIGHT, "EBF8FF", 18, COLOR_PRIMARY)] }),
            ]
          }),

          // ÁREA DE ASSINATURAS
          new Paragraph({ text: "", spacing: { before: 1800 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: { insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE }, top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ 
                    children: [
                      new Paragraph({ 
                        alignment: AlignmentType.CENTER, 
                        children: [
                          new TextRun({ text: "__________________________________\n", size: 18 }), 
                          new TextRun({ text: (osc.responsavel || "RESPONSÁVEL PELA OSC").toUpperCase(), bold: true, size: 18 }), 
                          new TextRun({ text: "\nRepresentante da Organização", italics: true, size: 16, color: COLOR_GRAY_DARK })
                        ] 
                      })
                    ] 
                  }),
                  new TableCell({ 
                    children: [
                      new Paragraph({ 
                        alignment: AlignmentType.CENTER, 
                        children: [
                          new TextRun({ text: "__________________________________\n", size: 18 }), 
                          new TextRun({ text: (settings?.admin?.nome || "GESTOR PÚBLICO").toUpperCase(), bold: true, size: 18 }), 
                          new TextRun({ text: "\nPelo Órgão Público Concessor", italics: true, size: 16, color: COLOR_GRAY_DARK })
                        ] 
                      })
                    ] 
                  }),
                ]
              })
            ]
          }),
        ],
      }],
    });

    // 4. Compactação e Retorno do Blob
    return await Packer.toBlob(doc);
    
  } catch (error: any) {
    console.error("Erro crítico na geração do documento DOCX:", error);
    throw new Error(`Nexos Generator: ${error.message || "Erro inesperado ao criar o arquivo."}`);
  }
}

/**
 * --- HELPERS DE EXPORTAÇÃO ---
 */

/**
 * Inicia o download do arquivo DOCX no navegador do usuário.
 * @param blob Conteúdo binário do arquivo gerado
 * @param filename Nome final do arquivo
 */
export function downloadRP10Docx(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Gera um nome de arquivo padronizado para o relatório RP-10.
 * @param oscName Razão Social da OSC
 * @param year Exercício de referência
 */
export function generateRP10Filename(oscName: string, year: number): string {
  const sanitized = oscName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 35);
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `RP10_${sanitized}_EX${year}_GERADO_${date}.docx`;
}
