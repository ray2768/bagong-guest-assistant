// 服务端直接发给住客的短句（状态、错误），中英两种。口吻：酒店前台，简洁有礼。
import type { Lang } from '../src/shared/types.js';

type Dict = Record<Lang, string>;

const S = {
  thinking: { zh: '正在查资料…', en: 'Checking…' },
  writing: { zh: '正在回复…', en: 'Replying…' },
  retrying: { zh: '稍等，正在重试…', en: 'One moment, trying again…' },

  err_empty: { zh: '请先输入问题。', en: 'Please type your question first.' },
  err_too_long: {
    zh: '这条消息太长了（最多 2000 字），请分几次发送。',
    en: 'That message is too long (2,000 characters max). Please split it up.',
  },
  err_bad_request: { zh: '请求格式不对，请刷新页面再试。', en: 'Something went wrong with that request. Please refresh the page and try again.' },
  err_rate_limited: { zh: '发送太频繁了，请稍等一分钟再试。', en: "You're sending messages a little fast. Please wait a minute and try again." },
  err_busy: { zh: '上一条还在回复中，请稍等。', en: "I'm still answering your last message. One moment, please." },
  err_turn_limit: {
    zh: '这次对话已经很长了，请刷新页面开始新对话，或直接联系前台。',
    en: 'This chat has grown quite long. Please refresh the page to start a new one, or contact the front desk.',
  },
  err_content_blocked: {
    zh: '这个问题我这里不方便回答。需要的话，可以转前台为你处理。',
    en: "I'm not able to help with that here. If you like, I can pass it to the front desk.",
  },
  err_upstream_busy: { zh: '系统有点忙，请过几秒再发一次。', en: "I'm a little busy right now. Please try again in a few seconds." },
  err_upstream: {
    zh: '刚才没能回复成功，请再发一次；还不行的话可以转前台。',
    en: "Sorry, something went wrong on my side. Please try again, or I can pass you to the front desk.",
  },
  err_service_paused: {
    zh: '助手暂时无法回答，请转前台，或直接拨打前台电话 027-5932 5588。',
    en: "I'm unavailable for a moment. Please send your question to the front desk, or call them on +86 27 5932 5588.",
  },
  empty_reply: { zh: '抱歉，刚才没有组织好回答，能再说一遍吗？', en: "Sorry, I didn't quite get that. Could you say it again?" },
} satisfies Record<string, Dict>;

export type StrKey = keyof typeof S;

export function t(key: StrKey, lang: Lang): string {
  const d: Dict = S[key];
  return d[lang] ?? d.zh;
}
