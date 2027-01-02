/** Long lists are shown a page at a time. */
export const PAGE_SIZE = 10;

export type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};

/** Reads one page. `wanted` comes from the address, so it may be anything. */
export async function readPage<T>(
  wanted: unknown,
  total: number,
  read: (limit: number, offset: number) => Promise<T[]>,
  pageSize = PAGE_SIZE,
): Promise<Paged<T>> {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const number =
    typeof wanted === "string" && /^\d{1,9}$/.test(wanted) ? Number(wanted) : 1;
  const page = Math.min(Math.max(1, number), pages);
  const items = total > 0 ? await read(pageSize, (page - 1) * pageSize) : [];
  return { items, total, page, pages };
}
