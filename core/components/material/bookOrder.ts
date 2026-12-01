/**
 * 书籍卷排序。
 * @since 2.7.0
 */

/** 书籍卷排序输入。 */
export type BookOrderItem = {
  /** 书籍卷 ID。 */
  id: number;
  /** 所属书籍名称。 */
  vol?: string;
  /** Yatta 源数据中的卷下标。 */
  volumeIndex: number;
};

/**
 * 生成书籍卷的全局排序值。
 *
 * 系列按当前卷首 ID 升序排列，卷内按 Yatta 源顺序排列。
 * @since 2.7.0
 * @param books - 待排序的书籍卷
 * @returns 书籍卷 ID 到全局排序值的映射
 */
export function buildBookOrder(books: ReadonlyArray<BookOrderItem>): ReadonlyMap<number, number> {
  const bookSeries = new Map<string, Array<{ id: number; volumeIndex: number }>>();
  for (const book of books) {
    if (book.vol === undefined || book.vol.length === 0) continue;
    const volumes = bookSeries.get(book.vol) ?? [];
    volumes.push({ id: book.id, volumeIndex: book.volumeIndex });
    bookSeries.set(book.vol, volumes);
  }
  const orderedBookSeries = [...bookSeries.entries()]
    .map(([vol, volumes]) => ({
      vol,
      volumes: volumes.sort((a, b) => a.volumeIndex - b.volumeIndex || a.id - b.id),
      firstId: Math.min(...volumes.map((volume) => volume.id)),
    }))
    .sort((a, b) => a.firstId - b.firstId || a.vol.localeCompare(b.vol));
  const bookOrder = new Map<number, number>();
  let order = 0;
  for (const series of orderedBookSeries) {
    for (const volume of series.volumes) {
      bookOrder.set(volume.id, order++);
    }
  }
  return bookOrder;
}
