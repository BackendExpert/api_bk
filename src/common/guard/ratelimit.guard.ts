import {
    CanActivate,
    ExecutionContext,
    Injectable,
    HttpException,
    HttpStatus,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RATE_LIMIT_KEY } from "src/common/decorators/ratelimit.decorator";

@Injectable()
export class RateLimitGuard implements CanActivate {
    private store = new Map();

    constructor(private reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const req = context.switchToHttp().getRequest();
        const res = context.switchToHttp().getResponse();

        console.log("🔥 RATE LIMIT CHECK");

        // ✅ FIX: correct metadata reading
        const config = this.reflector.getAllAndOverride(
            RATE_LIMIT_KEY,
            [context.getHandler(), context.getClass()],
        ) as any;

        console.log("CONFIG:", config);

        const limit = config?.limit ?? 60;
        const windowMs = config?.windowMs ?? 60000;

        const user = req.user;

        // admin bypass
        if (user?.role === "admin") {
            console.log("🟢 ADMIN BYPASS");
            return true;
        }

        const ip =
            req.ip ||
            req.headers["x-forwarded-for"]?.split(",")[0] ||
            "unknown";

        const id = user?.id || ip;

        const routeKey =
            context.getClass().name +
            ":" +
            context.getHandler().name;

        const key = `${id}:${routeKey}`;

        const now = Date.now();

        console.log("KEY:", key);

        let record = this.store.get(key);

        if (!record || now > record.resetAt) {
            record = {
                count: 1,
                resetAt: now + windowMs,
            };

            this.store.set(key, record);

            console.log("NEW WINDOW:", record);
            return true;
        }

        if (record.count >= limit) {
            const retryAfter = Math.ceil(
                (record.resetAt - now) / 1000,
            );

            console.log("❌ BLOCKED");

            res.setHeader("Retry-After", retryAfter);

            throw new HttpException(
                "Too many requests",
                HttpStatus.TOO_MANY_REQUESTS,
            );
        }

        record.count += 1;

        this.store.set(key, record);

        console.log("UPDATED:", record);

        return true;
    }
}