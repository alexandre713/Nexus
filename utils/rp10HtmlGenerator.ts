
import { formatCurrency, formatDate, formatCNPJ, formatCPF } from "./formatters";
import { OscData, ProjectData } from "../types";
import { SystemSettings } from "../context/AppContext";
import { RP10Data } from "./rp10DocxGenerator";

/**
 * Gera o conteúdo HTML completo para o Relatório RP-10.
 * O retorno é uma string contendo um documento HTML5 completo e auto-contido.
 */
export function generateRP10Html(
  data: RP10Data,
  settings: SystemSettings | null,
  osc: OscData,
  project: ProjectData | null,
  year: number,
  fonte: string
): string {
  const muni = settings?.municipio;
  const admin = settings?.admin;
  const brasaoUrl = muni?.brasaoUrl || '';

  return `
    <!DOCTYPE html>
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <title>RP-10 - ${osc.razao_social}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');
        
        :root {
          --primary: #1e3a8a;
          --slate-100: #f1f5f9;
          --slate-200: #e2e8f0;
          --slate-700: #334155;
          --slate-800: #1e293b;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
          font-family: 'Arial', 'Helvetica', sans-serif;
          background: #f8fafc;
          color: #1e293b;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        /* Estilo da Folha A4 na tela */
        .page {
          width: 210mm;
          min-height: 297mm;
          padding: 15mm;
          margin: 10mm auto;
          background: white;
          box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
          position: relative;
        }

        @media print {
          body { background: white; margin: 0; }
          .page { 
            margin: 0; 
            box-shadow: none; 
            width: 100%;
            padding: 10mm 15mm;
          }
          .no-print { display: none; }
          @page { size: A4; margin: 0; }
        }

        /* Cabeçalho Institucional */
        .header {
          display: flex;
          align-items: center;
          border-bottom: 2px solid var(--primary);
          padding-bottom: 10px;
          margin-bottom: 20px;
        }

        .header-logo { width: 60px; height: 60px; object-fit: contain; margin-right: 15px; }
        .header-text { flex: 1; }
        .header-text h1 { font-size: 14pt; font-weight: 700; color: var(--primary); text-transform: uppercase; margin-bottom: 2px; }
        .header-text p { font-size: 9pt; color: var(--slate-700); }
        .header-badge { text-align: right; border-left: 1px solid var(--slate-200); padding-left: 15px; }
        .header-badge b { display: block; font-size: 10pt; color: var(--primary); }
        .header-badge span { font-size: 8pt; color: var(--slate-500); }

        /* Títulos */
        .report-title {
          text-align: center;
          margin: 25px 0;
          text-decoration: underline;
          text-transform: uppercase;
          font-size: 13pt;
          font-weight: 700;
        }

        /* Tabelas */
        .section-header {
          background: var(--slate-800);
          color: white;
          padding: 6px 12px;
          font-size: 9pt;
          font-weight: 700;
          text-transform: uppercase;
          margin: 15px 0 8px 0;
          border-radius: 4px;
        }

        table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 9pt; }
        table th, table td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
        table th { background: var(--slate-100); font-weight: 700; text-transform: uppercase; font-size: 8pt; color: var(--slate-700); }
        
        .bg-gray { background: #fcfcfc; }
        .label-cell { width: 35%; font-weight: 700; color: var(--slate-700); background: #f9fafb; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .font-bold { font-weight: 700; }
        .total-row { background: var(--slate-100); font-weight: 700; }
        .highlight-row { background: #f0f9ff; font-weight: 700; color: var(--primary); }

        /* Assinaturas */
        .signatures {
          margin-top: 50px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
        }
        .sig-box { text-align: center; }
        .sig-line { border-top: 1px solid black; margin-bottom: 8px; width: 80%; margin-left: auto; margin-right: auto; }
        .sig-name { font-weight: 700; font-size: 9pt; text-transform: uppercase; }
        .sig-title { font-size: 8pt; color: var(--slate-700); }

        /* Rodapé de página */
        .page-footer {
          position: absolute;
          bottom: 15mm;
          left: 15mm;
          right: 15mm;
          border-top: 1px solid var(--slate-200);
          padding-top: 10px;
          display: flex;
          justify-content: space-between;
          font-size: 8pt;
          color: var(--slate-500);
        }
      </style>
    </head>
    <body>
      <div class="page">
        <header class="header">
          ${brasaoUrl ? `<img src="${brasaoUrl}" class="header-logo">` : ''}
          <div class="header-text">
            <h1>${muni?.nome || 'Município Concessor'}</h1>
            <p>${admin?.departamento || 'Secretaria de Gestão e Parcerias'}</p>
          </div>
          <div class="header-badge">
            <b>ANEXO RP-10</b>
            <span>Exercício ${year}</span>
          </div>
        </header>

        <h2 class="report-title">Demonstrativo Integral das Receitas e Despesas</h2>

        <div class="section-header">Identificação do Ajuste</div>
        <table>
          <tr><td class="label-cell">Órgão Concessor</td><td>${muni?.nome || '-'}</td></tr>
          <tr><td class="label-cell">CNPJ do Concessor</td><td>${muni?.cnpj || '-'}</td></tr>
          <tr><td class="label-cell">Organização (OSC)</td><td>${osc.razao_social}</td></tr>
          <tr><td class="label-cell">CNPJ da OSC</td><td>${formatCNPJ(osc.cnpj)}</td></tr>
          <tr><td class="label-cell">Responsável pela OSC</td><td>${osc.responsavel || '-'}</td></tr>
          <tr><td class="label-cell">Nº do Termo / Ajuste</td><td>${project?.numero_ajuste || '---'}</td></tr>
          <tr><td class="label-cell">Objeto da Parceria</td><td>${project?.objeto_parceria || '-'}</td></tr>
          <tr><td class="label-cell">Fonte de Recursos</td><td>${fonte.toUpperCase()}</td></tr>
        </table>

        <div class="section-header">Repasses Públicos no Período</div>
        <table>
          <thead>
            <tr>
              <th class="text-center">Data Crédito</th>
              <th class="text-center">Nº Empenho / Documento</th>
              <th class="text-right">Valor Líquido (R$)</th>
            </tr>
          </thead>
          <tbody>
            ${data.repasses.length > 0 ? data.repasses.map(r => `
              <tr>
                <td class="text-center">${formatDate(r.data_credito)}</td>
                <td class="text-center">${r.numero_empenho || '-'}</td>
                <td class="text-right">${formatCurrency(r.valor)}</td>
              </tr>
            `).join('') : '<tr><td colspan="3" class="text-center italic">Nenhum repasse registrado.</td></tr>'}
          </tbody>
        </table>

        <div class="section-header">Resumo de Recursos Disponíveis</div>
        <table>
          <tr><td>(A) Saldo do Período Anterior</td><td class="text-right">${formatCurrency(data.saldoAnterior)}</td></tr>
          <tr><td>(B) Repasses Recebidos no Exercício</td><td class="text-right">${formatCurrency(data.totalRepasses)}</td></tr>
          <tr><td>(C) Rendimentos de Aplicação Financeira</td><td class="text-right">${formatCurrency(data.totalRendimentos)}</td></tr>
          <tr class="total-row"><td>(E) TOTAL DE RECURSOS (A+B+C)</td><td class="text-right">${formatCurrency(data.totalRecursosPublicos)}</td></tr>
        </table>

        <div class="section-header">Despesas por Categoria (TCESP)</div>
        <table>
          <tbody>
            ${data.categorizedExpenses.map(c => `
              <tr>
                <td>${c.label}</td>
                <td class="text-right">${formatCurrency(c.valorPago)}</td>
              </tr>
            `).join('')}
            <tr class="total-row">
              <td>(J) TOTAL GERAL DAS DESPESAS PAGAS</td>
              <td class="text-right">${formatCurrency(data.totalDespesasPagas)}</td>
            </tr>
          </tbody>
        </table>

        <div class="section-header">Conciliação do Saldo Final</div>
        <table>
          <tr><td>(K) Recurso Público Não Aplicado (E - J)</td><td class="text-right">${formatCurrency(data.recursoPublicoNaoAplicado)}</td></tr>
          <tr><td>(L) Valores Devolvidos ao Erário (Glosas/Saldo)</td><td class="text-right">${formatCurrency(data.totalDevolvido)}</td></tr>
          <tr class="highlight-row">
            <td>(M) SALDO DISPONÍVEL PARA PRÓXIMO PERÍODO</td>
            <td class="text-right">${formatCurrency(data.saldoFinal)}</td>
          </tr>
        </table>

        <div class="signatures">
          <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-name">${osc.responsavel || 'Responsável OSC'}</div>
            <div class="sig-title">Representante da Organização</div>
          </div>
          <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-name">${admin?.nome || 'Gestor Público'}</div>
            <div class="sig-title">Pelo Órgão Concessor</div>
          </div>
        </div>

        <div class="page-footer">
          <div>Nexos Intelligence System - Auditoria MROSC</div>
          <div>Gerado em ${new Date().toLocaleString('pt-BR')}</div>
          <div class="no-print">Página 1 de 1</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Abre o relatório HTML em uma nova janela para impressão imediata.
 */
export function printRP10Html(htmlContent: string): void {
  const printWindow = window.open('', '_blank', 'width=900,height=800');
  if (!printWindow) {
    alert("Por favor, habilite popups para visualizar o relatório.");
    return;
  }
  printWindow.document.write(htmlContent);
  printWindow.document.close();
  
  // Aguarda imagens (brasão) carregarem antes de imprimir
  printWindow.onload = () => {
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
}
