import { ChevronLeft, ChevronRight } from 'lucide-react';
import './Pagination.css';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
}

export const Pagination = ({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav aria-label="Phân trang" className="pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Trang trước"
        className="pagination__nav-btn"
      >
        <ChevronLeft className="pagination__icon" />
        Trước
      </button>

      {pages.map((pageNum) => {
        const isActive = pageNum === page;
        return (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            aria-current={isActive ? 'page' : undefined}
            className={`pagination__page-btn ${
              isActive ? 'pagination__page-btn--active' : ''
            }`.trim()}
          >
            {pageNum}
          </button>
        );
      })}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Trang sau"
        className="pagination__nav-btn"
      >
        Sau
        <ChevronRight className="pagination__icon" />
      </button>
    </nav>
  );
};
