// 新建或重置前台账号：npm run add-staff -- A001 [A002 ...]
// 随机生成密码（或用环境变量 STAFF_PASSWORD 指定），scrypt 加盐写进 data/accounts.json；明文密码追加到 data/staff-passwords.local.txt（两者都不进 git）。
// 终端里只提示文件位置，不打印密码。
import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ACCOUNTS_FILE, APP_ROOT, DATA_DIR } from '../server/config.js';
import { STAFF_ID_RE, type StaffAccount, hashPassword, normalizeStaffId, readAccounts } from '../server/staff.js';

const PASSWORDS_FILE = process.env.STAFF_PASSWORDS_FILE?.trim()
  ? path.resolve(process.env.STAFF_PASSWORDS_FILE.trim())
  : path.join(DATA_DIR, 'staff-passwords.local.txt');
// 去掉易混的 0 O 1 l I
const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomPassword(len = 12): string {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

const ids = process.argv.slice(2).map(normalizeStaffId).filter(Boolean);
if (!ids.length) {
  console.error('用法：npm run add-staff -- A001 [A002 ...]');
  process.exit(1);
}
for (const id of ids) {
  if (!STAFF_ID_RE.test(id)) {
    console.error(`工号「${id}」不合规：只能是 2–16 位字母或数字`);
    process.exit(1);
  }
}

const accounts = readAccounts();
const lines: string[] = [];
const now = new Date().toISOString();
for (const id of ids) {
  const password = process.env.STAFF_PASSWORD?.trim() || randomPassword(); // 想指定密码时：STAFF_PASSWORD=xxx npm run add-staff -- A001
  const { salt, hash } = await hashPassword(password);
  const acc: StaffAccount = { staffId: id, salt, hash, createdAt: now };
  const i = accounts.findIndex((a) => normalizeStaffId(a.staffId) === id);
  if (i >= 0) accounts[i] = acc;
  else accounts.push(acc);
  lines.push(`${id}\t${password}\t${now}${i >= 0 ? '\t（重置）' : ''}`);
}
fs.mkdirSync(path.dirname(ACCOUNTS_FILE), { recursive: true });
const tmp = `${ACCOUNTS_FILE}.${process.pid}.tmp`;
fs.writeFileSync(tmp, JSON.stringify({ accounts }, null, 2));
fs.renameSync(tmp, ACCOUNTS_FILE);
const header = fs.existsSync(PASSWORDS_FILE) ? '' : '# 前台账号明文密码（不进 git，不要外传）。每行：工号 密码 生成时间；同一工号以最后一行为准。\n';
fs.appendFileSync(PASSWORDS_FILE, header + lines.join('\n') + '\n', { mode: 0o600 });
console.log(`已写入 ${ids.length} 个前台账号：${ids.join('、')}`);
const show = (f: string) => (path.relative(APP_ROOT, f).startsWith('..') ? f : path.relative(APP_ROOT, f));
console.log(`账号文件：${show(ACCOUNTS_FILE)}`);
console.log(`密码在：${show(PASSWORDS_FILE)}（打开这个文件查看）`);
