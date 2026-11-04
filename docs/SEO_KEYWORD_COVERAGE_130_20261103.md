# Elden Ring 130 关键词逐词上线覆盖审计｜2026-11-03

> **2026-11-04 最新生产索引调整：29 个可索引页面 + 3 个 noindex 研发页面。** 已对 `/weapon-data-workbench/`（高级武器参数浏览/强化与质变源数据工作台）和 `/weapon-source-review/`（72 武器来源记录与 8 件武器、9 个字段的证据冲突对照）增加可读的独立内容，纳入生产白名单、Canonical 与 Sitemap。仍排除 `/weapon-ar-lab/`、`/weapon-ar-validation/`、`/game-evidence-queue/`，所有预览页 noindex。**下方 27/5 为历史记录，不是当前实施目标**。130 条历史关键词及其 Volume/KD 未改；Google 收录和排名尚未核验。详情：`docs/PUBLIC_WEAPON_SOURCE_SEO_RELEASE_20261104.md`。

> **2026-11-04 护符功能补充：** `/talismans/` 增加现有 14 组单独观测的 Wretch 10 护符 A/B 数值差异比较；`/build-planner/` 允许用户显式选择其中一件加入第一个空护符槽，检查重复、同系列互斥与槽位占用。不会将两件单独观测的数值相加、不会编造当前版本排行，不会改动 130 个词的历史数据、映射和页面总量。详见 `docs/TALISMAN_COMPARISON_BUILD_PICKER_20261104.md`。此项功能上线前后均**不能替代 GSC 实际点击/曝光验证**。

> **2026-11-04 补正来源模型更新：** 在原 `/spell-scaling-calculator/` 增加第二种、明确 opt-in 的计算模式：访客先加载本地 12 圣印记 / 20 法杖目录，再手动请求固定提交的公开 v1.17 参数文件（3296 变体，上限 16MB），读取真实强化倍率、修正曲线及 `Holy=4`／`Magic=1` 的来源补正算法；可以对同类别两件法器在独立强化等级下进行 B−A 比较。不自动填入上方游戏实测 Incant Scaling；未在当前 Regulation 1.17.3 客户端逐项实测，不能宣称当前版本数值准确、真实祷告伤害或最强法器。原关键词数据、映射及 27/5 索引策略不变，GSC 效果仍待验证。详见 `docs/PINNED_V117_CATALYST_SCALING_20261104.md`。

> **2026-11-04 法器需求联动更新：** 在现有 `/build-planner/` → `/spell-scaling-calculator/` 内新增完整 8 属性校验链接、12 件 Sacred Seals + 20 根 Glintstone Staffs 的本地历史来源装备需求筛选和 DLC 约束。必须用户点击才加载 487 条目录。可选满足条件的圣印记填入现有手动 Incant Scaling A/B，切换角色属性与所选圣印记时清除旧数值。**这不是当前版本圣印记补正、法杖补正或祷告伤害自动计算，也没有新增关键词页面或排名数据。** 详见 `docs/BUILD_CATALYST_32_REQUIREMENTS_20261104.md`。

> **2026-11-04 索引安全更新（本条优先于下方历史 32/32 记录）：** 原 32 个可访问 HTML 页面仍保留，正式生产构建改为 **27 个可索引用户任务页面 + 5 个 noindex 研发页面**。保留的研发页面为 `/game-evidence-queue/`、`/weapon-ar-lab/`、`/weapon-ar-validation/`、`/weapon-data-workbench/`、`/weapon-source-review/`，不纳入 sitemap。130 个关键词承接 URL 不变；这些研究页面本身不负责承接原关键词。此更改不触及 Cloudflare 自动分配域名及其配置，亦不证明 Google 实际收录或当前版本游戏内计算准确。

> **口径说明**：此文件是对用户提供的 **67 条美国核心词 + 63 条市场未知的历史辅助词** 的逐行去漏与落地页检查。保留旧 Volume/KD，不是重新查询的数据；没有 GSC 排名、收录或搜索点击证据。词与 URL 形成映射不代表特定排名、更不等于功能全部满足。**不得将相关关键词 Volume 直接相加当流量预测。**

## 最新网站范围

