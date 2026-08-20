import dotenv from 'dotenv';

dotenv.config();

export const PORT = process.env.PORT || 8080;
export const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const missing = [];
if (!GROQ_API_KEY) missing.push('GROQ_API_KEY');

if (missing.length) {
  console.warn(
    `[env] Warning: missing environment variables: ${missing.join(', ')}. ` +
    'The server will start, but calls will fail until these are set in server/.env'
  );
}
