// The only bridge between the page and the computer: a short list of named actions.
const { contextBridge, ipcRenderer } = require('electron');

const calls = ['app:init', 'app:releases', 'update:get', 'update:look', 'update:download', 'update:back', 'update:cancel', 'update:install', 'scene:patch', 'scene:addShot', 'scene:deleteShot','scene:undo', 'project:open', 'project:start', 'project:reveal', 'project:list', 'project:switch',
  'file:reveal', 'file:open', 'render:scenes', 'settings:set', 'export:start', 'export:frame', 'export:finish', 'storyboard:save',
  'upscale:info', 'upscale:sizes', 'upscale:start', 'upscale:cancel', 'upscale:sample', 'upscale:get', 'upscale:folder', 'video:add', 'render:mark', 'notes:get', 'notes:add', 'notes:set',
  'check:get', 'check:choose', 'check:remove', 'check:start', 'check:cancel', 'check:picture', 'check:help',
  'render:done', 'smoke:capture', 'smoke:writePng', 'smoke:touchScene', 'smoke:write', 'smoke:notes', 'smoke:fakeRender', 'smoke:check', 'smoke:update', 'smoke:clickFull', 'smoke:done'];

contextBridge.exposeInMainWorld('shotline', {
  call: (name, payload) => {
    if (!calls.includes(name)) throw new Error(`Unknown action ${name}`);
    return ipcRenderer.invoke(name, payload);
  },
  onSceneUpdate: (fn) => ipcRenderer.on('scene:update', (_e, data) => fn(data)),
  onUpscale: (fn) => ipcRenderer.on('upscale:update', (_e, data) => fn(data)),
  onUpdate: (fn) => ipcRenderer.on('update:update', (_e, data) => fn(data)),
  onNotes: (fn) => ipcRenderer.on('notes:update', () => fn()),
  onCheck: (fn) => ipcRenderer.on('check:update', (_e, data) => fn(data)),
  onExportsUpdate: (fn) => ipcRenderer.on('exports:update', (_e, data) => fn(data))
});
