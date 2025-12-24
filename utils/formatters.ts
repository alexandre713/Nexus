
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const parseCurrency = (value: any): number => {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  
  // Converte para string e remove espaços (incluindo non-breaking spaces do Excel)
  let str = String(value).replace(/\u00A0/g, ' ').trim();
  if (!str) return 0;

  // Remove símbolo de moeda e tudo que não for dígito, vírgula ou ponto
  str = str.replace(/[R$\s]/g, '');

  // Detecta o separador decimal
  const lastComma = str.lastIndexOf(',');
  const lastDot = str.lastIndexOf('.');

  if (lastComma > lastDot) {
    // Formato BR: 1.234,56 -> 1234.56
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    // Formato US: 1,234.56 -> 1234.56
    str = str.replace(/,/g, '');
  }

  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
};

export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString) && !/^\d{4}-\d{2}-\d{2}T/.test(dateString)) {
       const attempt = new Date(dateString);
       if (isNaN(attempt.getTime())) return dateString;
    }

    const date = new Date(dateString + 'T12:00:00');
    if (isNaN(date.getTime())) return dateString;
    
    return new Intl.DateTimeFormat('pt-BR').format(date);
  } catch (e) {
    return dateString;
  }
};

export const formatMonthYear = (mesAno: string): string => {
  if (!mesAno) return '';
  const [year, month] = mesAno.split('-');
  return `${month}/${year}`;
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
