import "server-only";
import { parseEnv } from "@/lib/validations/env";

export const env = parseEnv(process.env);

export const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
