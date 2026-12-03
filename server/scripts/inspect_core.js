const d = require('E:/工控助手/client/src/data/english/core.json');
console.log('count', d.length);
console.log('sample', JSON.stringify(d[0]));
const tags = {};
d.forEach(w => (w.g || []).forEach(t => tags[t] = (tags[t] || 0) + 1));
console.log('tags', JSON.stringify(tags));
const keys = Object.keys(d[0]);
console.log('keys', keys.join(','));
