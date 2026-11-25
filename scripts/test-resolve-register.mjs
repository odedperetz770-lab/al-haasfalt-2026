// Registers test-resolve-hook.mjs (extensionless .ts imports) for scripts run with --import.
import { register } from "node:module";
register(new URL("./test-resolve-hook.mjs", import.meta.url));
