import { Controller, Get, Module } from '@nestjs/common';
import { PrismaModule } from '@/prisma/prisma.module';
import { AuthModule } from '@/modules/auth';
import { UsersModule } from '@/modules/users';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'kabmeet-api' };
  }
}

@Module({
  imports: [PrismaModule, AuthModule, UsersModule],
  controllers: [HealthController],
})
export class AppModule {}
