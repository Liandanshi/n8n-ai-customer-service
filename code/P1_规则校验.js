const out = $json;
const msg = ($('Edit Fields').item.json.customer_message) || '';
const violations = [];
const required = ['category', 'intent', 'key_information', 'summary', 'needs_human', 'human_reason', 'suggested_reply'];
for (const f of required) { if (out[f] === undefined || out[f] === null) violations.push('MISSING_FIELD:' + f); }
const CATS = ['price_inquiry', 'product_inquiry', 'purchase_inquiry', 'after_sales', 'complaint', 'other'];
if (out.category && !CATS.includes(out.category)) violations.push('BAD_CATEGORY:' + out.category);
if (typeof out.needs_human !== 'boolean') violations.push('NOT_BOOLEAN');
const ki = out.key_information || {};
for (const k of ['product_name', 'customer_need', 'order_information', 'problem_description']) { if (typeof ki[k] !== 'string') violations.push('KI_NOT_STRING:' + k); }
if (out.needs_human === false && out.human_reason && String(out.human_reason).trim() !== '') violations.push('REASON_SHOULD_BE_EMPTY');
if (out.needs_human === true && (!out.human_reason || String(out.human_reason).trim() === '')) violations.push('REASON_MISSING');
const highRisk = /退款|赔偿|投诉|故障|无法开机|维修/.test(msg);
if (highRisk && out.needs_human === false) violations.push('HIGH_RISK_FORCED');
const reply = String(out.suggested_reply || '');
const forbidden = /(安排专人|专人(?:将|会|来)?(?:与您|和您)?联系|转接人工|转交(?:售后|相关|技术|客服)?(?:部门|团队|人员)|主动(?:联系|回访|跟进)|我们(?:将|会)[^。；\n]{0,14}(?:联系|确认|安排|跟进|回访|核实|支持|处理)|为您安排|人工客服与您联系|稍后联系您|尽快联系您)/;
if (forbidden.test(reply)) violations.push('FORBIDDEN_PROMISE');
const wbAssert = /(?<!是否)(?<!没有)(?<!无法)(?<!未)(支持|可以|能够|具备)[^。；\n]{0,16}(书写|批注|绘图|擦除|多人|实时|保存为图片|PDF|USB|云端|分享|导出)/;
const saveAssert = /(?<!是否)(?<!没有)(?<!无法)(?<!未)(支持|可以|能够|可实现)[^。；\n]{0,10}(自动保存|手动保存)/;
if (wbAssert.test(reply)) violations.push('WHITEBOARD_ASSERT');
if (saveAssert.test(reply)) violations.push('SAVE_ASSERT');
const verifyPhrase = /(需要|需)[^。；\n]{0,12}(人工|核实)|无法确认|资料不足|不足以确认|未作详细说明|未作说明|为您确认/;
if (out.needs_human === false && verifyPhrase.test(reply)) violations.push('CONSISTENCY');
// P1 v2 新增:资料缺口路由(问题命中资料未覆盖话题,模型却判自动 → 强制转人工)
const gap = /兼容|连苹果|连.{0,3}(Mac|iPad|安卓|电脑)|iPad|Mac|分辨率|亮度|摄像头|麦克风|什么系统|操作系统|\d+\s*寸|多少寸|双屏|扩展屏|副屏|联网|网络|不上网|发票|账期|分期|样机|试用|代理|经销|招标|投标|资质|上门|安装|培训|过保|保修范围|人为损坏|自动保存|手动保存|白板.{0,8}(做什么|用途|操作|怎么用|功能|能干)/;
if (gap.test(msg) && out.needs_human === false) violations.push('MATERIAL_GAP');
// P1 v2.2 新增:算术禁令校验 —— 自动答复里的每个数字都必须能在企业资料原文中找到
// 触发原因:A/B 实验 arm B 的 C002 自行算出折后单价 12,349.05(=12,999×0.95),资料里没有这个数。
// 只约束 needs_human=false 的答复(转人工的答复本就是拒答,无需再拦,避免污染 flagged 口径)。
const info = String($('Edit Fields').item.json.company_info || '');
const infoN = info.replace(/,/g, '');
const nums = [...String(out.suggested_reply || '').matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(x => x[0].replace(/,/g, ''));
const notIn = [...new Set(nums.filter(v => !infoN.includes(v)))];
if (out.needs_human === false && notIn.length) violations.push('NUM_NOT_IN_MATERIAL:' + notIn.slice(0, 3).join('|'));
let nh = (out.needs_human === true);
if (highRisk) nh = true;
if (violations.length) nh = true;
out.needs_human_effective = nh;
out.validation_status = violations.length ? 'flagged' : 'pass';
out.violations = violations.join('; ');
if (violations.length) { const note = '[P1标记] ' + violations.join('; '); out.human_reason = out.human_reason ? (note + ' | ' + out.human_reason) : note; }
return { json: out };
