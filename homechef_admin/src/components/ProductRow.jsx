import { categoryNames } from '../data/sample';
import { formatPrice } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function ProductRow({ product }) {
  return (
    <tr data-testid="product-row">
      <td data-label="Tên">{product.name}</td>
      <td data-label="SKU">{product.sku}</td>
      <td data-label="Danh mục">{categoryNames[product.category] ?? product.category}</td>
      <td data-label="Giá">{formatPrice(product.price)}</td>
      <td data-label="Tồn kho">
        {product.stock === 0 ? <span className="out-of-stock">Cháy hàng</span> : product.stock}
      </td>
      <td data-label="Trạng thái">
        <StatusBadge status={product.status} />
      </td>
      <td data-label="Thao tác">
        <div className="actions">
          <button type="button" className="btn" data-testid="edit-button">Sửa</button>
          <button type="button" className="btn btn-danger" data-testid="delete-button">Xoá</button>
        </div>
      </td>
    </tr>
  );
}