# ServEase Database Schema Document (DSD)

Version: 1.0

Project: ServEase

Database: PostgreSQL

ORM: Prisma

Date: June 2026

Status: Approved

---

# 1. Purpose

This document defines:

• Database architecture
• Entity relationships
• Table structures
• Constraints
• Indexes
• Future scalability considerations

The database must support:

* Customers
* Vendors
* Bookings
* Payments
* Reviews
* Notifications
* Chat
* Analytics
* AI Features

---

# 2. Database Architecture

Primary Database

PostgreSQL

Cache Layer

Redis

File Storage

AWS S3

Search

PostgreSQL Full Text Search

Future Upgrade

Elasticsearch

---

# 3. Core Entity Relationship Overview

User
│
├── Customer Profile
├── Vendor Profile
├── Addresses
├── Notifications
├── Wallet
│
Booking
│
├── Service
├── Vendor
├── Customer
├── Payment
├── Review
├── Chat
│
Admin
│
├── Vendor Verification
├── Disputes
├── Reports

---

# 4. Users Table

Table: users

Purpose:

Stores authentication and role information.

Columns:

id UUID PK

email VARCHAR(255)

phone VARCHAR(20)

password_hash TEXT

role ENUM

customer

vendor

admin

status ENUM

active

inactive

suspended

deleted

email_verified BOOLEAN

phone_verified BOOLEAN

last_login_at TIMESTAMP

created_at TIMESTAMP

updated_at TIMESTAMP

Indexes

email

phone

role

status

---

# 5. Customer Profiles

Table: customer_profiles

Columns

id UUID PK

user_id UUID FK

first_name VARCHAR(100)

last_name VARCHAR(100)

profile_image TEXT

gender VARCHAR(20)

date_of_birth DATE

wallet_balance DECIMAL

created_at TIMESTAMP

updated_at TIMESTAMP

Relationship

One User → One Customer Profile

---

# 6. Vendor Profiles

Table: vendor_profiles

Columns

id UUID PK

user_id UUID FK

business_name VARCHAR(255)

bio TEXT

experience_years INTEGER

rating DECIMAL(2,1)

total_reviews INTEGER

completed_jobs INTEGER

verification_level INTEGER

online_status BOOLEAN

availability_status VARCHAR(50)

hourly_rate DECIMAL

profile_image TEXT

latitude DECIMAL

longitude DECIMAL

created_at TIMESTAMP

updated_at TIMESTAMP

Indexes

rating

online_status

latitude

longitude

---

# 7. Vendor Documents

Table: vendor_documents

Columns

id UUID PK

vendor_id UUID FK

document_type ENUM

aadhaar

pan

license

certificate

business_registration

document_url TEXT

verification_status ENUM

pending

approved

rejected

uploaded_at TIMESTAMP

verified_at TIMESTAMP

---

# 8. Service Categories

Table: service_categories

Columns

id UUID PK

name VARCHAR(150)

icon_url TEXT

description TEXT

status BOOLEAN

created_at TIMESTAMP

---

# 9. Service Subcategories

Table: service_subcategories

Columns

id UUID PK

category_id UUID FK

name VARCHAR(150)

description TEXT

created_at TIMESTAMP

---

# 10. Vendor Services

Table: vendor_services

Columns

id UUID PK

vendor_id UUID FK

subcategory_id UUID FK

pricing_type ENUM

hourly

fixed

base_price DECIMAL

description TEXT

created_at TIMESTAMP

---

# 11. Customer Addresses

Table: customer_addresses

Columns

id UUID PK

customer_id UUID FK

label VARCHAR(50)

address_line_1 VARCHAR(255)

address_line_2 VARCHAR(255)

city VARCHAR(100)

state VARCHAR(100)

postal_code VARCHAR(20)

latitude DECIMAL

longitude DECIMAL

is_default BOOLEAN

created_at TIMESTAMP

Indexes

latitude

longitude

---

# 12. Bookings

Table: bookings

Columns

id UUID PK

booking_number VARCHAR(50)

customer_id UUID FK

vendor_id UUID FK

subcategory_id UUID FK

booking_type ENUM

instant

scheduled

status ENUM

created

searching_vendor

accepted

en_route

arrived

started

completed

confirmed

cancelled

refunded

scheduled_date TIMESTAMP

total_amount DECIMAL

platform_fee DECIMAL

vendor_amount DECIMAL

notes TEXT

created_at TIMESTAMP

updated_at TIMESTAMP

Indexes

status

customer_id

vendor_id

scheduled_date

---

# 13. Booking Images

Table: booking_images

Columns

id UUID PK

booking_id UUID FK

image_url TEXT

uploaded_at TIMESTAMP

---

# 14. Booking Status History

Table: booking_status_history

Columns

id UUID PK

booking_id UUID FK

status VARCHAR(100)

remarks TEXT

created_at TIMESTAMP

Purpose

Tracks booking lifecycle changes.

---

# 15. Payments

Table: payments

Columns

id UUID PK

booking_id UUID FK

payment_reference VARCHAR(255)

provider VARCHAR(100)

amount DECIMAL

currency VARCHAR(10)

