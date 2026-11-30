import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCategories, deleteProduct } from '../api/products';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorMessage';
import useDebounce from '../hooks/useDebounce';
import useProductSearch from '../hooks/useProductSearch';
import ProductTable from '../components/ProductTable';
import ConfirmDialog from '../components/ConfirmDialog';

const PAGE_LIMIT = 15;
const VALID_STATUSES = ['active', 'inactive'];

function parsePage(rawPage) {
  if (!rawPage) return 1;
  const num = Number(rawPage);
  if (!Number.isInteger(num) || num < 1) return 1;
  return num;
}

function buildSearchParams({ q, category, status, page }) {
  const next = new URLSearchParams();
  const trimmedQ = q.trim();
  if (trimmedQ) next.set('q', trimmedQ);
  if (category) next.set('category', category);
  if (status) next.set('status', status);
  if (page > 1) next.set('page', String(page));
  return next;
}

export default function ProductListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawQ = searchParams.get('q');
  const urlQ = (rawQ || '').trim();
  const urlCategory = searchParams.get('category') || '';
  const rawStatus = searchParams.get('status') || '';
  const urlStatus = VALID_STATUSES.includes(rawStatus) ? rawStatus : '';
  const rawPage = searchParams.get('page');
  const page = parsePage(rawPage);

  const [searchInput, setSearchInput] = useState(urlQ);
  const debouncedSearch = useDebounce(searchInput, 450);

  const [categories, setCategories] = useState([]);
  const { products, total, loading, error, reload } = useProductSearch({
    q: urlQ,
    category: urlCategory,
    status: urlStatus,
    page,
  });

  const [deleting, setDeleting] = useState(null); // sản phẩm đang chờ xác nhận xoá
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Tải danh sách danh mục cho ô lọc
  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal)
      .then((res) => setCategories(res.data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Đồng bộ ô input khi URL thay đổi (ví dụ bấm Back / Forward)
  useEffect(() => {
    setSearchInput((prev) => (prev.trim() === urlQ ? prev : urlQ));
  }, [urlQ]);

  // Chỉ cập nhật từ khoá lên URL và về trang 1 sau khi ngừng gõ 450ms
  useEffect(() => {
    const nextQ = debouncedSearch.trim();
    if (nextQ === urlQ) return;

    setSearchParams((prev) => {
      const prevStatus = prev.get('status') || '';
      return buildSearchParams({
        q: nextQ,
        category: prev.get('category') || '',
        status: VALID_STATUSES.includes(prevStatus) ? prevStatus : '',
        page: 1,
      });
    });
  }, [debouncedSearch]);

  // Làm sạch tham số không hợp lệ trên URL (page=-3, page=abc, q chỉ có khoảng trắng...)
  useEffect(() => {
    const hasInvalidPage = rawPage !== null && String(page) !== rawPage;
    const hasWhitespaceOnlyQ = rawQ !== null && urlQ === '';
    const hasInvalidStatus = rawStatus !== '' && !VALID_STATUSES.includes(rawStatus);

    if (!hasInvalidPage && !hasWhitespaceOnlyQ && !hasInvalidStatus) return;

    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: urlCategory,
        status: urlStatus,
        page,
      }),
      { replace: true },
    );
  }, [rawPage, page, rawQ, urlQ, rawStatus, urlCategory, urlStatus, setSearchParams]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  // Nếu page trên URL vượt quá tổng số trang hợp lệ (vd: page=999), đưa về trang cuối hợp lệ
  useEffect(() => {
    if (!loading && !error && page > totalPages) {
      setSearchParams(
        buildSearchParams({
          q: urlQ,
          category: urlCategory,
          status: urlStatus,
          page: totalPages,
        }),
        { replace: true },
      );
    }
  }, [loading, error, page, totalPages, urlQ, urlCategory, urlStatus, setSearchParams]);

  function handleCategoryChange(e) {
    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: e.target.value,
        status: urlStatus,
        page: 1,
      }),
    );
  }

  function handleStatusChange(e) {
    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: urlCategory,
        status: e.target.value,
        page: 1,
      }),
    );
  }

  function goToPage(nextPage) {
    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: urlCategory,
        status: urlStatus,
        page: nextPage,
      }),
    );
  }

  function openDelete(product) {
    setDeleteError('');
    setDeleting(product);
  }

  async function confirmDelete() {
    setDeleteBusy(true);
    try {
      await deleteProduct(deleting.id);
      showToast('Đã xoá sản phẩm');
      setDeleting(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  }

  let content;
  if (loading || (!error && page > totalPages)) {
    content = <p className="state" data-testid="loading">Đang tải...</p>;
  } else if (error) {
    content = (
      <div className="state state-error">
        <p data-testid="error-message">Không tải được danh sách: {error}</p>
        <button type="button" className="btn" data-testid="retry-button" onClick={reload}>
          Thử lại
        </button>
      </div>
    );
  } else if (products.length === 0) {
    content = <p className="state" data-testid="empty-state">Không có sản phẩm nào.</p>;
  } else {
    content = (
      <>
        <ProductTable products={products} onDelete={openDelete} />
        <div className="pagination" data-testid="pagination">
          <button
            type="button"
            className="btn"
            data-testid="page-prev"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            Trước
          </button>
          <span className="page-current" data-testid="page-current">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn"
            data-testid="page-next"
            disabled={page >= totalPages}
            onClick={() => goToPage(page + 1)}
          >
            Sau
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Sản phẩm</h1>
        <button type="button" className="btn btn-primary" data-testid="add-button" onClick={() => navigate('/products/new')}>
          Thêm sản phẩm
        </button>
      </div>

      <div className="filters">
        <input
          type="text"
          className="filter-search"
          data-testid="search-input"
          placeholder="Tìm theo tên hoặc SKU..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="filter-select"
          data-testid="category-filter"
          value={urlCategory}
          onChange={handleCategoryChange}
        >
          <option value="">Tất cả</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          data-testid="status-filter"
          value={urlStatus}
          onChange={handleStatusChange}
        >
          <option value="">Tất cả</option>
          <option value="active">Đang bày bán</option>
          <option value="inactive">Tạm ngưng bán</option>
        </select>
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
