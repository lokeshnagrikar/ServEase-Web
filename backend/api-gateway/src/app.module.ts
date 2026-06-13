import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Auth Service Proxy (Port 3001)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/auth': '/auth/auth' },
        })
      )
      .forRoutes(
        { path: 'api/v1/auth', method: RequestMethod.ALL },
        { path: 'api/v1/auth/*', method: RequestMethod.ALL }
      );

    // User Service Proxy (Port 3002)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.USER_SERVICE_URL || 'http://localhost:3002',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/users': '' },
        })
      )
      .forRoutes(
        { path: 'api/v1/users', method: RequestMethod.ALL },
        { path: 'api/v1/users/*', method: RequestMethod.ALL }
      );

    // Vendor Service Proxy (Port 3003)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.VENDOR_SERVICE_URL || 'http://localhost:3003',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/vendors': '/vendors' },
        })
      )
      .forRoutes(
        { path: 'api/v1/vendors', method: RequestMethod.ALL },
        { path: 'api/v1/vendors/*', method: RequestMethod.ALL }
      );

    // Booking Service Proxy (Port 3004)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.BOOKING_SERVICE_URL || 'http://localhost:3004',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/bookings': '/bookings' },
        })
      )
      .forRoutes(
        { path: 'api/v1/bookings', method: RequestMethod.ALL },
        { path: 'api/v1/bookings/*', method: RequestMethod.ALL }
      );

    // Payment Service Proxy (Port 3005)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/payments': '/payments' },
        })
      )
      .forRoutes(
        { path: 'api/v1/payments', method: RequestMethod.ALL },
        { path: 'api/v1/payments/*', method: RequestMethod.ALL }
      );

    // Chat Service Proxy (Port 3006)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.CHAT_SERVICE_URL || 'http://localhost:3006',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/chat': '/chat' },
        })
      )
      .forRoutes(
        { path: 'api/v1/chat', method: RequestMethod.ALL },
        { path: 'api/v1/chat/*', method: RequestMethod.ALL }
      );

    // Integration/Admin Service Proxy (Port 3009)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.INTEGRATION_SERVICE_URL || 'http://localhost:3009',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/admin': '/admin' },
        })
      )
      .forRoutes(
        { path: 'api/v1/admin', method: RequestMethod.ALL },
        { path: 'api/v1/admin/*', method: RequestMethod.ALL }
      );

    // Reviews Proxy (Port 3004 - routed to booking service reviews endpoint)
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.BOOKING_SERVICE_URL || 'http://localhost:3004',
          changeOrigin: true,
          pathRewrite: { '^/api/v1/reviews': '/bookings/reviews' },
        })
      )
      .forRoutes(
        { path: 'api/v1/reviews', method: RequestMethod.ALL },
        { path: 'api/v1/reviews/*', method: RequestMethod.ALL }
      );
  }
}
