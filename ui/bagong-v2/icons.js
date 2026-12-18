/* 48 单位的单色线描，金色细节随主题变化 */
const sketches = {
  checkin: `<path d="m25.7 24 3.7-3.7a9.5 9.5 0 1 0-6.1-6.1l-17 17a2.8 2.8 0 0 0 0 4L12 41l4-4-3.6-3.6 3.4-3.4 3.4 3.4 4-4-3.5-3.5 4-4"/><circle cx="33.4" cy="11.2" r="3.3"/><path class="gold" d="m9 33 16-16m4-2.3a5.6 5.6 0 0 0 7.3 2.5M32 27l1.6 4.6 4.5 1.6-4.5 1.6L32 39l-1.6-4.2-4.5-1.6 4.5-1.6ZM10 14h7m-3.5-3.5v7"/>`,
  breakfast: `<path d="M6 17h29v4q0 14-14.5 14T6 21zM35 19c10-3 11 10-2 10M3 37h37l-5 3H8z"/><path class="gold" d="M7 21h27M15 12c-4-4 4-4 0-8m6 8c-4-4 4-4 0-8m6 8c-4-4 4-4 0-8M11 25q1 4 5 5"/>`,
  wifi: `<g class="waves"><path d="M3 18a31 31 0 0 1 42 0M8.5 24a23 23 0 0 1 31 0M14 30a15 15 0 0 1 20 0"/></g><path class="gold" d="M24 30.5q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6ZM19 6l2 2m8-2-2 2m-3-5v4"/>`,
  nearby: `<circle cx="24" cy="24" r="18.5"/><g class="needle"><path d="M34 13.8 28 28l-14 6 6-14zM20 20l8 8"/><path class="gold" fill="currentColor" opacity=".65" d="m33 15-6 12-6-6z"/></g><path class="gold" d="M24 6v5M24 37v5M6 24h5m26 0h5M12.5 12.5l2 2m19 19 2 2M9 18l1 .5M18 9l.5 1M38 29.5l1 .5m-9.5 8 .5 1M18 39l.5-1m-9.5-8 1-.5M38 18.5l1-.5m-9.5-8 .5-1"/>`,
  metro: `<rect x="10" y="5" width="28" height="31" rx="6"/><rect x="14" y="13" width="20" height="11" rx="2"/><path d="M24 13v11M16 36l-6 7m22-7 6 7M13 40h22M21 9h6"/><g class="gold"><circle cx="17" cy="30" r="1.8"/><circle cx="31" cy="30" r="1.8"/><path d="M22 30h4m-4 2.5h4"/></g>`,
  history: `<path d="M3 39h42M6 39V18l11-5v26m14 0V13l11 5v21M4 16l13-6m14 0 13 6M17 16V8h14v8M15 8h18l-2-3H17zM21 39v-7a3 3 0 0 1 6 0v7M17 19h14M17 26h14M22 21.5V24m4-2.5V24M10 21v3m3-4.5v3M10 28v3m3-4.5v3M35 19.5v3m3-1.5v3m-3 2.5v3m3-1.5v3"/><g class="gold"><ellipse cx="24" cy="13.5" rx="3.7" ry="2.4"/><path d="M8 42h32M6 35l11-1m14 0 11 1"/></g>`
};
function sketch(key) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 48 48');
  icon.setAttribute('aria-hidden','true');
  icon.innerHTML = sketches[key];
  return icon;
}
