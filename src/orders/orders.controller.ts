import { Controller, ParseUUIDPipe, Query } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaginationOrderDto } from './dto/paginationOrder.dto';
import { isUUID } from 'class-validator';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) { }


  @MessagePattern('createOrder')
  createOrder(@Payload() createOrderDto: CreateOrderDto) {
    return this.ordersService.create(createOrderDto);
  }

  @MessagePattern('findAllOrders')
  findAll(@Payload() paginatioDto: PaginationOrderDto) {
    return this.ordersService.findAll(paginatioDto);
  }

  @MessagePattern('findOneOrder')
  findOne(@Payload() id: string) {
    return this.ordersService.findOne(id);
  }

  @MessagePattern('findAllByStatus')
  findAllByStatus(@Payload() status: PaginationOrderDto) {
    return this.ordersService.findAllByStatus(status);
  }

  @MessagePattern('updateOrderStatus')
  async updateStatusOrder(@Payload() payload: { id: string; status: PaginationOrderDto }) {
    try {
      const { id, status } = payload;
      if (!isUUID(id)) throw new RpcException('Invalid UUID');
      const updated = await this.ordersService.changeStatusOrder(id, status);
      if (!updated) throw new RpcException('Order not found');
      return updated;
    } catch (err) {
      throw new RpcException(err.message || 'Internal server error');
    }
  }

}
