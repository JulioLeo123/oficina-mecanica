import { useState } from 'react';
import DataList, { type ColumnSort, type DataColumn } from './DataList';
import Pagination from './Pagination';
import { registrationDateColumn } from '../utils/registrationDate';

interface DirectoryListProps<T extends { id: string | number }> {
  title: string;
  columns: DataColumn<T>[];
  data: T[];
  emptyMessage: string;
  loading: boolean;
  page: number;
  onPageChange: (page: number) => void;
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

export default function DirectoryList<T extends { id: string | number }>({
  title, columns, data, emptyMessage, loading, page, onPageChange,
}: DirectoryListProps<T>) {
  const [sort, setSort] = useState<ColumnSort>({ key: registrationDateColumn.key, direction: 'descending' });
  const sortValue = columns.find(column => column.key === sort?.key)?.sortValue;
  const ordered = sort && sortValue ? [...data].sort((left, right) => {
    const a = sortValue(left);
    const b = sortValue(right);
    if (a == null) return b == null ? 0 : 1;
    if (b == null) return -1;
    const comparison = typeof a === 'number' && typeof b === 'number'
      ? a - b
      : collator.compare(String(a), String(b));
    return sort.direction === 'ascending' ? comparison : -comparison;
  }) : data;
  const pageSize = 20;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(data.length / pageSize)));
  const start = (currentPage - 1) * pageSize;

  function changeSort(key: string) {
    setSort(previous => ({
      key,
      direction: previous.key === key
        ? (previous.direction === 'ascending' ? 'descending' : 'ascending')
        : (key === registrationDateColumn.key ? 'descending' : 'ascending'),
    }));
    onPageChange(1);
  }

  return (
    <section className="content-panel">
      <div className="section-heading">
        <h2>{title}</h2>
        <span className="panel-count">{data.length} registros</span>
      </div>
      <DataList columns={columns} sort={sort} onSort={changeSort}
        data={ordered.slice(start, start + pageSize)} getKey={item => item.id}
        emptyMessage={emptyMessage} loading={loading} />
      {!loading && data.length > 0 && <Pagination page={currentPage} pageSize={pageSize}
        totalItems={data.length} onPageChange={onPageChange} />}
    </section>
  );
}
