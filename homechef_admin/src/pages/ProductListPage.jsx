import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { getProducts, deleteProduct } from '../api/products';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorMessage';
import ProductTable from '../components/ProductTable';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ProductListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [deleting, setDeleting] = useState(null); // sản phẩm đang chờ xác nhận xoá
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    getProducts({ page: 1, limit: 10 }, controller.signal)
      .then((res) => {
        setProducts(res.data.data);
        setLoading(false);
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  function openDelete(product) {
    setDeleteError('');
    setDeleting(product);
  }

  async function confirmDelete() {
    setDeleteBusy(true);
    try {
      await deleteProduct(deleting.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleting.id));
      showToast('Đã xoá sản phẩm');
      setDeleting(null);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  }

  let content;
  if (loading) {
    content = <p className="state" data-testid="loading">Đang tải...</p>;
  } else if (error) {
    content = (
      <div className="state state-error">
        <p data-testid="error-message">Không tải được danh sách: {error}</p>
        <button type="button" className="btn" data-testid="retry-button" onClick={() => setReloadKey((k) => k + 1)}>
          Thử lại
        </button>
      </div>
    );
  } else if (products.length === 0) {
    content = <p className="state" data-testid="empty-state">Không có sản phẩm nào.</p>;
  } else {
    content = <ProductTable products={products} onDelete={openDelete} />;
  }

  return (
    <>
      <div className="page-head">
        <h1>Sản phẩm</h1>
        <button type="button" className="btn btn-primary" data-testid="add-button" onClick={() => navigate('/products/new')}>
          Thêm sản phẩm
        </button>
      </div>

      {content}

      {deleting && (
        <ConfirmDialog
          message={`Xoá sản phẩm "${deleting.name}"?`}
          error={deleteError}
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
