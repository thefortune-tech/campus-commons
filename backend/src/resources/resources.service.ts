import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateResourceDto } from './dto/create-resource.dto.js';
import { UpdateResourceDto } from './dto/update-resource.dto.js';
import { ResourceQueryDto } from './dto/resource-query.dto.js';

@Injectable()
export class ResourcesService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  // Populate the initial category list when the module starts.
  async onModuleInit() {
    const categories = [
      'Electronics',
      'Photography',
      'Event Equipment',
      'Tools & Equipment',
      'Academic Materials',
      'Sports & Recreation',
      'Other',
    ];

    await Promise.all(
      categories.map((name) =>
        this.prisma.resourceCategory.upsert({
          where: { name },
          update: {},
          create: { name },
        }),
      ),
    );
  }

  async getCategories() {
    return this.prisma.resourceCategory.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async create(userId: string, dto: CreateResourceDto) {
    const category = await this.prisma.resourceCategory.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new BadRequestException('The selected category does not exist.');
    }

    return this.prisma.resource.create({
      data: {
        title: dto.title.trim(),
        description: dto.description.trim(),
        location: dto.location.trim(),
        pricePerDayKobo: dto.pricePerDayKobo,
        categoryId: dto.categoryId,
        ownerId: userId,
      },
      include: {
        category: true,
        owner: {
          select: { id: true, fullName: true },
        },
      },
    });
  }

  async findAll(query: ResourceQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      status: 'ACTIVE' as const,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
              { location: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [resources, total] = await Promise.all([
      this.prisma.resource.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          owner: {
            select: { id: true, fullName: true },
          },
        },
      }),
      this.prisma.resource.count({ where }),
    ]);

    return {
      resources,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findMyListings(userId: string) {
    return this.prisma.resource.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    });
  }

  async findOne(id: string, userId: string) {
    const resource = await this.prisma.resource.findUnique({
      where: { id },
      include: {
        category: true,
        owner: {
          select: { id: true, fullName: true },
        },
      },
    });

    if (
      !resource ||
      (resource.status !== 'ACTIVE' && resource.ownerId !== userId)
    ) {
      throw new NotFoundException('Resource not found.');
    }

    return resource;
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateResourceDto,
  ) {
    const resource = await this.prisma.resource.findFirst({
      where: { id, ownerId: userId },
    });

    if (!resource) {
      throw new NotFoundException('Resource not found or you are not its owner.');
    }

    if (dto.categoryId) {
      const category = await this.prisma.resourceCategory.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new BadRequestException('The selected category does not exist.');
      }
    }

    return this.prisma.resource.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.location !== undefined ? { location: dto.location.trim() } : {}),
        ...(dto.pricePerDayKobo !== undefined
          ? { pricePerDayKobo: dto.pricePerDayKobo }
          : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      },
      include: {
        category: true,
        owner: {
          select: { id: true, fullName: true },
        },
      },
    });
  }

  async updateStatus(
    id: string,
    userId: string,
    status: 'ACTIVE' | 'INACTIVE' | 'UNAVAILABLE',
  ) {
    const resource = await this.prisma.resource.findFirst({
      where: { id, ownerId: userId },
    });

    if (!resource) {
      throw new NotFoundException('Resource not found or you are not its owner.');
    }

    return this.prisma.resource.update({
      where: { id },
      data: { status },
      include: { category: true },
    });
  }
}
