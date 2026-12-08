export const pageSizes = [10, 25, 50];

type Query = { halaman?: unknown; per?: unknown };

function positiveInteger(value: unknown) {
  return typeof value === "string" && /^\d+$/.test(value) ? Number(value) : undefined;
}

// Memotong daftar menjadi satu halaman. Ukuran halaman hanya boleh salah satu dari `sizes`, halaman dijepit ke rentang yang ada.
export function paginate<T>(items: T[], query: Query, sizes = pageSizes) {
  const requested = positiveInteger(query.per);
  const pageSize = requested && sizes.includes(requested) ? requested : sizes[0];
  const lastPage = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(lastPage, Math.max(1, positiveInteger(query.halaman) ?? 1));
  return { entries: items.slice((page - 1) * pageSize, page * pageSize), page, lastPage, pageSize, total: items.length };
}
