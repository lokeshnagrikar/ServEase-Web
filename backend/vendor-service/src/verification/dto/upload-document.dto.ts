import { IsString, IsOptional, IsEnum } from 'class-validator';

export enum DocumentType {
  AADHAAR = 'AADHAAR',
  PAN = 'PAN',
  LICENSE = 'LICENSE',
  CERTIFICATE = 'CERTIFICATE',
  BUSINESS_REGISTRATION = 'BUSINESS_REGISTRATION',
}

export class UploadDocumentDto {
  @IsOptional()
  @IsEnum(DocumentType)
  documentType?: DocumentType;

  @IsOptional()
  @IsString()
  documentUrl?: string;
}
