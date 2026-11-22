interface PaginationProps {
  page: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
}

export default function Pagination({
  page,
  totalItems,
  onPageChange,
  pageSize = 20,
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const firstItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);
  const start = Math.max(1, Math.min(page - 2, pageCount - 4));
  const pages = Array.from({ length: Math.min(5, pageCount) }, (_, index) => start + index);

  return (
    <div className="pagination">
      <span className="pagination-summary">
        {firstItem}-{lastItem} de {totalItems} registros
      </span>
      {pageCount > 1 && (
        <nav className="pagination-controls" aria-label="Paginacao">
          <button
            type="button"
            className="pagination-button"
            disabled={page === 1}
            onClick={() => onPageChange(page - 1)}
          >
            Anterior
          </button>
          {pages.map((pageNumber) => (
            <button
              type="button"
              key={pageNumber}
              className={`pagination-button ${pageNumber === page ? 'active' : ''}`}
              aria-current={pageNumber === page ? 'page' : undefined}
              onClick={() => onPageChange(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
          <button
            type="button"
            className="pagination-button"
            disabled={page === pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            Proxima
          </button>
        </nav>
      )}
    </div>
  );
}
