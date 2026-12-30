import shared from '../../labels.json';
import type { WebRow } from './resume';

// Shared print vocabulary plus the web-only controls and compact table labels.
export const screen = {
  zh: {
    ...shared.zh,
    short: {
      profile: '信息', summary: '简介', skills: '技能', experience: '工作', projects: '项目',
      opensource: '开源', education: '教育', writing: '文章', research: '研究', awards: '荣誉',
    },
    skip: '跳到内容', nav: '站点导航', light: '切换到浅色主题 Latte', dark: '切换到深色主题 Mocha',
    search: '搜索', keys: '快捷键', close: '关闭', previous: '上一条', next: '下一条', open: '查看链接',
    find: '搜索条目、项目技术或成果', empty: '没有匹配的条目，换个关键词试试。',
    about: '关于', menu: '菜单', help: '操作说明', inspect: '详情', collapse: '收起',
    stack: '技术栈', site: '主页', mail: '邮件', language: 'EN', theme: '主题',
    timeline: '个人时间轴', searchHint: '↑ ↓ 选择 · Enter 打开 · Esc 退出',
    select: '选择进程', view: '查看进程', dismiss: '关闭面板', browse: '浏览详情',
    list: '返回列表', panelHint: '↑ ↓ 切换 · → 阅读 · Esc 关闭', scrollHint: '↑ ↓ 滚动 · ← 返回 · Esc 关闭',
    back: '返回', projects: '相关项目', more: '延伸阅读', links: '链接', inherited: '所属工作经历',
  },
  en: {
    ...shared.en,
    sections: { ...shared.en.sections, writing: 'Posts' },
    short: {
      profile: 'Bio', summary: 'Intro', skills: 'Skills', experience: 'Work', projects: 'Projects',
      opensource: 'OSS', education: 'School', writing: 'Posts', research: 'Research', awards: 'Awards',
    },
    skip: 'Skip to content', nav: 'Site navigation', light: 'Switch to Latte light theme', dark: 'Switch to Mocha dark theme',
    search: 'Find', keys: 'Keys', close: 'Close', previous: 'Previous', next: 'Next', open: 'Open link',
    find: 'Search entries, stacks or results', empty: 'No matches. Try another keyword.',
    about: 'About', menu: 'menu', help: 'Navigation', inspect: 'View', collapse: 'Close',
    stack: 'Stack', site: 'Site', mail: 'Mail', language: '中文', theme: 'Theme',
    timeline: 'Personal timeline', searchHint: '↑ ↓ select · Enter open · Esc cancel',
    select: 'Select a process', view: 'View process', dismiss: 'Close panel', browse: 'Browse details',
    list: 'Back to list', panelHint: '↑ ↓ select · → browse · Esc close', scrollHint: '↑ ↓ scroll · ← back · Esc close',
    back: 'Back', projects: 'Related projects', more: 'Explore further', links: 'Links', inherited: 'Parent role',
  },
};

// A single compact line for the table. Never put a link inside the row button.
export function contextLine(item: WebRow | WebRow['projects'][number]) {
  const role = 'role' in item ? item.role : undefined;
  const text = item.context || role || item.description || item.highlights[0] || item.stack.join(' · ');
  return text.replace(/\[([^\]]+)\]\(https?:\/\/[^\s()]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*|`([^`]+)`/g, '$1$2').replace(/\s+/g, ' ');
}
