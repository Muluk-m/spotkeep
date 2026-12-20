const norm = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(
      /帮我找一下|帮我找找|帮我找|我想找|我在找|放在哪里|放在哪儿|在哪儿|在哪里|在哪|那个|那支|那根|有没有|一下|我要|寻找|找找|找|我的|的|呢|吗|啊|了|[？?，,。！!\s-]/g,
      "",
    )
    .replace(/橘/g, "橙")
    .replace(/钮/g, "纽")
    .replace(/色/g, "");
// 每行是一组等价说法。按完整词组匹配，避免把削笔刀拆成笔和刀。
const concepts =
  `削笔器 转笔刀 卷笔刀 削笔刀 刨笔刀 转笔器 卷笔器 刨笔器 铅笔刀 铅笔刨 削铅笔器 削铅笔刀 铅笔削笔器 削铅笔 削笔 削铅笔的工具 削笔的工具 削铅笔用的刀 削尖铅笔 削铅笔尖 削笔机 卷笔机 削铅笔机 铅笔转刀 转笔机 卷笔削 削笔气 消笔器 削笔机子 转笔刀 pencilsharpener sharpener
橡皮擦 橡皮 擦子 擦铅笔 擦铅笔字 擦错字 擦字 擦掉铅笔印 擦掉铅笔字 eraser
中性笔 签字笔 水笔 啫喱笔 gelpen
记号笔 马克笔 标记笔 marker
纽扣电池 扣式电池 纽扣电子 电子扣 圆电池 圆形电池 小圆电池 纽扣锂电池 coinbattery
电池 电芯 battery
充电宝 移动电源 充电宝儿 充电堡 powerbank
充电头 充电器 电源适配器
数据线 充电线 usb线
转接头 转换头 转接器
剪刀 剪子 scissors
胶带 透明胶 胶布
订书机 钉书机 装订机
尺子 直尺 量长度
圆珠笔 原子笔
涂改带 修正带 改错带
便利贴 便签纸 便签
耳机 耳麦 耳塞 headphones
手机 电话机 手机电话 cellphone
钥匙 钥匙串
遥控器 遥控板 遥控机
雨伞 雨遮 遮雨伞
口罩 防护口罩 面罩 mask
拖鞋 凉拖 居家拖鞋 家居拖鞋 拖板鞋 slippers
运动鞋 球鞋 跑鞋 旅游鞋 运动跑鞋 sneakers
鞋架 鞋柜 放鞋 收纳鞋子
收纳挂袋 门后挂袋 挂袋 收纳袋 挂兜
闹钟 闹铃 小钟 时钟 叫醒我 叫我起床 早上叫醒我 早上叫我起床 看时间 计时钟 alarmclock
扫把 扫帚 笤帚 扫地 扫地工具 扫垃圾 broom
簸箕 畚斗 扫斗 垃圾铲 灰斗 撮箕 撮子 铲垃圾 畚箕
垃圾桶 垃圾筒 废纸篓 垃圾篓 纸篓 丢垃圾 扔垃圾 装垃圾 trashcan
微波炉 热饭 热菜 加热饭菜 热饭菜 加热食物 加热饭 热剩饭 microwave
冰箱 电冰箱 冷藏柜 冷藏食物 保鲜食物 冷冻食物 fridge
配电箱 电箱 电闸 闸箱 空气开关 跳闸 断路器
插座 电源插座 插孔
凳子 板凳 椅子 小凳子
高脚凳 吧台椅 吧凳 高凳
餐桌 饭桌 吃饭的桌子
桌布 台布
茶壶 茶具 泡茶 泡茶壶
杯架 水杯架 挂杯架
花瓶 花器 插花 插花瓶
玩偶 公仔 毛绒玩具 布偶 娃娃 玩具娃娃
绿植 盆栽 植物
装饰画 挂画 相框 画框
彩绳 五彩绳 编绳 绳子
橙子 橘子 桔子
口红 唇彩
创可贴 创口贴 邦迪`
    .split("\n")
    .map((line) => line.split(" ").map(norm));
const phrases = concepts
  .flatMap((group, id) => group.map((word) => ({ word, id })))
  .sort((a, b) => b.word.length - a.word.length);
function clean(text) {
  return norm(text)
    .replace(
      /^(请问|请|我家|我想要|我想用|我想|我要用|想要|有个|家里|给我|一个|一把|一支|一只|那种|那件|这个|那台|那条|那个|可以|能不能|用来|拿来|用作|专门|用来给|用来把|用来帮)+/g,
      "",
    )
    .replace(
      /(放哪儿|放哪|放哪里|放哪了|在哪个位置|放在什么地方|怎么找|哪里|哪儿|用什么|用东西|用工具|用那个|用具|工具|东西|玩意儿|玩意|用|呀|吧)+$/g,
      "",
    )
    .replace(/^(用来|拿来|给|把)/, "");
}
const colors =
  /^(浅蓝|深蓝|藏青|粉红|玫红|天蓝|淡绿|浅绿|黑白|灰黑|银灰|米白|粉|黑|红|黄|蓝|绿|白|灰|橙|紫|棕|银|金)/;
export function queryPlan(text) {
  let term = clean(text),
    rest = term;
  let exact = phrases.find((p) => p.word === rest);
  let color = exact ? "" : rest.match(colors)?.[0] || "";
  let core = rest.slice(color.length);
  let matched = exact || phrases.find((p) => p.word === core);
  let variants = matched ? concepts[matched.id] : [core];
  return { term, rest, color, core, variants, matched };
}
export function relevance(plan, item) {
  let { term, rest, color, core, variants } = plan;
  if (!term) return 0;
  let name = norm(item.name),
    tags = item.alias
      .split(/[,，、;；]/)
      .map(norm)
      .filter(Boolean);
  let fields = [name, ...tags];
  if (
    core === "笔" &&
    fields.some((f) => concepts[0].some((v) => f.includes(v)))
  )
    return 0;
  let namedColor = name.match(colors)?.[0];
  if (
    color &&
    namedColor &&
    !namedColor.includes(color) &&
    !color.includes(namedColor) &&
    !name.includes(color)
  )
    return 0;
  if (name === term || tags.includes(term)) return 110;
  if (name.includes(term)) return 102;
  if (fields.some((f) => f.includes(rest))) return 94;
  if (color && !fields.some((f) => f.includes(color))) return 0;
  if (!core) return color ? 50 : 0;
  if (fields.some((f) => f.includes(core))) return 85;
  let match = variants.some((v) => fields.some((f) => f.includes(v)));
  if (match) return 75;
  // 对齐型号和品牌等多段组合，要求每段都有依据。
  let tokens =
    core.match(/[a-z]+[0-9.]*|[0-9.]+[a-z]*|[\u4e00-\u9fff]+/g) || [];
  if (
    tokens.length > 1 &&
    tokens.join("") === core &&
    tokens.every((t) => fields.some((f) => f.includes(t)))
  )
    return 68;
  return 0;
}
