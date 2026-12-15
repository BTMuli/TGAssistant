/**
 * 千星奇域资源转换脚本
 * @since 2.7.0
 */

import path from "node:path";

import hutaoTool from "@hutao/hutao.ts";
import Counter from "@tools/counter.ts";
import logger from "@tools/logger.ts";
import fetchIconBuffer from "@utils/fetchIconBuffer.ts";
import { fileCheck, fileCheckObj } from "@utils/fileCheck.ts";
import fs from "fs-extra";
import sharp from "sharp";

import { imgDir, jsonDetailDir, jsonDir } from "./constant.ts";
import supplement from "./supplement.json" with { type: "json" };

logger.init();
Counter.Init(`[components][gachaB][convert]`);
logger.default.info(`[gachaB][convert] 执行 convert.ts`);

fileCheckObj(jsonDir);
fileCheckObj(imgDir);
const rawHutao = hutaoTool.read<TGACore.Plugins.Hutao.Beyond.RawBeyondItem>(
  hutaoTool.enum.file.Beyond,
);
// Metadata 未提供部分动作和表情图标，按物品 ID 补充已核对的静态资源名。
const interactionIcons: Readonly<Partial<Record<number, string>>> = supplement.interactionIcons;
const convertData: Array<TGACore.Components.Gacha.GachBMeta> = [];

for (const item of rawHutao) {
  const type = getItemType(item.Type);
  if (Number(type) === item.Type) continue;
  let icon = item.Icon;
  let name = item.Name ?? "";
  if (type.startsWith("装扮")) {
    // 保留旧版眼眶的装扮名称，兼容既有颂愿记录。
    if (supplement.legacyFaceIds.includes(item.Id)) name = name.replace("眼眶·", "装扮·");
    const nameStart = ["部件形录", "套装形录", "男性装扮", "女性装扮"];
    if (!nameStart.some((i) => name.startsWith(i))) continue;
  } else {
    icon ??= interactionIcons[item.Id];
    if (!icon) continue;
  }
  if (icon === undefined && item.Id.toString().startsWith("27")) {
    const iId = item.Id - 10000;
    const iFind = rawHutao.find((i) => i.Id === iId);
    if (iFind) {
      if (item.Name.startsWith("部件形录")) {
        icon = iFind.Icon;
      } else {
        icon = iFind.Icon?.replace("Girl", "Optional");
      }
    } else logger.console.warn(`[components][gachaB][convert] 未找到${item.Id} ${item.Name}的图标`);
  }
  const res: TGACore.Components.Gacha.GachBMeta = {
    id: item.Id.toString(),
    name,
    icon: icon ?? "",
    type: type,
    rank: item.RankLevel,
  };
  convertData.push(res);
}
Counter.End();
convertData.sort((a, b) => Number(a.id) - Number(b.id));
await fs.writeJson(jsonDetailDir.out, convertData);

Counter.addTotal(convertData.length);
for (const info of convertData) {
  await convertImg(info.icon, info.name);
}

Counter.End();
Counter.Output();

logger.default.info(`[components][gachaB][convert] 数据转换完成，耗时${Counter.getTime()}`);
Counter.EndAll();

/**
 * 按图标类型读取千星奇域图片并转换为 WebP。
 * @since 2.7.0
 * @param icon - 图标名称
 * @param name - 物品名称
 */
async function convertImg(icon: string, name: string): Promise<void> {
  if (icon === "") {
    logger.default.warn(`[components][gachaB][convert] ${name} 图标为空，跳过`);
    Counter.Skip();
    return;
  }
  const oriPath = path.join(imgDir.src, `${icon}.png`);
  const savePath = path.join(imgDir.out, `${icon}.webp`);
  if (fileCheck(savePath, false)) {
    logger.console.mark(`[components][gachaB][convert] ${name} ${icon}.webp 已转化，跳过`);
    Counter.Skip();
    return;
  }
  let oriIcon: string | Buffer = oriPath;
  if (!fileCheck(oriPath, false)) {
    const directory = icon.startsWith("UI_UGC_ActionIcon_")
      ? "UGCActionIcon"
      : icon.startsWith("UI_UGC_Emoji_")
        ? "UGCEmoji"
        : "BeydAvatar";
    try {
      oriIcon = await fetchIconBuffer(directory, `${icon}.png`);
    } catch (error) {
      logger.default.warn(`[components][gachaB][convert] ${name} ${icon}.png 查找失败`);
      logger.default.error(error);
      Counter.Fail();
      return;
    }
  }
  await sharp(oriIcon).webp().resize(512, 512).webp().toFile(savePath);
  logger.console.info(`[components][gachaB][convert] ${name} ${icon}.webp 转换成功`);
  Counter.Success();
}

/**
 * 获取类型
 * @param typeNum - 类型
 * @returns 转换后的类型
 */
function getItemType(typeNum: number): string {
  const typeMap: Record<string, string> = {
    1: "装扮部件",
    2: "装扮套装",
    3: "装扮形录",
    6: "互动动作",
    5: "互动表情",
  };
  return typeMap[typeNum] ?? typeNum;
}
