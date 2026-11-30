export default function StatusBadge({ status }) {
  const isActive = status === 'active';
  return (
    <span
      className={isActive ? 'badge badge-active' : 'badge badge-inactive'}
      data-testid="product-status"
    >
      {isActive ? 'Đang bày bán' : 'Tạm ngừng bán'}
    </span>
  );
}