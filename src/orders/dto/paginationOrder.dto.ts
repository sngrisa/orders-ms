
import { OrderStatus, OrderStatusList } from "./orders.enum";
import { PaginationDto } from "./pagination.dto";
import { IsEnum, IsOptional } from "class-validator";

export class PaginationOrderDto extends PaginationDto {

    @IsEnum(OrderStatusList, {
        message: `Possible Values Are ${OrderStatusList}`
    })
    @IsOptional()
    status?: OrderStatus;

}