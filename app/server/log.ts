// 极简日志：时间戳 + 级别 + 一行 JSON 附加信息。访客原文不进日志，只记长度和 ID。
type Extra = Record<string, unknown> | undefined;

function fmt(extra: Extra): string {
  if (!extra) return '';
  try {
    return ' ' + JSON.stringify(extra);
  } catch {
    return '';
  }
}

function line(level: string, msg: string, extra: Extra): string {
  return `${new Date().toISOString()} ${level.padEnd(5)} ${msg}${fmt(extra)}`;
}

export const log = {
  info(msg: string, extra?: Extra) {
    console.log(line('INFO', msg, extra));
  },
  warn(msg: string, extra?: Extra) {
    console.warn(line('WARN', msg, extra));
  },
  error(msg: string, extra?: Extra) {
    console.error(line('ERROR', msg, extra));
  },
  /** 醒目横幅，用于 MOCK 模式、缺少配置这类必须一眼看到的提示 */
  banner(lines: string[]) {
    const bar = '='.repeat(68);
    console.warn(['', bar, ...lines.map((l) => `!!  ${l}`), bar, ''].join('\n'));
  },
};

export function errMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