- 生产索引允许的 HTML 页面由 **25 个增加至 32 个**；七个新增、具有各自任务的 URL 为 `/weapons/`、`/armor/`、`/talismans/`、`/spells/`、`/great-runes/`、`/builds/`、`/spell-scaling-calculator/`。
- **原计划 URL 存在性**：核心 **67/67**，辅助 **63/63**（其中 3 条辅助词按用户意图更新了首选承接页；原始历史计划列仍保留）。
- **功能与数据完成度**：不能声称 130/130 全部完成。战斗数值、最佳武器排名、完整护甲/护符/祷告图鉴与自动圣印记升级曲线仍缺真实完整源数据。
- `/spell-scaling-calculator/` 目前是**手动输入游戏显示 Incant Scaling**的 A/B 对比，不是自动由 FAI/ARC/强化等级计算精确 Sacred Seal Scaling。
- “最佳 Build”、“最佳武器”和“2026 Tier List”等较宽泛关键词**没有可靠的性能或游戏版本排名证据**；现阶段只能引导已公开的源数据和原创、可复算示例，不虚构榜单。
- 主站 SEO：最新正式构建约束为 **27 个可索引用户任务页面 + 5 个 `noindex` 研发页面**；预览分支全部 `noindex`。下方 32/32 表述属历史阶段记录。实际 Google 收录量、曝光、点击未知，不将构建通过当排名提升。

## URL 分组和适用范围

| 页面 | 原始关键词组 | 当前功能 | 未完成/限制 |
|---|---|---|---|
| `/weapons/` | weapons / best weapons / weapon tiers | 487 武器与盾牌来源目录，类型/名称/需求搜索 | 不存在有依据的武器实战 Tier List；冲突字段保留 |
| `/armor/` | armor / armor sets | 568 件按需加载护甲筛选，静态十种 Poise 参考组合 | 并非完整当前版本游戏图鉴与最佳搭配 |
| `/talismans/` | talismans / legendary talismans | 14 项二次参考站采样与名称筛选 | 不是所有护符、位置与完整叠加数据 |
| `/spells/` | incantations / sorceries / spells | 7 种法术参数与手动 FP 预算 | 不支持全部祷告及自动圣印记提升 |
| `/great-runes/` | great runes | 6 个有来源的效果说明与 Godrick 8 属性开关 | 只有 Godrick +5 交互模型，其余无数值模拟 |
| `/builds/` | builds / Strength / Faith / Bleed | 7 套可复算的职业与属性方案 | 不编造装备、伤害或最佳 PvP/PvE 强度 |
| `/spell-scaling-calculator/` | seal calculator | 两个玩家提供的 Incant Scaling 数字对比 | 不支持未获参数数据的圣印记自动属性曲线 |
| 既有工具页 | build, rune, class, equip, AR, damage, stat, armor, softcaps | 按各自页面功能交付 | 参见 `/validation-status/` 独立数据与准确性边界 |

## 一、美国市场 67 个核心词：历史 Volume / KD 与当下承接 URL

