'use strict';

const fs = require('node:fs');
const registry = require('../docs/ecosystem/apm-public-registry.v1.json');
const { combineRegistries, discover } = require('../lib/ecosystem/apm-registry');

function readOverlay(file) {
  const nofollow = fs.constants.O_NOFOLLOW;
  if (!nofollow) throw new Error('Invalid overlay');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | nofollow | (fs.constants.O_NONBLOCK || 0));
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > 1048576) throw new Error('Invalid overlay');
    const bytes = Buffer.alloc(1048577);
    let read = 0;
    while (read < bytes.length) {
      const n = fs.readSync(fd,bytes,read,bytes.length-read,null);
      if (!n) break;
      read += n;
    }
    if (read > 1048576) throw new Error('Invalid overlay');
    return JSON.parse(bytes.subarray(0,read).toString('utf8'));
  } finally { fs.closeSync(fd); }
}
function main(args) {
  const options = new Map();
  for (let i=0;i<args.length;i+=2) {
    const key=args[i], value=args[i+1];
    if (!['--overlay','--capability'].includes(key) || !value || value.startsWith('--') || options.has(key)) {
      throw new Error('Invalid arguments');
    }
    options.set(key,value);
  }
  const overlay = options.has('--overlay') ? readOverlay(options.get('--overlay')) : undefined;
  const result = options.has('--capability') ? discover(registry,options.get('--capability'),overlay)
    : combineRegistries(registry,overlay);
  process.stdout.write(JSON.stringify(result,null,2)+'\n');
}
try { main(process.argv.slice(2)); }
catch { process.stderr.write('APM registry: invalid argument, snapshot or unreadable local overlay.\n'); process.exitCode=1; }
