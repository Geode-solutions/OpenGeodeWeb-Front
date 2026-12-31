// Local imports
import { backArgs } from "@geode/opengeodeweb-front/server/utils/microservices_process.ts";

const BACK_PORT = 5000;

// Flask-CORS matches each allowed origin as a regular expression, from the start of the request's origin
function isAllowedOrigin(origin: string): boolean {
  const args = backArgs({ projectFolderPath: "/project" }, BACK_PORT);
  const allowedOrigins = args.slice(
    args.indexOf("--allowed_origins") + 1,
    args.indexOf("--timeout"),
  );
  return allowedOrigins.some((allowed) => new RegExp(`^(?:${allowed})`, "iu").test(origin));
}

export { isAllowedOrigin };
