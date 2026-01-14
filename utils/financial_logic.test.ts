
import { describe, it, expect } from 'vitest';
import { roundFinancial, safeSum, roundFinancial as round } from './formatters';

describe('Cálculos Financeiros e Precisão (MROSC)', () => {
  
  describe('roundFinancial', () => {
    it('deve arredondar valores com muitas casas decimais para exatamente 2 casas', () => {
      expect(roundFinancial(1.234567)).toBe(1.23);
      expect(roundFinancial(1.235)).toBe(1.24); // Arredondamento padrão para cima
      expect(roundFinancial(10.999)).toBe(11.00);
    });

    it('deve retornar 0 para valores nulos, indefinidos ou inválidos', () => {
      expect(roundFinancial(null)).toBe(0);
      expect(roundFinancial(undefined)).toBe(0);
      expect(roundFinancial(NaN)).toBe(0);
    });

    it('deve lidar corretamente com strings numéricas', () => {
      // @ts-ignore - Testando robustez em tempo de execução
      expect(roundFinancial("150.456")).toBe(150.46);
      // @ts-ignore
      expect(roundFinancial("invalido")).toBe(0);
    });

    it('não deve acumular erros de ponto flutuante IEEE 754', () => {
      // No JS puro: 0.1 + 0.2 = 0.30000000000000004
      // Nosso roundFinancial deve garantir o 0.3
      const somaProblematica = 0.1 + 0.2;
      expect(roundFinancial(somaProblematica)).toBe(0.3);
      
      // Simulação de soma de centavos que costuma quebrar precisão
      let acumulador = 0;
      for (let i = 0; i < 10; i++) {
        acumulador += 0.1;
      }
      expect(roundFinancial(acumulador)).toBe(1.0);
    });
  });

  describe('safeSum', () => {
    it('deve somar corretamente um array de números puros', () => {
      const valores = [100, 200, 300.55];
      expect(safeSum(valores)).toBe(600.55);
    });

    it('deve ignorar valores null e undefined sem quebrar a conta', () => {
      const valores = [100, null, 200, undefined, 50.20];
      expect(safeSum(valores)).toBe(350.20);
    });

    it('deve parsear e somar strings no formato Brasileiro (BR)', () => {
      const valores = ["1.234,56", "100,00", "0,44"];
      // 1234.56 + 100.00 + 0.44 = 1335.00
      expect(safeSum(valores)).toBe(1335.00);
    });

    it('deve parsear e somar strings no formato Americano (US)', () => {
      const valores = ["1,234.56", "100.00"];
      expect(safeSum(valores)).toBe(1334.56);
    });

    it('deve retornar 0 para arrays vazios', () => {
      expect(safeSum([])).toBe(0);
      // @ts-ignore
      expect(safeSum(null)).toBe(0);
    });

    it('deve processar corretamente números negativos (estornos/devoluções)', () => {
      const valores = [100, -50, 200, "-10,50"];
      // 100 - 50 + 200 - 10.50 = 239.50
      expect(safeSum(valores)).toBe(239.50);
    });
  });

  describe('Integração: Fórmula de Saldo MROSC', () => {
    it('deve calcular o saldo final seguindo a regra: (Saldo_Ini + Rec + Rend) - (Desp + Devol)', () => {
      // Cenário de teste
      const saldoInicial = 1000.00;
      
      const listaReceitas = [2500.00, 2500.00]; // Total 5000
      const listaRendimentos = [50.00, 50.00]; // Total 100
      
      const listaDespesas = [1500.00, 1500.00]; // Total 3000
      const listaDevolucoes = [100.00, 100.00]; // Total 200 (valores que saíram do saldo via devolução)

      // Execução usando as funções do sistema
      const totalReceitas = safeSum(listaReceitas);
      const totalRendimentos = safeSum(listaRendimentos);
      const totalDespesas = safeSum(listaDespesas);
      const totalDevolucoes = safeSum(listaDevolucoes);

      // Aplicação da fórmula
      const saldoFinal = round(
        (saldoInicial + totalReceitas + totalRendimentos) - 
        (totalDespesas + totalDevolucoes)
      );

      // Expectativa: (1000 + 5000 + 100) - (3000 + 200)
      // 6100 - 3200 = 2900
      expect(saldoFinal).toBe(2900.00);
    });

    it('deve manter precisão absoluta em dízimas periódicas de rendimentos', () => {
      // Simula juros bancários quebrados
      const saldoInicial = 0;
      const receitas = [100.00];
      const rendimentos = [0.333333, 0.333333, 0.333334]; // Total 1.00
      const despesas = [50.00];

      const totalRec = safeSum(receitas);
      const totalRend = safeSum(rendimentos); // safeSum deve arredondar o total para 1.00
      const totalDesp = safeSum(despesas);

      const saldo = round((saldoInicial + totalRec + totalRend) - totalDesp);

      expect(totalRend).toBe(1.00);
      expect(saldo).toBe(51.00);
    });
  });

});
