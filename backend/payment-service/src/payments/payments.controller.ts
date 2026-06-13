import { Controller, Post, Get, Body, Param, Headers, HttpCode, HttpStatus } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { RefundDto } from './dto/refund.dto';
import { ProcessPayoutDto } from './dto/process-payout.dto';
import { TopUpWalletDto } from './dto/top-up-wallet.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('orders')
  @HttpCode(HttpStatus.CREATED)
  async createOrder(@Body() dto: CreateOrderDto) {
    return this.paymentsService.createOrder(dto);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyPayment(@Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(dto);
  }

  @Post('refund')
  @HttpCode(HttpStatus.OK)
  async refund(@Body() dto: RefundDto) {
    return this.paymentsService.refund(dto);
  }

  @Post('payout')
  @HttpCode(HttpStatus.OK)
  async processPayout(@Body() dto: ProcessPayoutDto) {
    return this.paymentsService.processPayout(dto.bookingId);
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() body: any,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    return this.paymentsService.handleWebhook(body, signature);
  }

  @Get('history/user/:userId')
  async getPaymentHistoryByUser(@Param('userId') userId: string) {
    return this.paymentsService.getPaymentHistoryByUser(userId);
  }

  @Get('history/vendor/:vendorId')
  async getPayoutHistoryByVendor(@Param('vendorId') vendorId: string) {
    return this.paymentsService.getPayoutHistoryByVendor(vendorId);
  }

  @Get('history/booking/:bookingId')
  async getBookingPaymentHistory(@Param('bookingId') bookingId: string) {
    return this.paymentsService.getBookingPaymentHistory(bookingId);
  }

  @Get('wallet/:userId')
  async getWalletBalance(@Param('userId') userId: string) {
    return this.paymentsService.getWalletBalance(userId);
  }

  @Post('wallet/topup')
  @HttpCode(HttpStatus.OK)
  async topUpWallet(@Body() dto: TopUpWalletDto) {
    return this.paymentsService.topUpWallet(dto.userId, dto.amount);
  }
}
