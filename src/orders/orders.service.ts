import { HttpStatus, Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { PrismaClient, OrderStatus, Orders } from '@prisma/client';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { PaginationOrderDto } from './dto/paginationOrder.dto';
import { NATS_SERVICE, PRODUCT_SERVICE } from 'src/config/serviceName';
import { firstValueFrom } from 'rxjs';
import { CreateOrderItemDto } from './dto/createOrderItem.dto';


@Injectable()
export class OrdersService extends PrismaClient implements OnModuleInit {

  private logger: Logger = new Logger(`Orders Service`);

  public statusMap: Record<number, OrderStatus> = {
    0: OrderStatus.PENDING,
    1: OrderStatus.DELIVERED,
    2: OrderStatus.CANCELLED
  };

  async onModuleInit() {
    await this.$connect();
    this.logger.log(`Connected with Prisma Service`);
  }

  constructor(
    @Inject(NATS_SERVICE)
    private readonly client: ClientProxy
  ) {
    super();
  }

  async create(createOrderDto: CreateOrderDto): Promise<Orders[] | unknown> {
    try {
      const productsId: number[] = createOrderDto.items.map((item: any) => item.productId);
      const products: any[] = await firstValueFrom(
        this.client.send({ cmd: 'validate_products' }, productsId),
      );

      const totalAmount: number = createOrderDto.items.reduce((acc, orderItem: CreateOrderItemDto | any) => {
        const price = products.find(p => p.id === orderItem.productId).price;
        return price + (price * orderItem.quantity);
      }, 0);

      const totalItems: number = createOrderDto.items.reduce((acc, orderItem: CreateOrderItemDto | any) => {
        return acc + orderItem.quantity;
      }, 0);

      const orders = await this.orders.create({
        data: {
          totalAmount: totalAmount,
          totalItems: totalItems,
          OrderItem: {
            createMany: {
              data: createOrderDto.items.map((item: CreateOrderItemDto | any) => ({
                productId: item.productId,
                price: products.find(p => p.id === item.productId).price,
                quantity: item.quantity
              }))
            }
          }
        },
        include: {
          OrderItem: {
            select: {
              price: true,
              productId: true,
              quantity: true
            }
          }
        }
      });


      return {
        ...orders,
        OrderItem: await orders.OrderItem.map((orderItem: CreateOrderItemDto) => {
          return {
            ...orderItem,
            name: products.find((product) => product.id === orderItem.productId).name
          }
        })
      };
    } catch (error) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: error.message || 'Error creating order',
      });
    }
  }


  async findAllByStatus({ status }: PaginationOrderDto): Promise<Orders[]> {
    try {
      const statusString = status !== undefined ? this.statusMap[status] : undefined;
      return await this.orders.findMany({
        where: {
          status: statusString
        }
      });
    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_GATEWAY,
        message: err.message
      })
    }
  }

  async findAll({ queryParams }: PaginationOrderDto): Promise<Orders[] | unknown> {
    const { limit = 10, page = 1 } = queryParams;
    try {
      const orders: Orders[] = await this.orders.findMany({
        take: limit,
        skip: (page - 1) * limit,
      });
      return {
        ...orders,
        total: orders.length,
        currentPage: page,
        lastPage: Math.ceil(orders.length / limit)
      };
    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }
  }


  async findOne(id: string): Promise<Orders | any> {
    try {
      const order = await this.orders.findFirst({
        where: { id },
        include: {
          OrderItem: {
            select: {
              productId: true,
              quantity: true,
              price: true
            }
          }
        }
      })

      if (!order) {
        throw new RpcException({
          message: `Order not working with ${id}`,
          status: HttpStatus.BAD_REQUEST,
        });
      }

      const productsId: number[] = order.OrderItem.map((product) => product.productId);

      const products: any[] = await firstValueFrom(
        this.client.send({ cmd: 'validate_products' }, productsId),
      );

      return {
        ...order,
        OrderItem: order.OrderItem.map((orderItem: any) => ({
          ...orderItem,
          name: products.find((product: any) => product.id === orderItem.productId).name,
        }))
      }
    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }

  }


  async changeStatusOrder(id: string, status: PaginationOrderDto): Promise<Orders> {
    try {
      const statusString = status !== undefined ? this.statusMap[Number(status)] : undefined;
      const orderFinded: Orders = await this.findOne(id);
      if (orderFinded.status === statusString) {
        return orderFinded;
      }
      return this.orders.update({
        where: { id },
        data: {
          status: statusString
        }
      })
    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }
  }
}