| # | 原始关键词 | 美国历史 Volume | 美国历史 KD | 原计划 URL（现存在） | 当前能力口径 |
|---:|---|---:|---:|---|---|
| 1 | elden ring build calculator | 4,400 | 25 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 2 | elden ring build planner | 1,900 | 19 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 3 | elden ring build calc | 880 | 23 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 4 | elden ring character builder | 480 | 22 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 5 | elden ring build maker | 390 | 16 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 6 | elden ring planner | 390 | 16 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 7 | eldenring build planner | 210 | 16 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 8 | elden ring builder | 2,400 | 21 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 9 | build calculator elden ring | 110 | 17 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 10 | elden ring builds calculator | 110 | 14 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 11 | elden ring character planner | 1,600 | 12 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 12 | character planner elden ring | 70 | 26 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 13 | elden ring build creator | 70 | 18 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 14 | elden ring build optimizer | 110 | 24 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 15 | build planner elden ring | 40 | 20 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 16 | eldenring builder | 40 | 19 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 17 | elden ring build generator | 90 | 7 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 18 | elden ring calculator | 1,000 | 11 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 19 | elden ring calc | 170 | 8 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 20 | elden ring optimizer | 40 | 15 | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 21 | elden ring build website | 170 | — | `/build-planner/` | 已承接配点、等级、符文计划；不是自动最优构筑生成器 |
| 22 | elden ring weapon calculator | 2,400 | 18 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 23 | elden ring ar calculator | 880 | 11 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 24 | elden ring attack rating calculator | 320 | 14 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 25 | ar calculator elden ring | 210 | 4 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 26 | elden ring weapon ar calculator | 110 | 9 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 27 | elden ring ar | 90 | 20 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 28 | elden ring weapon calc | 70 | 11 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 29 | elden ring weapons calculator | 70 | 4 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 30 | weapon calculator elden ring | 110 | 5 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 31 | elden ring scaling calculator | 40 | 15 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 32 | elden ring weapons comparison | 40 | 18 | `/weapon-compare/` | 部分：来源限定 AR 对比；非最新实战伤害榜单 |
| 33 | elden ring ar calc | 210 | 17 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 34 | elden ring weapons comparison table | 70 | 19 | `/weapon-compare/` | 部分：来源限定 AR 对比；非最新实战伤害榜单 |
| 35 | elden ring weapon comparison table | 40 | 26 | `/weapon-compare/` | 部分：来源限定 AR 对比；非最新实战伤害榜单 |
| 36 | elden ring weapon scaling calculator | 50 | 3 | `/weapon-ar-calculator/` | 部分：v1.17 参考 AR；最新游戏验证及数据许可未完成 |
| 37 | elden ring damage calculator | 1,000 | 3 | `/damage-calculator/` | 部分：用户输入防御与动作；真实游戏认证待完成 |
| 38 | elden ring damage calc | 170 | 8 | `/damage-calculator/` | 部分：用户输入防御与动作；真实游戏认证待完成 |
| 39 | damage calculator elden ring | 90 | 8 | `/damage-calculator/` | 部分：用户输入防御与动作；真实游戏认证待完成 |
| 40 | elden ring weapon damage calculator | 140 | 7 | `/damage-calculator/` | 部分：用户输入防御与动作；真实游戏认证待完成 |
| 41 | elden ring weapons damage calculator | 50 | 8 | `/damage-calculator/` | 部分：用户输入防御与动作；真实游戏认证待完成 |
| 42 | elden ring level calculator | 1,000 | 13 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 43 | elden ring rune calculator | 720 | 9 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 44 | elden ring lvl calculator | 210 | 6 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 45 | elden ring leveling calculator | 140 | 10 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 46 | rune calculator elden ring | 320 | 11 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 47 | level calculator elden ring | 90 | 8 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 48 | elden ring level calc | 50 | 6 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 49 | elden ring level calculator stats | 40 | 13 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 50 | elden ring level up calculator | 40 | 10 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 51 | elden ring rune calc | 90 | 5 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 52 | elden ring rune level calculator | 90 | 8 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 53 | elden ring runes per level calculator | 70 | 5 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 54 | elden ring rune cost calculator | 50 | 12 | `/level-rune-calculator/` | 已承接等级与符文算术 |
| 55 | elden ring stat calculator | 480 | 16 | `/stat-calculator/` | 部分：Wretch 单轴 HP/FP/耐力/负重；混合属性验证有限 |
| 56 | elden ring stats calculator | 170 | 18 | `/stat-calculator/` | 部分：Wretch 单轴 HP/FP/耐力/负重；混合属性验证有限 |
| 57 | elden ring stat calc | 90 | 18 | `/stat-calculator/` | 部分：Wretch 单轴 HP/FP/耐力/负重；混合属性验证有限 |
| 58 | elden ring starting class optimizer | 140 | 24 | `/class-optimizer/` | 已承接起始职业成本比较 |
| 59 | elden ring class optimizer | 170 | 19 | `/class-optimizer/` | 已承接起始职业成本比较 |
| 60 | elden ring equip load calculator | 390 | 23 | `/equip-load-calculator/` | 已承接负重、翻滚阈值 |
| 61 | elden ring armor optimizer | 90 | 0 | `/armor-optimizer/` | 部分：手动与按需加载护甲数据；非完整游戏优化证明 |
| 62 | elden ring weight calculator | 210 | 15 | `/equip-load-calculator/` | 已承接负重、翻滚阈值 |
| 63 | elden ring armor calculator | 70 | 11 | `/armor-optimizer/` | 部分：手动与按需加载护甲数据；非完整游戏优化证明 |
| 64 | equip load calculator elden ring | 140 | 17 | `/equip-load-calculator/` | 已承接负重、翻滚阈值 |
| 65 | elden ring equipment load calculator | 70 | 24 | `/equip-load-calculator/` | 已承接负重、翻滚阈值 |
| 66 | elden ring endurance calculator | 90 | 25 | `/equip-load-calculator/` | 已承接负重、翻滚阈值 |
| 67 | elden ring seal calculator | 40 | 15 | `/spell-scaling-calculator/` | 部分：手填双圣印记 Incant Scaling 对比；不支持自动升级曲线 |

