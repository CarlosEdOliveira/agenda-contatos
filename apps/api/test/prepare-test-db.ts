import { config } from 'dotenv';
import { execSync } from 'node:child_process';

config({ path: '.env.test', override: true, quiet: true });

execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });