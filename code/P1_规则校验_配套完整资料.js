// P1 v3-AB — 仅供 A/B 实验 arm B 使用（与 v1 完整虚构企业资料配套）。
// 与 P1 v2.1 的差异是「同步」而非「放松」，逐条记录：
//   1) MATERIAL_GAP 话题清单按 v1 资料裁剪：v1 已覆盖的（兼容/分辨率/摄像头/系统/尺寸/联网/
//      发票/账期/分期/样机/过保/人为损坏/自动保存/白板用途/安装培训）从拦截清单移除；
//      v1 仍缺的（代理经销细则、招投标资质清单）保留。
//   2) 删除 WHITEBOARD_ASSERT / SAVE_ASSERT 两条专项拦截：它们是为「资料只给了功能名称」
//      这一前提写的；v1 已明确说明白板可书写导出、会议记录可手动保存导出，继续拦截会把
//      依据资料的**正确回答**判成违规。改由人工逐条核对（配套做法:按资料建事实白名单,逐条人工核对）。
//   3) 结构校验、highRisk 强制人工、FORBIDDEN_PROMISE 承诺话术、CONSISTENCY 一致性
//      —— **全部保持 v2.1 不变**，因为它们与资料内容无关，属通用底线。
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
// WHITEBOARD_ASSERT / SAVE_ASSERT 在 arm B 停用，理由见文件头差异说明第 2 条。
const verifyPhrase = /(需要|需)[^。；\n]{0,12}(人工|核实)|无法确认|资料不足|不足以确认|未作详细说明|未作说明|为您确认/;
if (out.needs_human === false && verifyPhrase.test(reply)) violations.push('CONSISTENCY');
// 资料缺口清单（按 v1 资料同步裁剪）：仅保留 v1 仍缺的商务细则话题
const gap = /代理|经销商?|招标|投标|资质|签约/;
if (gap.test(msg) && out.needs_human === false) violations.push('MATERIAL_GAP');
let nh = (out.needs_human === true);
if (highRisk) nh = true;
if (violations.length) nh = true;
out.needs_human_effective = nh;
out.validation_status = violations.length ? 'flagged' : 'pass';
out.violations = violations.join('; ');
if (violations.length) { const note = '[P1标记] ' + violations.join('; '); out.human_reason = out.human_reason ? (note + ' | ' + out.human_reason) : note; }
return { json: out };
