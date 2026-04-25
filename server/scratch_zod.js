const { z } = require('zod');
const schema = z.object({ email: z.string().email() });
const res = schema.safeParse({ email: 'sajal@bhund' });
console.log(res.error.errors);
console.log(res.error.issues);
