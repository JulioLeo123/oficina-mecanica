import type { ReactNode } from 'react';

export interface DataColumn<T> {
  key: string;
  header: string;
  sortValue?: (item: T) => string | number | null | undefined;
  render: (item: T) => ReactNode;
}

export interface ColumnSort {
  key: string;
  direction: 'ascending' | 'descending';
}

interface DataListProps<T> {
  columns: DataColumn<T>[];
  data: T[];
  getKey: (item: T) => string | number;
  emptyMessage: string;
  loading?: boolean;
  sort?: ColumnSort;
  onSort?: (key: string) => void;
}

export default function DataList<T>({
  columns,
  data,
  getKey,
  emptyMessage,
  loading = false,
  sort,
  onSort,
}: DataListProps<T>) {
  if (loading) {
    return <div className="state-box">Carregando dados...</div>;
  }

  if (data.length === 0) {
    return <div className="state-box">{emptyMessage}</div>;
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" aria-sort={sort?.key === column.key ? sort.direction : undefined}>
                {onSort && column.sortValue ? (
                  <button className="column-sort" type="button" onClick={() => onSort(column.key)}>
                    {column.header}
                    <span aria-hidden="true">{sort?.key !== column.key ? '↕' : sort.direction === 'ascending' ? '↑' : '↓'}</span>
                  </button>
                ) : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={getKey(item)}>
              {columns.map((column) => (
                <td key={column.key} data-label={column.header}>
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
