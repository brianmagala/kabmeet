import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import type { UpdateUserRoleDto } from '@/modules/users/users.schemas';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        universityId: true,
        fullName: true,
        department: true,
        avatarUrl: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async updateRole(
    targetUserId: string,
    actorUserId: string,
    dto: UpdateUserRoleDto,
  ) {
    if (targetUserId === actorUserId && dto.role !== UserRole.ADMIN) {
      throw new BadRequestException(
        'Administrators cannot remove their own ADMIN role.',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });

    if (!existing) {
      throw new NotFoundException('User account was not found.');
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: targetUserId },
        data: { role: dto.role },
        select: {
          id: true,
          email: true,
          universityId: true,
          fullName: true,
          department: true,
          role: true,
          isActive: true,
        },
      }),
      this.prisma.roleAuditLog.create({
        data: {
          targetUserId,
          actorUserId,
          previousRole: existing.role,
          newRole: dto.role,
          reason: dto.reason ?? null,
        },
      }),
    ]);

    return updated;
  }
}