## 二、市场未知的 63 个辅助词：历史 Volume / KD 与当下承接 URL

| # | 原始关键词 | 原始历史 Volume（市场未注明） | 原始 KD | 旧计划 URL | 新首选 URL | 当前能力口径 |
|---:|---|---:|---:|---|---|---|
| 1 | elden ring armor | 5,400 | 17 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 2 | elden ring armor sets | 4,400 | 21 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 3 | armor sets elden ring | 1,300 | 26 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 4 | armours elden ring | 1,300 | 23 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 5 | elden ring armors | 1,300 | 17 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 6 | best armor elden ring | 880 | 28 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 7 | elden ring armor for a dark lord | 880 | 20 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 8 | elden ring armor sets for a dexterous samurai | 880 | 24 | `/armor/` | `/armor/` | 部分：568 件可按需加载并按重量/Poise 查询；最佳套装未验证 |
| 9 | elden ring build | 1,600 | 26 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 10 | elden ring strength build | 1,600 | 18 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 11 | elden ring faith build | 1,300 | 24 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 12 | bleed build elden ring | 1,000 | 21 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 13 | elden ring build tier list 2026 | 1,000 | 12 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 14 | elden ring samurai build | 1,000 | 25 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 15 | faith build elden ring | 1,000 | 25 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 16 | fun elden ring builds | 1,000 | 23 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 17 | strength build elden ring | 1,000 | 23 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 18 | best bleed build elden ring | 880 | 23 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 19 | blasphemous blade elden ring build | 880 | 21 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 20 | elden ring frenzied samurai bleed build | 880 | 25 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 21 | elden ring mage build | 880 | 21 | `/builds/` | `/builds/` | 部分：7 套可复算属性示例；非完整攻略或年度梯队榜 |
| 22 | elden ring weapons | 18,100 | 27 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 23 | weapons elden ring | 4,400 | 25 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 24 | elden ring great runes | 3,600 | 29 | `/great-runes/` | `/great-runes/` | 部分：6 项大卢恩资料与 Godrick 启动效果；其他效果未模拟 |
| 25 | great runes elden ring | 2,400 | 23 | `/great-runes/` | `/great-runes/` | 部分：6 项大卢恩资料与 Godrick 启动效果；其他效果未模拟 |
| 26 | bleed weapons elden ring | 1,300 | 18 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 27 | faith weapons elden ring | 1,300 | 24 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 28 | best elden ring weapons | 1,000 | 26 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 29 | colossal weapons elden ring | 1,000 | 20 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 30 | all weapons elden ring | 880 | 26 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 31 | elden ring talismans | 6,600 | 28 | `/talismans/` | `/talismans/` | 部分：14 项 v1.17 单物品观测；非全护符完整叠加 |
| 32 | elden ring incantations | 5,400 | 20 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 33 | incantations elden ring | 3,600 | 20 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 34 | talismans elden ring | 3,600 | 27 | `/talismans/` | `/talismans/` | 部分：14 项 v1.17 单物品观测；非全护符完整叠加 |
| 35 | elden ring sorceries | 2,900 | 28 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 36 | elden ring spells | 2,900 | 19 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 37 | best staff elden ring | 2,400 | 20 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 38 | elden ring seals | 1,900 | 27 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 39 | best incantations elden ring | 1,600 | 29 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 40 | best talismans elden ring | 1,600 | 29 | `/talismans/` | `/talismans/` | 部分：14 项 v1.17 单物品观测；非全护符完整叠加 |
| 41 | all legendary talismans elden ring | 1,300 | 19 | `/talismans/` | `/talismans/` | 部分：14 项 v1.17 单物品观测；非全护符完整叠加 |
| 42 | how to use incantations elden ring | 1,300 | 23 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 43 | legendary talismans elden ring | 1,300 | 17 | `/talismans/` | `/talismans/` | 部分：14 项 v1.17 单物品观测；非全护符完整叠加 |
| 44 | seals elden ring | 1,000 | 23 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 45 | all talismans elden ring | 880 | 27 | `/talismans/` | `/talismans/` | 部分：14 项 v1.17 单物品观测；非全护符完整叠加 |
| 46 | best spells elden ring | 880 | 20 | `/spells/` | `/spells/` | 部分：7 种法术 FP 案例；非完整祷告/法术图鉴 |
| 47 | elden ring soft caps | 3,600 | 26 | `/soft-caps/` | `/soft-caps/` | 已提供软上限来源说明；泛化 Poise/配点意图须改派专页 |
| 48 | elden ring stats | 1,900 | 25 | `/soft-caps/` | `/soft-caps/` | 已提供软上限来源说明；泛化 Poise/配点意图须改派专页 |
| 49 | pve poise breaks elden ring | 1,000 | 20 | `/soft-caps/` | `/armor-optimizer/` | 部分：以手工/来源护甲优化目标查 Poise |
| 50 | what does dex do in elden ring | 1,000 | 19 | `/soft-caps/` | `/soft-caps/` | 已提供软上限来源说明；泛化 Poise/配点意图须改派专页 |
| 51 | when does intelligence peak elden ring | 1,000 | 27 | `/soft-caps/` | `/soft-caps/` | 已提供软上限来源说明；泛化 Poise/配点意图须改派专页 |
| 52 | elden ring poise | 880 | 23 | `/soft-caps/` | `/armor-optimizer/` | 部分：以手工/来源护甲优化目标查 Poise |
| 53 | elden ring respec | 880 | 22 | `/soft-caps/` | `/respec-planner/` | 已支持同等级属性重分配 |
| 54 | elden ring stat caps | 880 | 27 | `/soft-caps/` | `/soft-caps/` | 已提供软上限来源说明；泛化 Poise/配点意图须改派专页 |
| 55 | elden ring best weapons | 2,900 | 22 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 56 | best strength weapons elden ring | 2,400 | 24 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 57 | elden ring weapon tier list | 1,900 | 21 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 58 | best dex weapons elden ring | 1,600 | 22 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 59 | best faith weapons elden ring | 1,600 | 26 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 60 | best weapons elden ring | 1,600 | 21 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 61 | best dexterity weapons elden ring | 1,300 | 25 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 62 | best str weapons elden ring | 1,300 | 16 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |
| 63 | elden ring weapons tier list | 1,000 | 14 | `/weapons/` | `/weapons/` | 部分：487 条武器/盾牌社区目录；不产生最佳/流派排名 |

