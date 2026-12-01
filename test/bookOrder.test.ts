/**
 * 验证书籍卷排序。
 * @since 2.7.0
 */

import { expect, test } from "vitest";

import { buildBookOrder } from "../core/components/material/bookOrder.ts";

test("系列按卷首 ID 排序，卷内按源顺序排序", () => {
  const order = buildBookOrder([
    { id: 200, vol: "乙", volumeIndex: 0 },
    { id: 100, vol: "甲", volumeIndex: 0 },
    { id: 201, vol: "乙", volumeIndex: 1 },
    { id: 202, vol: "乙", volumeIndex: 2 },
    { id: 101, vol: "甲", volumeIndex: 1 },
  ]);
  expect([...order.entries()]).toEqual([
    [100, 0],
    [101, 1],
    [200, 2],
    [201, 3],
    [202, 4],
  ]);
});

test("缺少卷名的书籍不参与排序", () => {
  const order = buildBookOrder([
    { id: 1, volumeIndex: 0 },
    { id: 2, vol: "", volumeIndex: 0 },
    { id: 3, vol: "甲", volumeIndex: 0 },
  ]);
  expect([...order.keys()]).toEqual([3]);
});
