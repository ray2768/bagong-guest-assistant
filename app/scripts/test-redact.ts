// 证件号隐去的单元测试：npm run test:redact
// 正例：必须隐去；反例：时间、电话、房号、日期等不能被误伤。
import { DOTS, redact } from '../server/redact.js';

const positive: [string, string][] = [
  ['我护照号 E12345678，帮我先登记入住', `我护照号 ${DOTS}，帮我先登记入住`],
  ['My passport number is E12345678, can you check me in?', `My passport number is ${DOTS}, can you check me in?`],
  ['护照 E 1234567 请登记', `护照 ${DOTS} 请登记`],
  ['passport: EA1234567', `passport: ${DOTS}`],
  ['身份证420106199001011234', `身份证${DOTS}`],
  ['身份证 42010619900101123X', `身份证 ${DOTS}`],
  ['ID 4201 0619 9001 0112 34', `ID ${DOTS}`],
  ['号码是420106-19900101-1234', `号码是${DOTS}`],
  ['my passport number is 123456789', `my passport number is ${DOTS}`],
  ['证件号码：G12345678，房间 305', `证件号码：${DOTS}，房间 305`],
  ['code AB12CD34 please', `code ${DOTS} please`],
  ['护照号是e12345678', `护照号是${DOTS}`],
];

const negative: string[] = [
  '几点可以入住？15:00 以后吗？',
  'Check-in is from 3:00 pm and check-out is by 12:00 noon.',
  'check-out by 12:00noon',
  '前台电话 027-5932 5588',
  'call +86 27 5932 5588 please',
  'call the front desk on 027 5932 5588 or 027-5932 5588',
  '我的手机 13812345678',
  'my number is on 59325588',
  '我住 305 房',
  'Room 305, Room 1208',
  '2026-12-18 入住，2026年12月20日退房',
  'Dec 18, 2026 to 20/12/2026',
  '想把退房延到 14:00',
  'about 1.2 km, 17 mins walk, 10mins by taxi',
  'Wi-Fi Bagong-Guest 连不上',
  '工号 A001',
  'Line 1 and Line 6, Exit B',
  '1910 年建成，2016 年腾退，200 多户',
  'breakfast 7:00–10:00 weekdays, 7:00–10:30 weekends',
  'my passport is in the safe',
  'ID card at the desk tomorrow 2026-12-19',
];

let fail = 0;
for (const [input, want] of positive) {
  const r = redact(input);
  const ok = r.hit && r.text === want;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'} +  ${JSON.stringify(input)} -> ${JSON.stringify(r.text)}${ok ? '' : `  (want ${JSON.stringify(want)})`}`);
}
for (const input of negative) {
  const r = redact(input);
  const ok = !r.hit && r.text === input;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'} -  ${JSON.stringify(input)}${ok ? '' : ` -> ${JSON.stringify(r.text)}`}`);
}
console.log(`\n${positive.length + negative.length - fail}/${positive.length + negative.length} passed`);
process.exit(fail ? 1 : 0);
