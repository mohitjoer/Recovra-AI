import { betterAuth } from 'better-auth';
import { sqlite } from './sqlite';

export const auth = betterAuth({
  database: sqlite,
  emailAndPassword: {
    enabled: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'Recovery Officer',
      },
      organization: {
        type: 'string',
        defaultValue: 'Apex Financial Recovery',
      },
    },
  },
});
