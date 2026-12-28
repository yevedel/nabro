// Nabro's icon names to Hugeicons (free set, MIT). Writes src/icons.js, which patch2.py puts in place of the old set in app.js.
import { writeFileSync } from 'node:fs'
const names = {
  move: 'Cursor02', slot: 'SquareDashed', rect: 'Square', ellipse: 'Circle', line: 'Slash', arrow: 'ArrowUpRight01', poly: 'Triangle', star: 'Star', img: 'Image01', pen: 'PencilEdit01', text: 'Text', mic: 'Mic01',
  chat: 'BubbleChat', plus: 'Add01', minus: 'MinusSign', x: 'Cancel01', caret: 'ArrowDown01', trash: 'Delete02', dup: 'Copy01', crop: 'Crop', tab: 'Browser', link: 'Link01', phone: 'SmartPhone01', out: 'LinkSquare02', wand: 'MagicWand01',
  cfg: 'PreferenceHorizontal', whole: 'FullScreen', undo: 'Undo02', redo: 'Redo02', grid: 'Layout3Column', keys: 'HelpCircle', send: 'ArrowUp02', up: 'ArrowUp02', prev: 'ArrowLeft01', next: 'ArrowRight01',
  max: 'ArrowExpand01', min: 'ArrowShrink02', rec: 'Record', folder: 'Folder01', shot: 'ScissorRectangle', edit: 'Edit02', center: 'TextAlignCenter', save: 'Bookmark02',
  tray: 'Inbox', lib: 'DashboardSquare01', fb: 'TaskDone01', talk: 'Sparkles', play: 'Play', win: 'SidebarRight', note: 'Comment01', check: 'Tick02', spark: 'Sparkles', info: 'InformationCircle', share: 'Share08', user: 'User', filter: 'FilterHorizontal', globe: 'Globe02', hist: 'Clock01', panes: 'LayoutTable01',
}
const set = await import('@hugeicons/core-free-icons'), kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), out = {}
for (const [k, n] of Object.entries(names)) {
  const icon = set[n + 'Icon']; if (!icon) throw new Error('no icon ' + n)
  out[k] = icon.map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([q, v]) => q !== 'key' && !/^stroke/.test(q) && !(q === 'fill' && v === 'none')).map(([q, v]) => `${kebab(q)}="${v}"`).join(' ')}/>`).join('')
}
writeFileSync(new URL('../icons.js', import.meta.url), `// Hugeicons, free set, MIT. Made by src/glass/icons.mjs, do not edit by hand.\nconst P = ${JSON.stringify(out, null, 1).replace(/\n /g, '\n  ').replace(/"(\w+)":/g, '$1:')};\n`)
