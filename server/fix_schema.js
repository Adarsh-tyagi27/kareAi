const fs = require('fs');

let server = fs.readFileSync('server.js', 'utf8');

if (!server.includes("const { updateUserSchema } = require('./validation/schemas');")) {
  server = server.replace(
    "const { createAdminRouter } = require('./routes/admin');",
    "const { createAdminRouter } = require('./routes/admin');\nconst { updateUserSchema } = require('./validation/schemas');"
  );
}

// Write file
fs.writeFileSync('server.js', server);
console.log('Fixed updateUserSchema in server.js');