payment_method VARCHAR(50)

status ENUM

pending

success

failed

refunded

paid_at TIMESTAMP

created_at TIMESTAMP

Indexes

payment_reference

status

---

# 16. Vendor Payouts

Table: vendor_payouts

Columns

id UUID PK

vendor_id UUID FK

booking_id UUID FK

gross_amount DECIMAL

platform_fee DECIMAL

net_amount DECIMAL

status ENUM

pending

processing

paid

failed

paid_at TIMESTAMP

---

# 17. Reviews

Table: reviews

Columns

id UUID PK

booking_id UUID FK

customer_id UUID FK

vendor_id UUID FK

rating INTEGER

review TEXT

created_at TIMESTAMP

Indexes

vendor_id

rating

---

# 18. Review Images

Table: review_images

Columns

id UUID PK

review_id UUID FK

image_url TEXT

created_at TIMESTAMP

---

# 19. Conversations

Table: conversations

Columns

id UUID PK

booking_id UUID FK

customer_id UUID FK

vendor_id UUID FK

created_at TIMESTAMP

---

# 20. Messages

Table: messages

Columns

id UUID PK

conversation_id UUID FK

sender_id UUID FK

message_type ENUM

text

image

voice

file

content TEXT

read_status BOOLEAN

created_at TIMESTAMP

Indexes

conversation_id

sender_id

---

# 21. Notifications

Table: notifications

Columns

id UUID PK

user_id UUID FK

title VARCHAR(255)

message TEXT

notification_type VARCHAR(100)

is_read BOOLEAN

created_at TIMESTAMP

Indexes

user_id

is_read

---

# 22. Wallets

Table: wallets

Columns

id UUID PK

user_id UUID FK

balance DECIMAL

created_at TIMESTAMP

updated_at TIMESTAMP

---

# 23. Wallet Transactions

Table: wallet_transactions

Columns

id UUID PK

wallet_id UUID FK

transaction_type ENUM

credit

debit

refund

amount DECIMAL

description TEXT

created_at TIMESTAMP

---

# 24. Coupons

Table: coupons

Columns

id UUID PK

code VARCHAR(50)

discount_type ENUM

percentage

fixed

value DECIMAL

start_date TIMESTAMP

end_date TIMESTAMP

usage_limit INTEGER

status BOOLEAN

---

# 25. Coupon Usage

Table: coupon_usage

Columns

id UUID PK

coupon_id UUID FK

customer_id UUID FK

booking_id UUID FK

used_at TIMESTAMP

---

# 26. Vendor Availability

Table: vendor_availability

Columns

id UUID PK

vendor_id UUID FK

day_of_week INTEGER

start_time TIME

end_time TIME

is_available BOOLEAN

---

# 27. Support Tickets

Table: support_tickets

Columns

id UUID PK

user_id UUID FK

booking_id UUID FK

subject VARCHAR(255)

description TEXT

status ENUM

open

pending

resolved

closed

created_at TIMESTAMP

---

# 28. Disputes

Table: disputes

Columns

id UUID PK

booking_id UUID FK

customer_id UUID FK

vendor_id UUID FK

reason TEXT

status ENUM

open

reviewing

resolved

rejected

created_at TIMESTAMP

resolved_at TIMESTAMP

---

# 29. Audit Logs

Table: audit_logs

Columns

id UUID PK

actor_id UUID FK

action VARCHAR(255)

entity_type VARCHAR(100)

entity_id UUID

metadata JSONB

created_at TIMESTAMP

---

# 30. AI Search Logs

Table: ai_search_logs

Columns

id UUID PK

customer_id UUID FK

search_query TEXT

predicted_category UUID

confidence_score DECIMAL

created_at TIMESTAMP

Purpose

Improve AI recommendations.

---

# 31. Vendor Location Tracking

Table: vendor_locations

Columns

id UUID PK

vendor_id UUID FK

latitude DECIMAL

longitude DECIMAL

recorded_at TIMESTAMP

Indexes

vendor_id

recorded_at

Purpose

Historical tracking and analytics.

---

# 32. Analytics Events

Table: analytics_events

Columns

id UUID PK

user_id UUID FK

event_name VARCHAR(255)

event_data JSONB

created_at TIMESTAMP

Purpose

User behavior tracking.

---

# 33. Redis Usage

Cache

Vendor Search Results

Booking Status

Notification Queue

Session Cache

Rate Limiting

OTP Storage

Live Tracking Data

Socket Connections

---

# 34. Recommended PostgreSQL Extensions

uuid-ossp

pgcrypto

postgis

Purpose

Geospatial queries

Distance calculations

Nearby vendor search

---

# 35. Database Scaling Strategy

Phase 1

Single PostgreSQL Instance

Up to 50,000 users

---

Phase 2

Read Replicas

Up to 500,000 users

---

Phase 3

Database Sharding

Multi-region deployment

Millions of users

---

# 36. Backup Strategy

Database Backup

Daily

Retention

30 Days

---

Point-In-Time Recovery

Enabled

---

Disaster Recovery

Secondary Region Backup

---

END OF DATABASE SCHEMA DOCUMENT
