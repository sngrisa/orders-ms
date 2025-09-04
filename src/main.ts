import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { envs } from './config/envs.config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { RpcCustomExceptionFilter } from './exceptions/rpcexceptions.exception';

const Main = async () => {

  const logger: Logger = new Logger('Orders Microservices');
   const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.NATS,
      options: {
        servers: envs.natsServers
      },
    },
  );

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true
  }));

  app.useGlobalFilters(new RpcCustomExceptionFilter());

  await app.listen();
  logger.log(`Microservice running with ${envs.port}`);
  logger.log(`Nats Server in port ${envs.natsServers}`);
}

Main();