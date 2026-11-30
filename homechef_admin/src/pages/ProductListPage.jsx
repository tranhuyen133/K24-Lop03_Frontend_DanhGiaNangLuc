import { products } from '../data/sample';
import ProductTable from '../components/ProductTable';

export default function ProductListPage() {
  return (
    <>
      <div className="page-head">
        <h1>Sản phẩm</h1>
        <button type="button" className="btn btn-primary" data-testid="add-button">
          Thêm sản phẩm
        </button>
      </div>
      <ProductTable products={products} />
    </>
  );
}