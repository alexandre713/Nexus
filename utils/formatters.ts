
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
};

/**
 * Arredonda um valor para exatamente 2 casas decimais de forma precisa.
 * Usa EPSILON para garantir que arredondamentos de meio centavo (ex: 1.005) sejam consistentes.
 */
export const roundFinancial = (value: number | string | null | undefined): number => {
  if (value === null || value === undefined || value === '') return 0;
  const num = typeof value === 'number' ? value : parseFloat(String(value).replace(',', '.'));
  if (isNaN(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

/**
 * Converte uma entrada monetária (string formatada ou número) em um número válido para cálculos.
 */
export const parseCurrency = (value: any): number => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return roundFinancial(value);
  
  let str = String(value).replace(/[R$\s]/g, '').trim();
  if (!str) return 0;

  const lastComma = str.lastIndexOf(',');
  const lastDot = str.lastIndexOf('.');

  if (lastComma > lastDot) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma && lastComma !== -1) {
    str = str.replace(/,/g, '');
  } else if (lastComma !== -1 && lastDot === -1) {
    str = str.replace(',', '.');
  }

  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : roundFinancial(parsed);
};

export const safeSum = (values: (number | string | null | undefined)[]): number => {
  if (!values || !Array.isArray(values)) return 0;
  return roundFinancial(values.reduce<number>((acc, val) => acc + parseCurrency(val), 0));
};

export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  try {
    let normalized = dateString.trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(normalized)) {
      const [d, m, y] = normalized.split('/');
      normalized = `${y}-${m}-${d}`;
    }
    const date = new Date(normalized + (normalized.includes('T') ? '' : 'T12:00:00'));
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('pt-BR').format(date);
  } catch (e) {
    return dateString;
  }
};

export const formatMonthYear = (mesAno: string): string => {
  if (!mesAno) return '';
  const parts = mesAno.split('-');
  if (parts.length < 2) return mesAno;
  return `${parts[1]}/${parts[0]}`;
};

export const validateCNPJ = (cnpj: string): boolean => {
  const cleanCnpj = cnpj.replace(/[^\d]/g, '');
  if (cleanCnpj.length !== 14) return false;
  if (/^(\d)\1+$/.test(cleanCnpj)) return false;
  const calcDigit = (base: string, weights: number[]): number => {
    const sum = base.split('').reduce((acc, digit, idx) => acc + parseInt(digit) * weights[idx], 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const digit1 = calcDigit(cleanCnpj.slice(0, 12), weights1);
  const digit2 = calcDigit(cleanCnpj.slice(0, 12) + digit1, weights2);
  return cleanCnpj.slice(-2) === `${digit1}${digit2}`;
};

export const formatCNPJ = (cnpj: string): string => {
  const clean = cnpj.replace(/[^\d]/g, '');
  if (clean.length !== 14) return cnpj;
  return clean.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
};

export const validateCPF = (cpf: string): boolean => {
  const cleanCpf = cpf.replace(/[^\d]/g, '');
  if (cleanCpf.length !== 11) return false;
  if (/^(\d)\1+$/.test(cleanCpf)) return false;
  const calcDigit = (base: string, factor: number): number => {
    const sum = base.split('').reduce((acc, digit, idx) => acc + parseInt(digit) * (factor - idx), 0);
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  const digit1 = calcDigit(cleanCpf.slice(0, 9), 10);
  const digit2 = calcDigit(cleanCpf.slice(0, 10), 11);
  return cleanCpf.slice(-2) === `${digit1}${digit2}`;
};

export const formatCPF = (cpf: string): string => {
  const clean = cpf.replace(/[^\d]/g, '');
  if (clean.length !== 11) return cpf;
  return clean.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
};
