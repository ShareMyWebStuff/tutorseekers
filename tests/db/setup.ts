import { testDatabaseUrl } from "./test-url";

process.env.DATABASE_URL = testDatabaseUrl().href;
process.env.APP_ENV = "local";
process.env.APP_URL = "http://localhost:3000";
process.env.BETTER_AUTH_SECRET = "only-for-tests-0123456789-0123456789";
process.env.GOOGLE_CLIENT_ID = "test-client";
process.env.GOOGLE_CLIENT_SECRET = "test-secret";
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_OVERRIDE_TO;
