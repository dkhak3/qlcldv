import test from "node:test";
import assert from "node:assert/strict";
import { getVietnameseZodiac, getCanChiYear } from "../src/utils/tet.js";

test("2027 là năm Dê/Mùi", () => {
  assert.equal(getVietnameseZodiac(2027).name, "Dê");
  assert.match(getCanChiYear(2027), /Mùi/);
});

test("2023 dùng Mèo theo con giáp Việt Nam", () => {
  assert.equal(getVietnameseZodiac(2023).name, "Mèo");
});

import { solarToVietnameseLunar } from "../src/utils/vietnameseLunar.js";

test("chuyển ngày dương lịch 16/12/2026 sang âm lịch Việt Nam", () => {
  assert.deepEqual(solarToVietnameseLunar("2026-12-16"), {
    day: 8, month: 11, year: 2026, isLeapMonth: false,
  });
});

test("mùng 1 Tết Đinh Mùi 2027 là ngày 06/02/2027", () => {
  assert.deepEqual(solarToVietnameseLunar("2027-02-06"), {
    day: 1, month: 1, year: 2027, isLeapMonth: false,
  });
});
