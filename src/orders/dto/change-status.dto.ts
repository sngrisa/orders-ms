import { Type } from "class-transformer";
import { IsEnum, IsOptional, IsUUID } from "class-validator";
import { OrderStatus, OrderStatusList } from "./orders.enum";


export class ChangeStatusDto{

    @Type(()=> String)
    @IsUUID() @IsOptional()
    id?: string;

    @IsEnum(OrderStatusList, {
        message: `Possible Values Are ${OrderStatusList}`
    })
    @IsOptional()
    status?: OrderStatus;
}