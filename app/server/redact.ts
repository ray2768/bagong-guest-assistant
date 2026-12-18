// 证件号隐去（红线：不收集住客证件信息）。规则照 ../ui/BRIEF.md 4.4 idcard，页面发送前隐去一次，
// 服务端在 chat / handoff / guest message / 前台 reply 入口再隐去一次，然后才落盘、才发模型。
//
// 认出来的号码一律换成 8 个圆点：
// 1. 18 位身份证号（最后一位可以是 X），数字之间可夹空格或横杠；
// 2. 护照号样式：1–2 个大写字母 + 7–8 位数字，字母和数字之间可夹一个空格（E12345678、E 12345678、EA1234567）；
// 3. 连续 6 位以上、字母数字混合的串（排除 10mins、12:00noon 这类「数字 + 单位」）；
// 4. 紧跟在「护照 / 身份证 / 证件 / passport / ID」后面的 6 位以上字母数字串（纯数字的护照号也能认出来）。
// 不能误伤：时间（15:00、3:00 pm）、电话（027-5932 5588、+86 27 5932 5588、13812345678）、房号（305）、日期（2026-12-18）。

export const DOTS = '••••••••';

const ID18 = /(?<!\d[ -]?)\d(?:[ -]?\d){16}[ -]?[\dXx](?![ -]?[\dA-Za-z])/g;
const PASSPORT = /(?<![A-Za-z0-9])[A-Z]{1,2} ?\d{7,8}(?![A-Za-z0-9])/g;
const MIXED = /(?<![A-Za-z0-9])(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{6,}(?![A-Za-z0-9])/g;
const KEYWORD =
  /((?:护照|身份证|证件|通行证|passport|\bID\b)(?:\s*(?:号码|号|number|no\.?|#))?[^A-Za-z0-9\n]{0,8}(?:(?:is|是|为)\s*)?)([A-Za-z0-9]{6,})(?![A-Za-z0-9])/gi;

/** 「数字 + 单位」不算证件号：10mins、12:00noon 里的 00noon、2km、30min 之类 */
const UNIT_TOKEN = /^\d+(?:am|pm|noon|st|nd|rd|th|h|hr|hrs|hour|hours|min|mins|minute|minutes|sec|secs|km|kms|m|kg|yuan|rmb|cny|usd|mb|gb|ghz|mbps|floor)$/i;

export interface RedactResult {
  text: string;
  hit: boolean;
}

export function redact(input: string): RedactResult {
  let hit = false;
  const mark = () => {
    hit = true;
    return DOTS;
  };
  let s = input.replace(ID18, mark);
  s = s.replace(PASSPORT, mark);
  s = s.replace(KEYWORD, (_m, head: string, num: string) => {
    if (UNIT_TOKEN.test(num) || !/\d/.test(num)) return head + num;
    hit = true;
    return head + DOTS;
  });
  s = s.replace(MIXED, (m) => (UNIT_TOKEN.test(m) ? m : mark()));
  return { text: s, hit };
}

/** 只要文字 */
export function redactText(input: string): string {
  return redact(input).text;
}
