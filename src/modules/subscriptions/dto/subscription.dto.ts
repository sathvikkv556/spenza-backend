import { IsUrl, IsNotEmpty, IsString, IsEnum, IsOptional } from 'class-validator';
import { Status } from '@prisma/client';

export class CreateSubscriptionDto {
  @IsUrl()
  @IsNotEmpty()
  targetUrl: string;

  @IsString()
  @IsNotEmpty()
  topic: string;
}

export class UpdateSubscriptionDto {
  @IsUrl()
  @IsOptional()
  targetUrl?: string;

  @IsEnum(Status)
  @IsOptional()
  status?: Status;
}
