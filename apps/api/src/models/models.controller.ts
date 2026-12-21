import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ModelsService } from './models.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

@Controller('models')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ModelsController {
  constructor(private readonly modelsService: ModelsService) {}

  @Get()
  async findAll() {
    return this.modelsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.modelsService.findOne(id);
  }

  @Post()
  async create(@Body() body: any) {
    return this.modelsService.create(body);
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.modelsService.updateStatus(id, status);
  }

  @Get(':id/evaluations')
  async getEvaluations(@Param('id') id: string) {
    return this.modelsService.getEvaluations(id);
  }
}
