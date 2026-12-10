import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ResourcesService } from './resources.service.js';
import { CreateResourceDto } from './dto/create-resource.dto.js';
import { UpdateResourceDto } from './dto/update-resource.dto.js';
import { ResourceQueryDto } from './dto/resource-query.dto.js';
import { UpdateResourceStatusDto } from './dto/update-resource-status.dto.js';

type AuthenticatedRequest = {
  user: {
    userId: string;
  };
};

@Controller('resources')
@UseGuards(JwtAuthGuard)
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get('categories')
  getCategories() {
    return this.resourcesService.getCategories();
  }

  @Get('my-listings')
  getMyListings(@Req() request: AuthenticatedRequest) {
    return this.resourcesService.findMyListings(request.user.userId);
  }

  @Get()
  findAll(@Query() query: ResourceQueryDto) {
    return this.resourcesService.findAll(query);
  }

  @Post()
  create(
    @Body() dto: CreateResourceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.resourcesService.create(request.user.userId, dto);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.resourcesService.findOne(id, request.user.userId);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateResourceStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.resourcesService.updateStatus(
      id,
      request.user.userId,
      dto.status,
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateResourceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.resourcesService.update(
      id,
      request.user.userId,
      dto,
    );
  }
}
