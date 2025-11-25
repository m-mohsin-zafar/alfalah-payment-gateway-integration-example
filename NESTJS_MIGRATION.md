# Migration Guide: Express (CommonJS) to NestJS

This guide provides detailed instructions to migrate the current Express-based backend to NestJS with TypeScript.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Project Setup](#project-setup)
3. [Project Structure](#project-structure)
4. [Configuration Migration](#configuration-migration)
5. [Module Organization](#module-organization)
6. [Controllers Migration](#controllers-migration)
7. [Services Migration](#services-migration)
8. [Middleware Migration](#middleware-migration)
9. [DTOs and Validation](#dtos-and-validation)
10. [Testing Setup](#testing-setup)
11. [Final Steps](#final-steps)

---

## Prerequisites

**Install NestJS CLI globally:**
```bash
npm install -g @nestjs/cli
```

**Required knowledge:**
- TypeScript basics
- NestJS fundamentals (modules, controllers, services, dependency injection)
- Decorators and metadata

---

## Project Setup

### 1. Create New NestJS Project

```bash
# Navigate to your project root (parent of backend/)
cd /path/to/apg

# Create new NestJS app
nest new backend-nestjs

# Choose npm as package manager
# Select strict mode: Yes
```

### 2. Install Required Dependencies

```bash
cd backend-nestjs

# Core dependencies
npm install @nestjs/axios axios
npm install @nestjs/config
npm install class-validator class-transformer

# Development dependencies
npm install --save-dev @types/node
```

### 3. Copy Environment Files

```bash
# Copy environment configuration from old backend
cp ../backend/.env.local .env
cp ../backend/.env.example .env.example
```

---

## Project Structure

**Target NestJS structure:**

```
backend-nestjs/
├── src/
│   ├── main.ts                      # Application entry point
│   ├── app.module.ts                # Root module
│   │
│   ├── config/                      # Configuration
│   │   ├── config.module.ts
│   │   └── apg.config.ts
│   │
│   ├── common/                      # Shared utilities
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── filters/
│   │   └── utils/
│   │       └── encryption.util.ts
│   │
│   ├── products/                    # Products module
│   │   ├── products.module.ts
│   │   ├── products.controller.ts
│   │   ├── products.service.ts
│   │   ├── entities/
│   │   │   └── product.entity.ts
│   │   └── dto/
│   │       └── product.dto.ts
│   │
│   ├── payment/                     # Payment module
│   │   ├── payment.module.ts
│   │   ├── payment.controller.ts
│   │   ├── payment.service.ts
│   │   ├── dto/
│   │   │   ├── init-payment.dto.ts
│   │   │   └── customer.dto.ts
│   │   └── interfaces/
│   │       └── payment.interface.ts
│   │
│   └── orders/                      # Orders module
│       ├── orders.module.ts
│       ├── orders.service.ts
│       └── entities/
│           └── order.entity.ts
│
├── test/                            # E2E tests
├── .env
├── .env.example
├── nest-cli.json
├── tsconfig.json
└── package.json
```

---

## Configuration Migration

### Step 1: Create Configuration Module

**File: `src/config/apg.config.ts`**

```typescript
import { registerAs } from '@nestjs/config';

export default registerAs('apg', () => ({
  // Bank endpoints
  hsUrl: process.env.BAF_SANDBOX_HS_URL || 'https://sandbox.bankalfalah.com/HS/HS/HS',
  ssoUrl: process.env.BAF_SANDBOX_SSO_URL || 'https://sandbox.bankalfalah.com/SSO/SSO/SSO',
  orderStatusBase: process.env.BAF_SANDBOX_ORDERSTATUS || 'https://sandbox.bankalfalah.com/HS/api/IPN/OrderStatus',
  
  // Merchant credentials
  merchantId: process.env.BAF_MERCHANT_ID,
  storeId: process.env.BAF_STORE_ID,
  merchantHash: process.env.BAF_MERCHANT_HASH,
  merchantUsername: process.env.BAF_MERCHANT_USERNAME,
  merchantPassword: process.env.BAF_MERCHANT_PASSWORD,
  
  // Encryption keys
  key1: process.env.BAF_KEY1,
  key2: process.env.BAF_KEY2,
  keyEncoding: process.env.BAF_KEY_ENCODING || 'utf8',
  
  // Request parameters
  returnUrl: process.env.BAF_RETURN_URL || 'http://localhost:3000/apg/handshake-return',
  channelId: parseInt(process.env.BAF_CHANNEL_ID || '1001'),
  currency: process.env.BAF_CURRENCY || 'PKR',
  isRedirectionRequest: parseInt(process.env.BAF_IS_REDIRECTION_REQUEST || '1'),
}));
```

**File: `src/config/config.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import apgConfig from './apg.config';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [apgConfig],
    }),
  ],
})
export class ConfigModule {}
```

### Step 2: Update App Module

**File: `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { ProductsModule } from './products/products.module';
import { PaymentModule } from './payment/payment.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [
    ConfigModule,
    ProductsModule,
    PaymentModule,
    OrdersModule,
  ],
})
export class AppModule {}
```

---

## Module Organization

### Products Module

**File: `src/products/products.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService], // Export for use in PaymentModule
})
export class ProductsModule {}
```

### Payment Module

**File: `src/payment/payment.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { ProductsModule } from '../products/products.module';
import { OrdersModule } from '../orders/orders.module';
import { EncryptionUtil } from '../common/utils/encryption.util';

@Module({
  imports: [
    HttpModule.register({
      timeout: 15000,
      maxRedirects: 5,
    }),
    ProductsModule,
    OrdersModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, EncryptionUtil],
})
export class PaymentModule {}
```

### Orders Module

**File: `src/orders/orders.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';

@Module({
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
```

---

## Controllers Migration

### Products Controller

**File: `src/products/products.controller.ts`**

```typescript
import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';

@Controller('api/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(): Product[] {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Product {
    const product = this.productsService.findOne(id);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }
}
```

### Payment Controller

**File: `src/payment/payment.controller.ts`**

```typescript
import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { InitPaymentDto } from './dto/init-payment.dto';

@Controller('api/apg')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('init')
  @HttpCode(HttpStatus.OK)
  async initPayment(@Body() initPaymentDto: InitPaymentDto) {
    return this.paymentService.initPayment(initPaymentDto);
  }

  @Get('order-status')
  async getOrderStatus(@Query('orderId') orderId: string) {
    if (!orderId) {
      throw new BadRequestException('Missing orderId');
    }
    return this.paymentService.getOrderStatus(orderId);
  }

  @Post('listener')
  @HttpCode(HttpStatus.OK)
  async handleListener(@Body() body: any, @Query() query: any) {
    return this.paymentService.handleListener(body, query);
  }
}
```

---

## Services Migration

### Encryption Utility

**File: `src/common/utils/encryption.util.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class EncryptionUtil {
  constructor(private configService: ConfigService) {}

  encryptMapString(mapString: string): string {
    const key1Str = this.configService.get<string>('apg.key1');
    const key2Str = this.configService.get<string>('apg.key2');
    const keyEncoding = this.configService.get<string>('apg.keyEncoding') as BufferEncoding;

    if (!key1Str || !key2Str) {
      throw new Error('KEY1 and KEY2 must be set in environment');
    }

    let key: Buffer;
    let iv: Buffer;

    // Convert keys based on encoding
    if (keyEncoding === 'base64') {
      key = Buffer.from(key1Str, 'base64');
      iv = Buffer.from(key2Str, 'base64');
    } else if (keyEncoding === 'hex') {
      key = Buffer.from(key1Str, 'hex');
      iv = Buffer.from(key2Str, 'hex');
    } else {
      key = Buffer.from(key1Str, 'utf8');
      iv = Buffer.from(key2Str, 'utf8');
    }

    // Validate key lengths
    const keyLen = key.length;
    const ivLen = iv.length;

    if (![16, 24, 32].includes(keyLen)) {
      throw new Error(`Invalid KEY1 length: ${keyLen}. Must be 16, 24, or 32 bytes.`);
    }
    if (ivLen !== 16) {
      throw new Error(`Invalid KEY2 (IV) length: ${ivLen}. Must be 16 bytes.`);
    }

    // Choose algorithm based on key length
    const algorithm = keyLen === 16 ? 'aes-128-cbc' : 'aes-256-cbc';

    // Encrypt
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(mapString, 'utf8', 'base64');
    encrypted += cipher.final('base64');

    return encrypted;
  }
}
```

### Products Service

**File: `src/products/products.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { Product } from './entities/product.entity';

@Injectable()
export class ProductsService {
  private readonly products: Product[] = [
    {
      id: 'prod_001',
      name: 'Wireless Bluetooth Headphones',
      description: 'Premium noise-cancelling headphones with 30-hour battery life',
      price: 8999,
      currency: 'PKR',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
      category: 'Electronics',
      inStock: true,
    },
    {
      id: 'prod_002',
      name: 'Smart Watch Series 5',
      description: 'Fitness tracker with heart rate monitor and GPS',
      price: 15999,
      currency: 'PKR',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
      category: 'Electronics',
      inStock: true,
    },
    {
      id: 'prod_003',
      name: 'Leather Messenger Bag',
      description: 'Handcrafted genuine leather bag for professionals',
      price: 6499,
      currency: 'PKR',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400',
      category: 'Fashion',
      inStock: true,
    },
    {
      id: 'prod_004',
      name: 'Portable Power Bank 20000mAh',
      description: 'Fast charging power bank with dual USB ports',
      price: 3999,
      currency: 'PKR',
      image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400',
      category: 'Electronics',
      inStock: true,
    },
  ];

  findAll(): Product[] {
    return this.products.filter((p) => p.inStock);
  }

  findOne(id: string): Product | undefined {
    return this.products.find((p) => p.id === id && p.inStock);
  }
}
```

**File: `src/products/entities/product.entity.ts`**

```typescript
export class Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  image: string;
  category: string;
  inStock: boolean;
}
```

### Orders Service

**File: `src/orders/orders.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { Order } from './entities/order.entity';

@Injectable()
export class OrdersService {
  private readonly orders = new Map<string, Order>();

  save(orderId: string, orderData: Omit<Order, 'createdAt'>): void {
    this.orders.set(orderId, {
      ...orderData,
      createdAt: new Date().toISOString(),
    });
  }

  findOne(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  delete(orderId: string): void {
    this.orders.delete(orderId);
  }
}
```

**File: `src/orders/entities/order.entity.ts`**

```typescript
export interface Order {
  amount: number;
  product: {
    id: string;
    name: string;
    price: number;
  };
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  createdAt: string;
}
```

### Payment Service

**File: `src/payment/payment.service.ts`**

```typescript
import { Injectable, NotFoundException, BadGatewayException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ProductsService } from '../products/products.service';
import { OrdersService } from '../orders/orders.service';
import { EncryptionUtil } from '../common/utils/encryption.util';
import { InitPaymentDto } from './dto/init-payment.dto';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly productsService: ProductsService,
    private readonly ordersService: OrdersService,
    private readonly encryptionUtil: EncryptionUtil,
  ) {}

  async initPayment(dto: InitPaymentDto) {
    const { productId, customer, transactionTypeId = 3 } = dto;

    // Validate product
    const product = this.productsService.findOne(productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const amount = product.price;
    const txnRef = String(Date.now()) + String(Math.floor(Math.random() * 1000));

    // Save order
    this.ordersService.save(txnRef, {
      amount,
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
      },
      customer,
    });

    // Get config values
    const config = {
      merchantId: this.configService.get<string>('apg.merchantId'),
      storeId: this.configService.get<string>('apg.storeId'),
      merchantHash: this.configService.get<string>('apg.merchantHash'),
      merchantUsername: this.configService.get<string>('apg.merchantUsername'),
      merchantPassword: this.configService.get<string>('apg.merchantPassword'),
      channelId: this.configService.get<number>('apg.channelId'),
      returnUrl: this.configService.get<string>('apg.returnUrl'),
      isRedirectionRequest: this.configService.get<number>('apg.isRedirectionRequest'),
      hsUrl: this.configService.get<string>('apg.hsUrl'),
      ssoUrl: this.configService.get<string>('apg.ssoUrl'),
      currency: this.configService.get<string>('apg.currency'),
    };

    // Step 1: Build handshake request
    const hsMapString =
      `HS_ChannelId=${config.channelId}` +
      `&HS_IsRedirectionRequest=${config.isRedirectionRequest}` +
      `&HS_MerchantId=${config.merchantId}` +
      `&HS_StoreId=${config.storeId}` +
      `&HS_ReturnURL=${config.returnUrl}` +
      `&HS_MerchantHash=${config.merchantHash}` +
      `&HS_MerchantUsername=${config.merchantUsername}` +
      `&HS_MerchantPassword=${config.merchantPassword}` +
      `&HS_TransactionReferenceNumber=${txnRef}`;

    const hsRequestHash = this.encryptionUtil.encryptMapString(hsMapString);

    const hsFields = {
      HS_ChannelId: config.channelId,
      HS_IsRedirectionRequest: config.isRedirectionRequest,
      HS_ReturnURL: config.returnUrl,
      HS_MerchantId: config.merchantId,
      HS_StoreId: config.storeId,
      HS_MerchantHash: config.merchantHash,
      HS_MerchantUsername: config.merchantUsername,
      HS_MerchantPassword: config.merchantPassword,
      HS_TransactionReferenceNumber: txnRef,
      HS_RequestHash: hsRequestHash,
    };

    this.logger.log('Sending handshake to bank: ' + config.hsUrl);

    // Step 2: POST handshake to bank
    try {
      const hsResponse = await firstValueFrom(
        this.httpService.post(
          config.hsUrl,
          new URLSearchParams(hsFields as any).toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Accept: 'application/json, text/plain, */*',
            },
          },
        ),
      );

      this.logger.log('Handshake response: ' + JSON.stringify(hsResponse.data));

      // Extract AuthToken
      let authToken: string | null = null;
      const responseData = hsResponse.data;

      if (typeof responseData === 'string') {
        try {
          const parsed = JSON.parse(responseData);
          authToken = parsed.AuthToken || parsed.auth_token;
        } catch (e) {
          // Not JSON
        }
      } else if (responseData && responseData.AuthToken) {
        authToken = responseData.AuthToken;
      }

      if (!authToken) {
        this.logger.error('No AuthToken received from handshake');
        throw new BadGatewayException({
          error: 'Handshake failed - no AuthToken',
          response: responseData,
        });
      }

      this.logger.log('AuthToken received: ' + authToken.substring(0, 20) + '...');

      // Step 3: Build SSO request
      const ssoMapString =
        `AuthToken=${authToken}` +
        `&RequestHash=` +
        `&ChannelId=${config.channelId}` +
        `&Currency=${config.currency}` +
        `&IsBIN=0` +
        `&ReturnURL=${config.returnUrl}` +
        `&MerchantId=${config.merchantId}` +
        `&StoreId=${config.storeId}` +
        `&MerchantHash=${config.merchantHash}` +
        `&MerchantUsername=${config.merchantUsername}` +
        `&MerchantPassword=${config.merchantPassword}` +
        `&TransactionTypeId=${transactionTypeId}` +
        `&TransactionReferenceNumber=${txnRef}` +
        `&TransactionAmount=${amount}`;

      const requestHash = this.encryptionUtil.encryptMapString(ssoMapString);

      const ssoFields = {
        AuthToken: authToken,
        RequestHash: requestHash,
        ChannelId: config.channelId,
        Currency: config.currency,
        IsBIN: 0,
        ReturnURL: config.returnUrl,
        MerchantId: config.merchantId,
        StoreId: config.storeId,
        MerchantHash: config.merchantHash,
        MerchantUsername: config.merchantUsername,
        MerchantPassword: config.merchantPassword,
        TransactionTypeId: transactionTypeId,
        TransactionReferenceNumber: txnRef,
        TransactionAmount: amount,
      };

      return { apgUrl: config.ssoUrl, fields: ssoFields };
    } catch (error) {
      this.logger.error('Payment init error: ' + error.message);
      if (error.response) {
        this.logger.error('Bank response: ' + JSON.stringify(error.response.data));
      }
      throw error;
    }
  }

  async getOrderStatus(orderId: string) {
    const merchantId = this.configService.get<string>('apg.merchantId');
    const storeId = this.configService.get<string>('apg.storeId');
    const orderStatusBase = this.configService.get<string>('apg.orderStatusBase');

    const url = `${orderStatusBase}/${merchantId}/${storeId}/${orderId}`;
    this.logger.log('Fetching order status from: ' + url);

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: { Accept: 'application/json' },
        }),
      );

      this.logger.log('Order status response: ' + JSON.stringify(response.data));
      return JSON.parse(response.data);
    } catch (error) {
      this.logger.error('Order status error: ' + error.message);
      if (error.response) {
        this.logger.error('Bank response: ' + JSON.stringify(error.response.data));
      }
      throw error;
    }
  }

  handleListener(body: any, query: any) {
    const payload = {
      query,
      body,
      receivedAt: new Date().toISOString(),
    };

    this.logger.log('APG listener received payload: ' + JSON.stringify(payload, null, 2));
    return { ok: true };
  }
}
```

---

## DTOs and Validation

### Customer DTO

**File: `src/payment/dto/customer.dto.ts`**

```typescript
import { IsString, IsEmail, IsNotEmpty } from 'class-validator';

export class CustomerDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  phone: string;
}
```

### Init Payment DTO

**File: `src/payment/dto/init-payment.dto.ts`**

```typescript
import { IsString, IsNotEmpty, IsOptional, IsInt, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CustomerDto } from './customer.dto';

export class InitPaymentDto {
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ValidateNested()
  @Type(() => CustomerDto)
  customer: CustomerDto;

  @IsInt()
  @IsOptional()
  transactionTypeId?: number;
}
```

### Enable Validation in Main

**File: `src/main.ts`**

```typescript
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors();

  // Enable validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`APG backend (NestJS) listening on http://localhost:${port}`);
}
bootstrap();
```

---

## Middleware Migration

### Config Validation Guard

**File: `src/common/guards/config-validation.guard.ts`**

```typescript
import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ConfigValidationGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const missing: string[] = [];

    if (!this.configService.get('apg.merchantId')) missing.push('MERCHANT_ID');
    if (!this.configService.get('apg.storeId')) missing.push('STORE_ID');
    if (!this.configService.get('apg.merchantHash')) missing.push('MERCHANT_HASH');
    if (!this.configService.get('apg.key1')) missing.push('KEY1');
    if (!this.configService.get('apg.key2')) missing.push('KEY2');

    if (missing.length > 0) {
      throw new HttpException(
        {
          error: 'Server configuration error',
          missing,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return true;
  }
}
```

**Apply to Payment Controller:**

```typescript
import { Controller, UseGuards } from '@nestjs/common';
import { ConfigValidationGuard } from '../common/guards/config-validation.guard';

@Controller('api/apg')
@UseGuards(ConfigValidationGuard)
export class PaymentController {
  // ... controller methods
}
```

---

## Testing Setup

### Unit Test Example

**File: `src/payment/payment.service.spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { PaymentService } from './payment.service';
import { ProductsService } from '../products/products.service';
import { OrdersService } from '../orders/orders.service';
import { EncryptionUtil } from '../common/utils/encryption.util';

describe('PaymentService', () => {
  let service: PaymentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const config = {
                'apg.merchantId': 'test-merchant',
                'apg.storeId': 'test-store',
                'apg.key1': 'test-key-1234567890',
                'apg.key2': '1234567890123456',
                'apg.keyEncoding': 'utf8',
              };
              return config[key];
            }),
          },
        },
        {
          provide: HttpService,
          useValue: {
            post: jest.fn(),
            get: jest.fn(),
          },
        },
        {
          provide: ProductsService,
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: OrdersService,
          useValue: {
            save: jest.fn(),
          },
        },
        EncryptionUtil,
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Add more test cases...
});
```

### E2E Test Example

**File: `test/payment.e2e-spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Payment (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/products (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/products')
      .expect(200)
      .expect((res) => {
        expect(Array.isArray(res.body)).toBe(true);
      });
  });

  // Add more e2e tests...
});
```

---

## Final Steps

### 1. Update package.json Scripts

```json
{
  "scripts": {
    "build": "nest build",
    "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:debug": "nest start --debug --watch",
    "start:prod": "node dist/main",
    "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  }
}
```

### 2. Run Development Server

```bash
npm run start:dev
```

### 3. Test Endpoints

```bash
# Get products
curl http://localhost:4000/api/products

# Get single product
curl http://localhost:4000/api/products/prod_001

# Init payment (requires valid credentials in .env)
curl -X POST http://localhost:4000/api/apg/init \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "prod_001",
    "customer": {
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+923001234567"
    },
    "transactionTypeId": 3
  }'
```

### 4. Build for Production

```bash
npm run build
npm run start:prod
```

---

## Migration Checklist

- [ ] Set up new NestJS project
- [ ] Install dependencies
- [ ] Copy environment files
- [ ] Create configuration module
- [ ] Migrate encryption utility
- [ ] Create products module
- [ ] Create orders module
- [ ] Create payment module
- [ ] Implement DTOs with validation
- [ ] Add guards for config validation
- [ ] Write unit tests
- [ ] Write e2e tests
- [ ] Test all endpoints
- [ ] Update frontend to point to new backend
- [ ] Deploy to production

---

## Key Differences: Express vs NestJS

| Feature | Express (CommonJS) | NestJS (TypeScript) |
|---------|-------------------|---------------------|
| **Structure** | Manual file organization | Module-based architecture |
| **Dependency Injection** | Manual imports | Built-in DI container |
| **Validation** | Manual or middleware | Class-validator decorators |
| **Configuration** | dotenv + manual loading | @nestjs/config module |
| **HTTP Client** | axios directly | @nestjs/axios (RxJS-based) |
| **Error Handling** | Try-catch + manual responses | Built-in exception filters |
| **Testing** | Jest with manual setup | Built-in testing utilities |
| **Type Safety** | None (JavaScript) | Full TypeScript support |
| **Middleware** | Express middleware | Guards, Interceptors, Pipes |

---

## Benefits of Migration

✅ **Type Safety**: Catch errors at compile time  
✅ **Dependency Injection**: Better testability and modularity  
✅ **Decorators**: Clean, declarative code  
✅ **Built-in Validation**: Automatic request validation  
✅ **Better Testing**: Comprehensive testing utilities  
✅ **Scalability**: Enterprise-ready architecture  
✅ **Documentation**: Auto-generated API docs with Swagger  
✅ **Community**: Large ecosystem and active community  

---

## Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [NestJS Config Module](https://docs.nestjs.com/techniques/configuration)
- [Class Validator](https://github.com/typestack/class-validator)
- [NestJS Testing](https://docs.nestjs.com/fundamentals/testing)

---

## Support

If you encounter issues during migration:
1. Check NestJS error logs for detailed messages
2. Verify all environment variables are set correctly
3. Ensure TypeScript compilation succeeds (`npm run build`)
4. Test each module independently before integration
5. Refer to NestJS documentation for best practices
