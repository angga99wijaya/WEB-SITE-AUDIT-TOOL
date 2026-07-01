// File 1: backend/src/audit/audit.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { AuditService } from './audit.service';

@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Post()
  audit(@Body() body: { url: string }) {
    return this.auditService.auditUrl(body.url);
  }
}