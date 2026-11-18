import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const certificatePath = join(currentDirectory, '..', '..', 'certs', 'prod-ca-2021.crt');

export const databaseSsl = {
  ca: readFileSync(certificatePath, 'utf8'),
  rejectUnauthorized: true
};
