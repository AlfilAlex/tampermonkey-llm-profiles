'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const source = readFileSync(path.join(__dirname,'..','chatgpt-markdown-notes.user.js'),'utf8');

function extract(name) {
  const expression = new RegExp('^  (?:async )?function\\*? ' + name + '\\(', 'm');
  const match = expression.exec(source);
  assert.ok(match, 'Missing function: ' + name);
  const end = source.slice(match.index + 20).search(/\n  (?:async )?function\*? \w+\(/);
  assert.ok(end >= 0, 'Missing function boundary: ' + name);
  return source.slice(match.index,match.index + 20 + end);
}

const names = ['normalizeFilename','documentPathParts','documentBasename','newDocumentPath',
  'resolveMarkdownHandle','existingMarkdownText','chooseDocumentSavePath',
  'enumerateMarkdownDocuments','writeMarkdownFile'];
const api = vm.runInNewContext(names.map(extract).join('\n') +
  '\n({' + names.join(',') + '})');

function fail(name) {
  const error = new Error(name);
  error.name = name;
  throw error;
}

function file(name, initial = '') {
  let text = initial;
  const handle = {
    kind: 'file', name,
    aborted: false,
    shouldFail: false,
    async getFile() { return {text: async () => text, size: text.length}; },
    async createWritable() {
      let pending = '';
      return {
        async write(next) {
          if (handle.shouldFail) fail('NotAllowedError');
          pending = next;
        },
        async close() { text = pending; },
        async abort() { handle.aborted = true; }
      };
    }
  };
  return handle;
}

function directory(name, children = []) {
  const entries = new Map(children.map(handle => [handle.name,handle]));
  return {
    kind: 'directory',name,entries,
    async *values() { yield* entries.values(); },
    async getDirectoryHandle(key,{create = false} = {}) {
      if (!entries.has(key)) {
        if (!create) fail('NotFoundError');
        entries.set(key,directory(key));
      }
      const handle = entries.get(key);
      if (handle.kind !== 'directory') fail('TypeMismatchError');
      return handle;
    },
    async getFileHandle(key,{create = false} = {}) {
      if (!entries.has(key)) {
        if (!create) fail('NotFoundError');
        entries.set(key,file(key));
      }
      const handle = entries.get(key);
      if (handle.kind !== 'file') fail('TypeMismatchError');
      return handle;
    }
  };
}

test('new documents use a folder with the same normalized stem', () => {
  assert.equal(api.newDocumentPath('Redes AWS'),'Redes AWS/Redes AWS.md');
  assert.equal(api.newDocumentPath('Tema.md'),'Tema/Tema.md');
  assert.equal(api.newDocumentPath('Redes/VPC'),'Redes-VPC/Redes-VPC.md');
  assert.equal(api.newDocumentPath('CON'),'nota-CON/nota-CON.md');
});

test('path parser refuses traversal, absolute paths and deeper nesting', () => {
  for (const value of ['../note.md','/note.md','dir/../note.md','dir//note.md',
    'dir\\note.md','./note.md','dir/note.txt','dir/sub/note.md','dir/\u0000note.md']) {
    assert.throws(() => api.documentPathParts(value), /Ruta de documento inválida/);
  }
  assert.equal(api.documentBasename('Carpeta/tema.MD'),'tema.MD');
});

test('first save creates folder and subsequent saves use the same file', async () => {
  const root = directory('root');
  const fresh = await api.chooseDocumentSavePath(root,'root-1',{},'Redes.md');
  assert.equal(fresh.path,'Redes/Redes.md');
  assert.equal(fresh.known,false);
  await api.writeMarkdownFile(root,fresh.path,'first');
  const next = await api.chooseDocumentSavePath(root,'root-1',{
    filename:'Redes.md',savedRelativePath:fresh.path,savedDirectoryId:'root-1'
  },'Redes.md');
  assert.equal(next.known,true);
  await api.writeMarkdownFile(root,next.path,'updated');
  assert.equal(await api.existingMarkdownText(root,next.path),'updated');
  assert.equal(root.entries.size,1);
  assert.equal((await root.getDirectoryHandle('Redes')).entries.size,1);
});

test('changing filename generates a new folder and leaves old file untouched', async () => {
  const root = directory('root');
  await api.writeMarkdownFile(root,'Old/Old.md','old');
  const next = await api.chooseDocumentSavePath(root,'root-1',{
    filename:'Old.md',savedRelativePath:'Old/Old.md',savedDirectoryId:'root-1'
  },'New.md');
  assert.equal(next.path,'New/New.md');
  await api.writeMarkdownFile(root,next.path,'new');
  assert.equal(await api.existingMarkdownText(root,'Old/Old.md'),'old');
});

test('legacy saved root files keep original location; fresh drafts do not use it', async () => {
  const root = directory('root',[file('Legacy.md','old')]);
  const legacy = await api.chooseDocumentSavePath(root,'root-1',{filename:'Legacy.md'},'Legacy.md');
  assert.equal(legacy.path,'Legacy.md');
  assert.equal(legacy.known,true);
  const fresh = await api.chooseDocumentSavePath(root,'root-1',{},'Legacy.md');
  assert.equal(fresh.path,'Legacy/Legacy.md');
  assert.equal(fresh.known,false);
  await api.writeMarkdownFile(root,legacy.path,'updated');
  assert.equal(await api.existingMarkdownText(root,'Legacy.md'),'updated');
});

test('same basename in separate folders is independently readable and writable', async () => {
  const root = directory('root',[
    file('same.md','legacy'),
    directory('A',[file('same.md','one'),directory('deep',[file('hidden.md','x')])]),
    directory('B',[file('same.md','two'),file('asset.png','x')])
  ]);
  const found = [];
  for await (const item of api.enumerateMarkdownDocuments(root)) found.push(item.path);
  assert.deepEqual(found.sort(),['A/same.md','B/same.md','same.md']);
  await api.writeMarkdownFile(root,'B/same.md','changed');
  assert.equal(await api.existingMarkdownText(root,'A/same.md'),'one');
  assert.equal(await api.existingMarkdownText(root,'B/same.md'),'changed');
  assert.equal(await api.existingMarkdownText(root,'same.md'),'legacy');
});

test('a changed root is not treated as an already owned destination', async () => {
  const root = directory('other',[directory('Note',[file('Note.md','unrelated')])]);
  const target = await api.chooseDocumentSavePath(root,'root-2',{
    filename:'Note.md',savedRelativePath:'Note/Note.md',savedDirectoryId:'root-1'
  },'Note.md');
  assert.equal(target.known,false);
  assert.equal(await api.existingMarkdownText(root,target.path),'unrelated');
  assert.match(source,/existingText !== null && !destination\.known/);
});

test('write failure aborts instead of committing a partial replacement', async () => {
  const original = file('Note.md','old');
  original.shouldFail = true;
  const root = directory('root',[directory('Note',[original])]);
  await assert.rejects(api.writeMarkdownFile(root,'Note/Note.md','new'),{name:'NotAllowedError'});
  assert.equal(original.aborted,true);
  assert.equal(await api.existingMarkdownText(root,'Note/Note.md'),'old');
});

test('a root file blocking the folder is not replaced or renamed', async () => {
  const root = directory('root',[file('Note','unrelated')]);
  await assert.rejects(api.writeMarkdownFile(root,'Note/Note.md','new'),{name:'TypeMismatchError'});
  assert.equal(await (await root.entries.get('Note').getFile()).text(),'unrelated');
});

test('library and adopted notes retain the complete relative identity', () => {
  assert.match(source,/available\.push\(\{ name: path,/);
  assert.match(source,/matched\.push\(path\)/);
  assert.match(source,/sharedFilename: filename,/);
  assert.match(source,/savedRelativePath: filename,/);
  assert.match(source,/readMarkdownFile\(state\.sharedFilename\)/);
  assert.match(source,/rewriteMetadata\(state\.sharedFilename, current, nextContent, root\)/);
});
