# Elden Ring 四大高级计算器｜一次性最终验收结算（2026-11-02）

> **本文件取代“每轮剩余四大类”的模糊说法。** 状态基于主分支已验收数据和 PR #178 新增的独立双浏览器对照，是**可举证功能范围**，不是任意输入的游戏客户端认证。用户已要求不要再反复核对同一批项目，因此本结算把四个模块逐个标记为：已完成的限定功能、被阻塞的完整功能、阻塞解除所需的新证据。此后**不再用重新核对同一组输入冒充推进进度**。
>
> **最终判定：4/4 模块具有可用的限定功能，0/4 模块得到完整 Tarnished.dev v1.17 等效验收。当前游戏客户端实机认证不属于本轮数值验收条件。** 本轮不是把无法取得的证据编造成通过；“一轮结算完毕”和“所有算法都正确”是两个不同结论。

## 本轮唯一数值标准（用户 2026-11-02 再次确认）

**唯一比较对象为 Tarnished.dev 公开显示的 v1.17 界面结果。** 这是“本站与参考网站对标”，不是当前客户端真实性验证，也不是对照其他计算器或数据源。具体执行以 [TARNISHED_ONLY_NUMERICAL_ACCEPTANCE_POLICY_20261101.md](./TARNISHED_ONLY_NUMERICAL_ACCEPTANCE_POLICY_20261101.md) 为准。

- `MATCH`：同一个 v1.17 UI 版本、同一身份/装备池、角色八属性、升级与质变、效果勾选状态、目标/动作/限制参数下，两次独立真实浏览器读取完全一致，且本项目独立计算输出相等。
- `MISMATCH`：相同可观察输入下，两次稳定的参考站结果与本项目不同，保留失败证据并阻断该配置的数值对标认证。
- `UNOBSERVABLE`：参考站没有显示相关输入、输出、版本或必要的候选池/动作表。**不计为通过，也不计为不一致**；不得通过数学自洽或复制参考数字强行转成 MATCH。
- `LOCAL_ONLY`：本站自己的公式/穷举/状态联动经单元测试，但还没有对应双浏览器同输入结果。不得宣传完全对标。
- `OUT_OF_SCOPE`：参考站 v1.17 不提供的、用户未要求额外审核的当前客户端机制和第三方数据正确性；游戏客户端黄金样本为零只记录透明性，不阻塞单独的 v1.17 对标 PASS。
- 本轮要求对每个**实际可观察的参考站功能范围**逐个核对；不把 37 个法术场景或少量 Armor/Build 样本外推为整个引擎 100% 一致。参考站不暴露的模式应诚实地降级或单列，而不是用缺失客户端证据代替站点对标工作。

## 1. 最终矩阵：每类只保留一个明确判定

| 模块 | 已通过、可以如实描述 | 尚未验收，必须停止全功能准确宣传 | 最小新增证据（不是重复测试） | 决策 |
| --- | --- | --- | --- | --- |
| Armor Optimizer | 本地四槽、13 指标加权、约束、精确 Top5，与独立穷举 oracle 一致；限定 Poise=70 的来源显示结果已记录 | 参考站 **真实 Top5 排序与并列**、全 DLC 候选集、13 指标评分权重语义、条件装备效果 | 同一 v1.17 参考版本、相同输入与候选池的 **Top5 完整名次、得分、重量、并列** 观察 | **局部算法可用；完整参考排序 NOT CERTIFIED** |
| Damage Calculator | 用户手填 AR 通道、目标防御/减伤、逐击动作倍率、动画帧，确定性地输出每段伤害和理论 DPS；3 个乌奇刀 AR 场景直接观测 | 指定真实敌人、NG+/PvP、技能动作帧数与倍率、游戏内伤害和参考站 DPS 完整同输入一致性 | 参考站可观察的同输入敌人、动作、帧数与 DPS 显示值；无法观测的输入标记 UNOBSERVABLE | **手动模型可用；真实敌人 DPS NOT CERTIFIED** |
| Spell Calculator | **37/37 个受限场景**：Pebble 24、Great Shard 3、Swift Shard 3、Glintstone Arc 3、Comet 普通 2、蓄力 Comet 主弹体 2，均与两次独立浏览器读取的 v1.17 参考站显示数值一致 | 仅五种法术六种模式；其他法术/祷告/法器、各类 Buff、非零敌方防御、不属于参考站输出的机制不作站点对标结论 | 新法术/法器可用参数、明确版本、Tarnished.dev v1.17 同输入可观察结果与各法术的对应效果阶段 | **37 个有限场景可用；整个法术体系 NOT CERTIFIED** |
| Build Planner | 10 起始职业、360 个裸体基础数值场景、14 独立护符、5 个护符组合；Wretch10 同时选择 Godrick's Great Rune 与 Intelligence-knot Tear，实际**四组激活开关**经双浏览器核对：OFF/OFF 八属性 10；ON/ON 为 **15/15/15/15/15/25/15/15**。另加 Starscourge Heirloom 的四组混搭状态也已双浏览器核实。 | 任意护甲/护符/增益混搭、HP/AR/防御等下游变化；更重要的是两个 Activate 开关均已实际操作，不能将历史“OFF/OFF +5/+10”错误记录作为数字证据 | Tarnished.dev v1.17 激活控件和跨类组合可见输出的同输入双次观察 | **限定选中场景可用；任意效果叠加 NOT CERTIFIED** |

