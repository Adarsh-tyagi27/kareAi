const fs = require('fs');
const content = fs.readFileSync('server/server.js', 'utf-8');
console.log(content.slice(0, 1000));
