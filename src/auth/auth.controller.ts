import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { ReqeustLink } from "./dto/requestlink.dto";
import { ClientInfoDecorator } from "src/common/decorators/client-info.decorator";
import type { ClientInfo } from "src/common/interfaces/client-info.interface";
import { VerifyLink } from "./dto/verifylink.dto";
import { RateLimit } from "src/common/decorators/ratelimit.decorator";


@Controller('api/auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService
    ) { }

    // ----------------------

    @Get()
    TestRequest() {
        return "Testing ROute"
    }

    // ----------------------

    @Post('/request-authlink')
    @RateLimit(3, 60 * 1000) //  3 requests per 1 minute

    RequestAuthLink(
        @Body() dto: ReqeustLink,
        @ClientInfoDecorator() client: ClientInfo,
    ) {
        return this.authService.CreateLoginLink(
            dto.email,
            client.ipAddress,
            client.userAgent
        )
    }

    @Get('/verify-authlink')
    @RateLimit(5, 10 * 60 * 1000) // 5 requests per 10 minutes
    
    VerifyAuthLink(
        @Query("token") token: string,
        @ClientInfoDecorator() client: ClientInfo,
    ) {
        return this.authService.verifyAuthLink(
            token,
            client.ipAddress,
            client.userAgent
        )
    }

}