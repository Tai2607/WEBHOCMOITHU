import { config as load } from 'dotenv';

/** Load ENV_FILE when set (e.g. .env.production), otherwise the default .env. Import this before reading process.env. */
load({ path: process.env.ENV_FILE || '.env' });
