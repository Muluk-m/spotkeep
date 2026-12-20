const names =
  "人 自行车 汽车 摩托车 飞机 公交车 火车 卡车 船 红绿灯 消防栓 停车标志 停车计时器 长椅 鸟 猫 狗 马 羊 牛 大象 熊 斑马 长颈鹿 背包 雨伞 手提包 领带 行李箱 飞盘 滑雪板 单板滑雪板 球 风筝 棒球棒 棒球手套 滑板 冲浪板 网球拍 瓶子 高脚杯 杯子 叉子 餐刀 勺子 碗 香蕉 苹果 三明治 橙子 西兰花 胡萝卜 热狗 披萨 甜甜圈 蛋糕 椅子 沙发 盆栽 床 餐桌 马桶 电视 笔记本电脑 鼠标 遥控器 键盘 手机 微波炉 烤箱 烤面包机 水槽 冰箱 书 时钟 花瓶 剪刀 玩具熊 吹风机 牙刷".split(
    " ",
  );
const labels =
  "person|bicycle|car|motorcycle|airplane|bus|train|truck|boat|traffic light|fire hydrant|stop sign|parking meter|bench|bird|cat|dog|horse|sheep|cow|elephant|bear|zebra|giraffe|backpack|umbrella|handbag|tie|suitcase|frisbee|skis|snowboard|sports ball|kite|baseball bat|baseball glove|skateboard|surfboard|tennis racket|bottle|wine glass|cup|fork|knife|spoon|bowl|banana|apple|sandwich|orange|broccoli|carrot|hot dog|pizza|donut|cake|chair|couch|potted plant|bed|dining table|toilet|tv|laptop|mouse|remote|keyboard|cell phone|microwave|oven|toaster|sink|refrigerator|book|clock|vase|scissors|teddy bear|hair drier|toothbrush".split(
    "|",
  );
let model;
async function init() {
  const { FilesetResolver, ObjectDetector } =
    await import("./vendor/vision.mjs");
  return ObjectDetector.createFromOptions(
    await FilesetResolver.forVisionTasks("/vendor/wasm"),
    {
      baseOptions: { modelAssetPath: "/vendor/model.tflite" },
      scoreThreshold: 0.37,
      maxResults: 32,
    },
  );
}
export async function detect(image) {
  model ??= await init();
  const clamp = (v) => Math.max(0, Math.min(1, v));
  return model
    .detect(image)
    .detections.flatMap(({ boundingBox: b, categories: [c] }) => {
      if (!b || c.categoryName === "person") return [];
      const name = names[labels.indexOf(c.categoryName)] || c.categoryName;
      const x = clamp(b.originX / image.width),
        y = clamp(b.originY / image.height),
        w = Math.min(1 - x, b.width / image.width),
        h = Math.min(1 - y, b.height / image.height);
      return name && w > 0 && h > 0
        ? [
            {
              name,
              alias: c.categoryName,
              box: [x, y, w, h],
              score: c.score,
              on: false,
            },
          ]
        : [];
    });
}
