const numberFormatter = new Intl.NumberFormat('vi-VN');

export function formatPrice(value) {
  return `${numberFormatter.format(value)} đ`;
}