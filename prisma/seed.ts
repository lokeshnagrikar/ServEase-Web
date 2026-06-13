import { PrismaClient, UserRole, UserStatus, DocumentType, VerificationStatus, PricingType, BookingType, BookingStatus, PaymentStatus, PayoutStatus, MessageType, TicketStatus, DisputeStatus, TransactionType, DiscountType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');

  // Deletion logic in reverse relational dependency order to prevent foreign key issues
  await prisma.aiSearchLog.deleteMany();
  await prisma.analyticsEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.message.deleteMany();
  await prisma.reviewImage.deleteMany();
  await prisma.bookingImage.deleteMany();
  await prisma.bookingStatusHistory.deleteMany();
  await prisma.couponUsage.deleteMany();
  await prisma.vendorLocation.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.walletTransaction.deleteMany();
  await prisma.review.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.vendorPayout.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.dispute.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.vendorAvailability.deleteMany();
  await prisma.vendorService.deleteMany();
  await prisma.vendorDocument.deleteMany();
  await prisma.customerAddress.deleteMany();
  await prisma.customerProfile.deleteMany();
  await prisma.vendorProfile.deleteMany();
  await prisma.wallet.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.serviceSubcategory.deleteMany();
  await prisma.serviceCategory.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding service categories & subcategories...');

  // 1. Categories & Subcategories
  const plumbing = await prisma.serviceCategory.create({
    data: {
      name: 'Plumbing',
      description: 'Pipe leakage repair, tap replacements, toilet fittings, and master plumbing.',
      iconUrl: 'wrench',
      subcategories: {
        create: [
          { name: 'Pipe Leakage', description: 'Fixing active pipe leakages, broken joints, and cracks.' },
          { name: 'Toilet Blockage', description: 'Unclogging and sanitizing domestic toilet blockages.' },
          { name: 'Tap Repair', description: 'Replacing or fixing leaky taps and water fixtures.' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const cleaning = await prisma.serviceCategory.create({
    data: {
      name: 'Cleaning',
      description: 'Eco-friendly deep house cleaning, sofa wash, and toilet sanitation.',
      iconUrl: 'brush',
      subcategories: {
        create: [
          { name: 'Deep House Cleaning', description: 'Complete floor-to-ceiling sanitation of villas and flats.' },
          { name: 'Sofa Cleaning', description: 'Vacuuming and shampoo wash for fabric/leather sofas.' },
          { name: 'Bathroom Cleaning', description: 'Acid wash, stain removals, and tile grouting.' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const electrical = await prisma.serviceCategory.create({
    data: {
      name: 'Electrician',
      description: 'Smart switches installation, short circuits diagnostic, and power panel upgrades.',
      iconUrl: 'zap',
      subcategories: {
        create: [
          { name: 'Short Circuit Repair', description: 'Diagnosing and repairing tripped breakers and spark points.' },
          { name: 'Fan/Light Fitting', description: 'Assembling and mounting smart fans, chandeliers, and LEDs.' },
          { name: 'Geyser Repair', description: 'Replacing coils and thermostats on storage water heaters.' },
        ],
      },
    },
    include: { subcategories: true },
  });

  console.log('Seeding user accounts & profiles...');

  // 2. Customers
  const customer1 = await prisma.user.create({
    data: {
      email: 'amit.sharma@gmail.com',
      phone: '+91 98765 43210',
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
      customerProfile: {
        create: {
          firstName: 'Amit',
          lastName: 'Sharma',
          gender: 'Male',
        },
      },
      wallet: {
        create: {
          balance: 1250.00,
        },
      },
    },
    include: { customerProfile: true, wallet: true },
  });

  const customer2 = await prisma.user.create({
    data: {
      email: 'rohan.g@yahoo.com',
      phone: '+91 91234 56789',
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
      customerProfile: {
        create: {
          firstName: 'Rohan',
          lastName: 'Gupta',
          gender: 'Male',
        },
      },
      wallet: {
        create: {
          balance: 400.00,
        },
      },
    },
    include: { customerProfile: true, wallet: true },
  });

  // 3. Admin
  const admin = await prisma.user.create({
    data: {
      email: 'sarah.c@servease.com',
      phone: '+91 99999 88888',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  // 4. Vendors
  const vendor1 = await prisma.user.create({
    data: {
      email: 'rajesh.plumber@gmail.com',
      phone: '+91 99887 76655',
      role: UserRole.VENDOR,
      status: UserStatus.ACTIVE,
      vendorProfile: {
        create: {
          businessName: 'Apex Plumbing Solutions',
          bio: 'Certified master plumber specializing in high-pressure leak detection, toilet fittings, and pipe repairs.',
          experienceYears: 6,
          rating: 4.8,
          totalReviews: 2,
          completedJobs: 112,
          verificationLevel: 3,
          onlineStatus: true,
          hourlyRate: 250,
          profileImage: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150',
        },
      },
    },
    include: { vendorProfile: true },
  });

  const vendor2 = await prisma.user.create({
    data: {
      email: 'priya.cleaning@gmail.com',
      phone: '+91 98989 89898',
      role: UserRole.VENDOR,
      status: UserStatus.ACTIVE,
      vendorProfile: {
        create: {
          businessName: 'Sparkle Home Cleaners',
          bio: 'Professional house keeping agency offering eco-friendly deep cleaning for villas and apartments.',
          experienceYears: 4,
          rating: 4.6,
          totalReviews: 0,
          completedJobs: 84,
          verificationLevel: 1,
          onlineStatus: false,
          hourlyRate: 350,
          profileImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        },
      },
    },
    include: { vendorProfile: true },
  });

  const vendor3 = await prisma.user.create({
    data: {
      email: 'vikram.spark@gmail.com',
      phone: '+91 97979 79797',
      role: UserRole.VENDOR,
      status: UserStatus.ACTIVE,
      vendorProfile: {
        create: {
          businessName: 'VoltFlow Electricals',
          bio: 'Licensed industrial electrician. Panel upgrades, smart switch wiring, and emergency troubleshooting.',
          experienceYears: 8,
          rating: 4.9,
          totalReviews: 0,
          completedJobs: 215,
          verificationLevel: 4,
          onlineStatus: true,
          hourlyRate: 300,
          profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        },
      },
    },
    include: { vendorProfile: true },
  });

  console.log('Seeding customer addresses & vendor schedules...');

  // 5. Customer Addresses
  await prisma.customerAddress.create({
    data: {
      customerId: customer1.customerProfile!.id,
      label: 'Home',
      addressLine1: 'Near Fulchur Naka, Gondia',
      city: 'Gondia',
      state: 'Maharashtra',
      postalCode: '441601',
      latitude: 21.4624,
      longitude: 80.1959,
      isDefault: true,
    },
  });

  await prisma.customerAddress.create({
    data: {
      customerId: customer2.customerProfile!.id,
      label: 'Office',
      addressLine1: 'Main Market Road, Deori',
      city: 'Deori',
      state: 'Maharashtra',
      postalCode: '441901',
      latitude: 21.0772,
      longitude: 80.4578,
      isDefault: true,
    },
  });

  // 6. Vendor Documents
  await prisma.vendorDocument.createMany({
    data: [
      { vendorId: vendor1.vendorProfile!.id, documentType: DocumentType.AADHAAR, documentUrl: 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=300', verificationStatus: VerificationStatus.APPROVED },
      { vendorId: vendor1.vendorProfile!.id, documentType: DocumentType.PAN, documentUrl: 'https://images.unsplash.com/photo-1563013544-824ae1d704d3?w=300', verificationStatus: VerificationStatus.APPROVED },
      { vendorId: vendor2.vendorProfile!.id, documentType: DocumentType.BUSINESS_REGISTRATION, documentUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=300', verificationStatus: VerificationStatus.PENDING },
      { vendorId: vendor3.vendorProfile!.id, documentType: DocumentType.AADHAAR, documentUrl: 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=300', verificationStatus: VerificationStatus.APPROVED },
      { vendorId: vendor3.vendorProfile!.id, documentType: DocumentType.PAN, documentUrl: 'https://images.unsplash.com/photo-1563013544-824ae1d704d3?w=300', verificationStatus: VerificationStatus.APPROVED },
      { vendorId: vendor3.vendorProfile!.id, documentType: DocumentType.LICENSE, documentUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=300', verificationStatus: VerificationStatus.APPROVED },
    ],
  });

  // 7. Vendor Service Offerings
  const subPlumbingLeak = plumbing.subcategories.find(s => s.name === 'Pipe Leakage')!;
  const subCleaningHouse = cleaning.subcategories.find(s => s.name === 'Deep House Cleaning')!;
  const subElectricShort = electrical.subcategories.find(s => s.name === 'Short Circuit Repair')!;

  await prisma.vendorService.create({
    data: { vendorId: vendor1.vendorProfile!.id, subcategoryId: subPlumbingLeak.id, pricingType: PricingType.FIXED, basePrice: 250.00, description: 'Fix plumbing pipe joint leakages.' }
  });

  await prisma.vendorService.create({
    data: { vendorId: vendor2.vendorProfile!.id, subcategoryId: subCleaningHouse.id, pricingType: PricingType.FIXED, basePrice: 1200.00, description: 'Deep floor scrubbing and dust sanitation.' }
  });

  await prisma.vendorService.create({
    data: { vendorId: vendor3.vendorProfile!.id, subcategoryId: subElectricShort.id, pricingType: PricingType.FIXED, basePrice: 300.00, description: 'Trace and replace faulty electrical breakers.' }
  });

  // 8. Vendor Availability schedules
  await prisma.vendorAvailability.createMany({
    data: [
      { vendorId: vendor1.vendorProfile!.id, dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isAvailable: true },
      { vendorId: vendor1.vendorProfile!.id, dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isAvailable: true },
      { vendorId: vendor1.vendorProfile!.id, dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isAvailable: true },
      { vendorId: vendor1.vendorProfile!.id, dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isAvailable: true },
      { vendorId: vendor1.vendorProfile!.id, dayOfWeek: 5, startTime: '09:00', endTime: '18:00', isAvailable: true },

      { vendorId: vendor2.vendorProfile!.id, dayOfWeek: 1, startTime: '08:00', endTime: '17:00', isAvailable: true },
      { vendorId: vendor2.vendorProfile!.id, dayOfWeek: 3, startTime: '08:00', endTime: '17:00', isAvailable: true },
      { vendorId: vendor2.vendorProfile!.id, dayOfWeek: 5, startTime: '08:00', endTime: '17:00', isAvailable: true },
    ]
  });

  // 9. Wallet transactions logs
  const w1 = customer1.wallet!;
  await prisma.walletTransaction.createMany({
    data: [
      { walletId: w1.id, transactionType: TransactionType.CREDIT, amount: 1500.00, description: 'Added money via UPI' },
      { walletId: w1.id, transactionType: TransactionType.DEBIT, amount: 250.00, description: 'Paid for Booking SE-9830' }
    ]
  });

  console.log('Seeding bookings, payments, and payouts...');

  // 10. Bookings, Payments, and Payouts

  // Booking 1: Active
  const b1 = await prisma.booking.create({
    data: {
      bookingNumber: 'SE-9830',
      customerId: customer1.customerProfile!.id,
      vendorId: vendor1.vendorProfile!.id,
      subcategoryId: subPlumbingLeak.id,
      bookingType: BookingType.SCHEDULED,
      status: BookingStatus.ACCEPTED,
      scheduledDate: new Date('2026-06-12T11:00:00Z'),
      totalAmount: 250.00,
      platformFee: 37.50,
      vendorAmount: 212.50,
      notes: 'Master bedroom toilet tap leaking constantly.',
      statusHistory: {
        create: [
          { status: 'CREATED', remarks: 'Booking created by client' },
          { status: 'ACCEPTED', remarks: 'Partner accepted the schedule' }
        ]
      },
      payment: {
        create: {
          paymentReference: 'order_mock_active_1',
          provider: 'Razorpay',
          amount: 250.00,
          paymentMethod: 'UPI',
          status: PaymentStatus.SUCCESS,
          paidAt: new Date(),
        }
      }
    }
  });

  // Booking 2: Completed (Needs Payout Release)
  const b2 = await prisma.booking.create({
    data: {
      bookingNumber: 'SE-9104',
      customerId: customer2.customerProfile!.id,
      vendorId: vendor2.vendorProfile!.id,
      subcategoryId: subCleaningHouse.id,
      bookingType: BookingType.SCHEDULED,
      status: BookingStatus.COMPLETED,
      scheduledDate: new Date('2026-06-10T14:00:00Z'),
      totalAmount: 1200.00,
      platformFee: 180.00,
      vendorAmount: 1020.00,
      notes: 'Deep clean 2BHK flat. Key under door mat.',
      statusHistory: {
        create: [
          { status: 'CREATED', remarks: 'Created' },
          { status: 'ACCEPTED', remarks: 'Accepted' },
          { status: 'STARTED', remarks: 'Work in progress' },
          { status: 'COMPLETED', remarks: 'Completed' }
        ]
      },
      payment: {
        create: {
          paymentReference: 'order_mock_comp_1',
          provider: 'Razorpay',
          amount: 1200.00,
          paymentMethod: 'CARD',
          status: PaymentStatus.SUCCESS,
          paidAt: new Date('2026-06-09T14:05:00Z'),
        }
      },
      payout: {
        create: {
          vendorId: vendor2.vendorProfile!.id,
          grossAmount: 1200.00,
          platformFee: 180.00,
          netAmount: 1020.00,
          status: PayoutStatus.PENDING,
        }
      }
    }
  });

  // Booking 3: Refunded
  const b3 = await prisma.booking.create({
    data: {
      bookingNumber: 'SE-8849',
      customerId: customer1.customerProfile!.id,
      vendorId: vendor3.vendorProfile!.id,
      subcategoryId: subElectricShort.id,
      bookingType: BookingType.INSTANT,
      status: BookingStatus.REFUNDED,
      scheduledDate: new Date('2026-06-05T10:00:00Z'),
      totalAmount: 400.00,
      platformFee: 60.00,
      vendorAmount: 340.00,
      notes: 'Power backup tripper is sparking.',
      statusHistory: {
        create: [
          { status: 'CREATED', remarks: 'Created' },
          { status: 'ACCEPTED', remarks: 'Accepted' },
          { status: 'CANCELLED', remarks: 'Customer canceled booking' },
          { status: 'REFUNDED', remarks: 'Funds reversed to customer wallet' }
        ]
      },
      payment: {
        create: {
          paymentReference: 'order_mock_ref_1',
          provider: 'Razorpay',
          amount: 400.00,
          paymentMethod: 'NET_BANKING',
          status: PaymentStatus.REFUNDED,
          paidAt: new Date('2026-06-04T09:05:00Z'),
        }
      },
      payout: {
        create: {
          vendorId: vendor3.vendorProfile!.id,
          grossAmount: 400.00,
          platformFee: 60.00,
          netAmount: 340.00,
          status: PayoutStatus.FAILED,
          payoutRef: 'Refunded',
        }
      }
    }
  });

  console.log('Seeding reviews, chats, and disputes...');

  // 11. Reviews
  await prisma.review.create({
    data: {
      bookingId: b2.id,
      customerId: customer2.customerProfile!.id,
      vendorId: vendor2.vendorProfile!.id,
      rating: 5,
      review: 'Cleaned everything perfectly! The bathrooms look brand new. Professional crew.',
    }
  });

  // 12. Chat conversations & messages
  const conv1 = await prisma.conversation.create({
    data: {
      bookingId: b1.id,
      customerId: customer1.customerProfile!.id,
      vendorId: vendor1.vendorProfile!.id,
    }
  });

  await prisma.message.createMany({
    data: [
      { conversationId: conv1.id, senderId: vendor1.id, content: 'Hello! I have accepted your booking. I will start heading your way at 10:45 AM.', readStatus: true },
      { conversationId: conv1.id, senderId: customer1.id, content: 'Sure. Please call me when you reach the security gate.', readStatus: true }
    ]
  });

  // 13. Disputes
  await prisma.dispute.create({
    data: {
      bookingId: b2.id,
      customerId: customer2.customerProfile!.id,
      vendorId: vendor2.vendorProfile!.id,
      reason: 'Missed cleaning the windows in the master bedroom and leftover dust under sofa. Requesting partial refund.',
      status: DisputeStatus.OPEN,
    }
  });

  // 14. Platform Settings
  await prisma.coupon.create({
    data: {
      code: 'WELCOME50',
      discountType: DiscountType.FIXED,
      value: 50.00,
      startDate: new Date(),
      endDate: new Date('2027-01-01'),
      usageLimit: 1000,
      status: true
    }
  });

  console.log('Database Seeding Completed Successfully.');
}

main()
  .catch((e) => {
    console.error('Error during database seed:', e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
