// Portaly 購買連結驗證（純函式，Node 可測）。Portaly 改版讀不到時一律回 null＝不解鎖。
export const PRODUCT = 'qaBqWKhJsffXsQ8A2KnT'; // 春聯小舖去浮水印（3 副）
export const orderId = t => /portaly\.cc\/[\w-]+\/product\/order\/([A-Za-z0-9]{16,40})(?![A-Za-z0-9])/.exec(String(t || ''))?.[1] || null;
export function paidOrder(html, product = PRODUCT) {
  try {
    const d = JSON.parse(/id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)[1]);
    const o = d.props.pageProps.data;
    return d.page === '/[slug]/product/order/[orderId]' && o.productId === product && o.status === 'paid';
  } catch { return false; }
}
