import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register') @ApiOperation({ summary: 'Register + create organization' })
  register(@Body() dto: RegisterDto) { return this.authService.register(dto); }

  @Post('login') @ApiOperation({ summary: 'Login' })
  login(@Body() body: { email: string; password: string }) { return this.authService.login(body); }

  @Post('refresh') @ApiOperation({ summary: 'Refresh token' })
  refresh(@Body() body: { refreshToken: string }) { return this.authService.refreshTokens(body.refreshToken); }
}
