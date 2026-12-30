import { Controller, Post, Get, Body, UnauthorizedException, Query } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { prisma } from '@jsecommerce/database';

@Controller('auth')
export class AuthController {
  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const valid = user.passwordHash
      ? await bcrypt.compare(body.password, user.passwordHash)
      : false;
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    return {
      status: 'OK',
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  @Get('users')
  async listUsers(@Query('role') role?: string) {
    const where = role ? { role } : {};
    const users = await prisma.user.findMany({ where });
    return users.map((u: any) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt,
    }));
  }
}
