import type { DataColumn } from '../components/DataList';

const formatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });

function timestamp(record: { criado_em?: string }) {
  if (!record.criado_em) return null;
  const value = Date.parse(record.criado_em);
  return Number.isFinite(value) ? value : null;
}

export const registrationDateColumn: DataColumn<{ criado_em?: string }> = {
  key: 'criado_em',
  header: 'Data de cadastro',
  sortValue: timestamp,
  render: record => {
    const value = timestamp(record);
    return value === null ? 'Não informada' : formatter.format(value);
  },
};
