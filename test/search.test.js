import test from "node:test";
import assert from "node:assert/strict";
import { queryPlan, relevance } from "../public/search.js";
const match = (query, name, alias = "") =>
  relevance(queryPlan(query), { name, alias }) > 0;
test("按名称、用途、颜色和别名查找，排除普通笔", () => {
  for (const q of ["削笔器", "卷笔刀", "削铅笔用的", "蓝色削笔器"]) {
    assert.ok(match(q, "蓝色转笔刀"));
    assert.ok(!match(q, "蓝色中性笔"));
  }
  assert.ok(!match("红色削笔器", "蓝色转笔刀"));
  assert.ok(!match("笔", "转笔刀"));
  assert.ok(match("削笔器", "小鲸鱼", "转笔刀"));
  assert.ok(match("热饭用的", "微波炉"));
});
