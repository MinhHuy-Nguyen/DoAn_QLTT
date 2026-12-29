const KHOA = 'qlks_token';
export const layToken = () => sessionStorage.getItem(KHOA);
export const luuToken = (t) => (t ? sessionStorage.setItem(KHOA, t) : sessionStorage.removeItem(KHOA));

async function goi(cach, duong, than) {
  const tep = than instanceof FormData;
  let r;
  try {
    r = await fetch(`/api${duong}`, {
      method: cach,
      headers: { ...(layToken() && { Authorization: `Bearer ${layToken()}` }), ...(than && !tep && { 'Content-Type': 'application/json' }) },
      body: tep ? than : than && JSON.stringify(than),
    });
  } catch {
    throw new Error('Không kết nối được máy chủ, hãy kiểm tra mạng rồi thử lại.');
  }
  if (r.ok) return r;
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && layToken()) {
    luuToken(null);
    window.dispatchEvent(new CustomEvent('het-phien', { detail: d.loi }));
  }
  throw new Error(d.loi ?? 'Máy chủ chưa sẵn sàng, hãy thử lại sau ít phút.');
}
const json = async (...a) => (await goi(...a)).json();

export const api = {
  lay: (d) => json('GET', d),
  gui: (d, than) => json('POST', d, than),
  sua: (d, than) => json('PUT', d, than),
  xoa: (d) => json('DELETE', d),
  async taiVe(duong, ten) {
    const url = URL.createObjectURL(await (await goi('GET', duong)).blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: ten });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};
export const thamSo = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