## 已完成代码与发布检查

1. `scripts/keyword-hubs.mjs` 从既有来源派生七个独立、可索引的静态 HTML；普通浏览器在不开 JS 时仍能阅读关键词相关表格、示例和引用。
2. `public/src/keyword-hubs-client.mjs` 对本地武器目录与访客**手动选择**的外部护甲源执行搜索；为护符、法术 FP、大卢恩激活、Build 和 Incant Scaling 提供独立用户交互。
3. `scripts/audit-search-seo.mjs`、`tests/seo-release-gate-end-to-end.test.mjs`、`scripts/verify-deployment-artifact.mjs` 严格检查 32 URL 的 canonical、robots、sitemap 和内链，不重复建立毫无差异的同义关键词门页。
4. `.github/workflows/seo-keyword-hub-smoke.yml` 在免费的 Chromium 环境下实测七个入口与 375px 手机布局，不向第三方页面自动上传用户数据。
5. 用户侧核验应关注真实游戏数据差异与表格来源，而不是把“所有原计划 URL 不再 404”解释为搜索流量一定增长。

## 后续仅可基于真实证据继续完善

- 完整护符/祷告图鉴：逐条确认原始来源、版本、字段权利后再扩展；否则明示仅覆盖当前样本。
- 武器、Build 排名：需要一套定义清楚、可复算的强度/条件标准和独立证据，不能因为旧关键词 Volume 高就生成“best”文章。
- Sacred Seal 自动 Scaling：需要可重用且已合法核实的当前版本参数与实际客户端数值对照；在取得之前坚持玩家自填两个显示读数。
- GSC 及 CTR 按当前要求暂不处理，不据此给出虚构排名或流量承诺。