## 2. 已结案的数据不得再为了“刷新数量”重复核对

- **487/487** 武器重量；**460/487** 可观察的最低需求，余 **27** 在对照 UI 不可观察（不可填 0 或记成数值错误）。
- 旧护甲 **549/568** 重量与 Poise 可观察，余 **19** 为不可用、重复或分类问题；**515** 件原始/补充的 12 字段按已验证的上下文使用。
- **10/10** 初始职业、**360** 条已观察的裸体基础数值。
- **62** 组法术参考站同输入对照场景涉及 **7 种法术**，其中 Comet 普通/蓄力分开统计；不可冒充 37 种法术或游戏内实机样本。
- 14 个护符单选、5 组护符组合、3 个 Standard Uchigatana +25 AR 对标限于其记录场景。
- 对原始参考站不可显示的数据，不得无限重跑，直到“碰巧出现数字”。这属于 **UI_UNOBSERVABLE**，不是待优化的程序 bug。

## 3. 阻塞按证据类型结案，禁止下一轮再套相同小样本

### A. 缺原始参数（需要新来源，不是继续换 INT 数字）

- Armor：完整 DLC 来源与参考 Top5 评分/并列规则。
- Damage：命名敌人的各物理/属性防御、抗性、NG/PvP、招式逐击运动倍率与可复现动画时间。
- Spell：其他魔法/祷告/圣印记的攻击参数、Buff 和计数方式。
- Build：效果作用阶段、同类互斥/叠加规则、激活持续时间、装备引起的属性与防御派生变化。

### B. 参考站本身没有提供对照输入

Tarnished.dev v1.17 Spell 页明确以敌人**零防御和零抗性**计算，没有非零敌方输入。非零防御场景在这一个参考站 **不可观察**，本站独立公式仍只能标为估算，不能将数学自洽算作参考站通过。

### C. 参考 UI“选中”不等于真实游戏“激活”

已经用真实浏览器操作两次核验：OFF/OFF=八属性10，ON/ON=15/15/15/15/15/25/15/15。旧“未激活却加属性”被判定为冲突资料，已撤销验收资格。另新增 Starscourge Heirloom + 大卢恩 + 露滴四组开关状态（共32个独立复算属性），均与参考站匹配。游戏客户端 Rune Arc 时长、其他混搭不属于已证实范围。

### D. 游戏客户端不是本轮额外的数值标准

本轮只对照 **Tarnished.dev 公开 v1.17 UI**。不要求当前客户端 App 1.17.2 / Regulation 1.17.3 实机样本作为本轮数值 MATCH 的前置条件。不得把“本站与参考站一致”误写为“已证实游戏内真实伤害”；软件/数据授权与公开上线条件独立处理。

## 4. 一次性验收执行门槛（CI 统一入口）

- `npm run check`：保留原有全部回归、源码完整性和构建检查。
- `node scripts/check-four-engine-final-disposition.mjs`：**新增一次性总闸**，实际调用限定法术查询（原 18+4+2 加上新增 3+3+3+2+2 场景）、选中大卢恩+露滴的独立效果模块和手动逐击伤害数学；核实未观测场景会拒绝标识为实证；验证四类验收文件中仍保留未经核证的明确状态。
- 不把 `CI green` 当作已获得缺失的游戏数据。CI 只能证明现有精确样本未退化、项目没有误宣称全游戏正确。
- `public/v117-verification-closure.json` 是机器可读、统一状态表；`public/validation-status/` 面向用户展示。此前 `docs/FOUR_ENGINE_REAL_SITE_ACCEPTANCE_20261102.md` 的早期五点 spell INT25/50 误差记录属于**修正前历史研究快照**，不能与最新 37 组一致结论混为一谈。

## 5. 最终决策与重新开启条件

**结算目标完成：** 四类已经统一判断，已有功能有真实算法与验收；没有证据的全部做了明确的“未认证/不发布为准确”。**完全实现/完全对标并未完成**，也不可能仅凭再次运行同一来源/同一数据解决。

除非取得了**新的、合法且可独立核对的游戏数据或实机录像/截图黄金样本**，或取得此前尚未检查、但 v1.17 参考站**实际可观察**的新输入/输出组合，今后不再把这四大类作为“下一轮原样重查”的循环任务。补充新能力时仅为**新证据对应的具体功能**提 PR，不修改已封存的旧样本。

项目部署仍遵守零付费 API、纯静态 Cloudflare Pages、未经认证的高级研究页继续 `noindex` 的原则。

## 2026-11-02 CORRECTION / SUPERSEDES SELECTED-ONLY RUNE AND PHYSICK PROOF

The above earlier `OFF/OFF => 15/.../25` **selected-only reading is NOT numerically accepted anymore**. New live double-Chromium run [41376804251](https://github.com/garrison2025/Elden-Ring/actions/runs/41376804251) genuinely clicked and captured all four source-site activation states. OFF/OFF = all base 10, HP414/FP78/Stamina96/Load48.2; ON/OFF = all 15, HP522/FP95/Stamina105/Load56.1; OFF/ON = INT20 with other stats10, and ON/ON = INT25 with other stats15. Source physical and magic defenses also captured; `public/src/v117-build-activation-reference.mjs` independently reproduces all four scenarios. Retire historical run 41368151680 as **CONTRADICTED BY NEW EXACT CONTROLS** rather than counting it as a MATCH. This is reference-site activation, NOT claim of 1.17.3 game-client effects or every Rune/Tear combination.
