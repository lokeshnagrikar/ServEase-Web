import { Controller, Get, Param, Post, Body } from '@nestjs/common';
import { CategoryService } from './category.service';

@Controller('vendors')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get('categories')
  async getCategories() {
    const data = await this.categoryService.getCategories();
    return {
      success: true,
      data,
    };
  }

  @Get('list')
  async getVendorsList() {
    const data = await this.categoryService.getVendorsList();
    return {
      success: true,
      data,
    };
  }

  @Get('details/:id')
  async getVendorDetails(@Param('id') id: string) {
    const data = await this.categoryService.getVendorDetails(id);
    return {
      success: true,
      data,
    };
  }

  @Get('earnings')
  async getEarnings() {
    return {
      success: true,
      data: {
        grossEarnings: 12500,
        platformFeeComm: 1875,
        netEarnings: 10625,
        pendingSettlements: 2500,
        payouts: [
          { id: '1', amount: 5000, status: 'SETTLED', createdAt: new Date().toISOString(), referenceNumber: 'TXN123456789' },
          { id: '2', amount: 3000, status: 'SETTLED', createdAt: new Date(Date.now() - 86400000).toISOString(), referenceNumber: 'TXN123456780' }
        ]
      }
    };
  }

  @Post('earnings/withdraw')
  async withdrawEarnings(@Body() body: { amount: number }) {
    return {
      success: true,
      message: 'Withdrawal request of ₹' + body.amount + ' processed successfully.',
      data: {
        id: 'TXN_WITHDRAW_' + Date.now(),
        amount: body.amount,
        status: 'PROCESSING',
        createdAt: new Date().toISOString(),
        referenceNumber: 'REF' + Math.floor(100000 + Math.random() * 900000)
      }
    };
  }

  @Get('reviews')
  async getReviews() {
    return {
      success: true,
      data: [
        { id: '1', customerName: 'Lokesh Nagrikar', rating: 5, comment: 'Excellent pipe leak repair, Rajesh was very professional and quick!', createdAt: new Date().toISOString() },
        { id: '2', customerName: 'Riya Sen', rating: 4, comment: 'Great service, but arrived 10 mins late.', createdAt: new Date(Date.now() - 172800000).toISOString() }
      ]
    };
  }
}
