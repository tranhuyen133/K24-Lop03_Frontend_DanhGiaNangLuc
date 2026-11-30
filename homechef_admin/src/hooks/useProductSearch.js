import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient';

const PAGE_LIMIT = 15;

export function useProductSearch({ q = '', category = '', status = '', page = 1 }) {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;

    setLoading(true);
    setError('');

    const params = { page, limit: PAGE_LIMIT };
    if (q) params.q = q;
    if (category) params.category = category;
    if (status) params.status = status;

    api
      .get('/products', { params, signal: controller.signal })
      .then((res) => {
        if (ignore) return;
        setProducts(res.data.data);
        setTotal(res.data.total);
        setLoading(false);
      })
      .catch((err) => {
        if (ignore || axios.isCancel(err) || err.name === 'CanceledError') return;
        setError(err.response?.data?.message || err.message || 'Đã có lỗi xảy ra');
        setLoading(false);
      });

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [q, category, status, page, reloadKey]);

  function reload() {
    setReloadKey((k) => k + 1);
  }

  return { products, total, loading, error, reload };
}

export default useProductSearch;
