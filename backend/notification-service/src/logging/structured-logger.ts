import { LoggerService, Injectable } from '@nestjs/common';

@Injectable()
export class StructuredLogger implements LoggerService {
  log(message: any, context?: string) {
    this.print('info', message, context);
  }

  error(message: any, stack?: string, context?: string) {
    this.print('error', message, context, stack);
  }

  warn(message: any, context?: string) {
    this.print('warn', message, context);
  }

  debug(message: any, context?: string) {
    this.print('debug', message, context);
  }

  verbose(message: any, context?: string) {
    this.print('verbose', message, context);
  }

  private print(level: string, message: any, context?: string, stack?: string) {
    const logObj: any = {
      timestamp: new Date().toISOString(),
      level,
      message: typeof message === 'object' ? JSON.stringify(message) : String(message),
      context: context || 'App',
    };
    if (stack) {
      logObj.stack = stack;
    }
    console.log(JSON.stringify(logObj));
  }
}
