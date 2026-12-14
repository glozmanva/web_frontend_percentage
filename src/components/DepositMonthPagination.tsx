import { Pagination } from 'react-bootstrap'

interface Props {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

export function DepositMonthPagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null

  const start = Math.max(1, page - 1)
  const end = Math.min(totalPages, page + 1)
  const visible = Array.from({ length: end - start + 1 }, (_, index) => start + index)

  return <nav className="deposit-month-pagination" aria-label="Страницы расчётных месяцев">
    <Pagination size="sm">
      <Pagination.Item aria-label="Первая страница" disabled={page === 1} onClick={() => onChange(1)}>«</Pagination.Item>
      <Pagination.Item aria-label="Предыдущая страница" disabled={page === 1} onClick={() => onChange(page - 1)}>‹</Pagination.Item>
      {visible.map(number => <Pagination.Item key={number} active={number === page}
        activeLabel="текущая страница" onClick={() => onChange(number)}>{number}</Pagination.Item>)}
      <Pagination.Item aria-label="Следующая страница" disabled={page === totalPages} onClick={() => onChange(page + 1)}>›</Pagination.Item>
      <Pagination.Item aria-label="Последняя страница" disabled={page === totalPages} onClick={() => onChange(totalPages)}>»</Pagination.Item>
    </Pagination>
  </nav>
}
