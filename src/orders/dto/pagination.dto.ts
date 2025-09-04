import { Type } from "class-transformer";
import { IsNumber, IsOptional, IsPositive, Min, ValidateNested } from "class-validator";

export class QueryParamsDto {
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  @IsOptional()
  limit?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  page?: number;
}

export class PaginationDto {
  @ValidateNested()
  @Type(() => QueryParamsDto)
  queryParams: QueryParamsDto;
}