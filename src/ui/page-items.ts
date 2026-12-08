export type PageItem = number | "gap";

/** Nomor halaman yang ditampilkan: pertama, terakhir, dan tetangga halaman aktif, dengan titik untuk celah. */
export function pageItems(page: number, lastPage: number): PageItem[] {
  const numbers = [...new Set([1, page - 1, page, page + 1, lastPage])].filter((value) => value >= 1 && value <= lastPage).sort((a, b) => a - b);
  return numbers.flatMap((value, index): PageItem[] => index && value - numbers[index - 1] > 1 ? ["gap", value] : [value]);
}
