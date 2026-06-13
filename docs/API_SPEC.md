# ServEase API Specification Document

Base URL

/api/v1

Authentication

Bearer JWT Token

---

AUTH MODULE

POST /auth/register

POST /auth/login

POST /auth/google-login

POST /auth/send-otp

POST /auth/verify-otp

POST /auth/refresh-token

POST /auth/logout

GET /auth/me

---

USER MODULE

GET /users/profile

PUT /users/profile

DELETE /users/account

GET /users/addresses

POST /users/addresses

PUT /users/addresses/:id

DELETE /users/addresses/:id

---

VENDOR MODULE

POST /vendors/register

GET /vendors/profile

PUT /vendors/profile

POST /vendors/documents

GET /vendors/earnings

GET /vendors/bookings

PUT /vendors/availability

PUT /vendors/location

GET /vendors/reviews

---

CATEGORY MODULE

GET /categories

GET /categories/:id

GET /subcategories

GET /services

---

SEARCH MODULE

GET /search/vendors

POST /search/ai

POST /search/location

GET /search/recommendations

---

BOOKING MODULE

POST /bookings

GET /bookings

GET /bookings/:id

PUT /bookings/:id/cancel

PUT /bookings/:id/status

POST /bookings/:id/confirm

POST /bookings/:id/images

---

PAYMENT MODULE

POST /payments/create-order

POST /payments/verify

POST /payments/refund

GET /payments/history

---

CHAT MODULE

GET /conversations

POST /conversations

GET /messages/:conversationId

POST /messages

POST /messages/upload

---

NOTIFICATION MODULE

GET /notifications

PUT /notifications/read

DELETE /notifications/:id

---

REVIEW MODULE

POST /reviews

GET /reviews/vendor/:id

PUT /reviews/:id

DELETE /reviews/:id

---

DISPUTE MODULE

POST /disputes

GET /disputes

PUT /disputes/:id

---

ADMIN MODULE

GET /admin/dashboard

GET /admin/users

GET /admin/vendors

PUT /admin/vendors/approve

PUT /admin/vendors/reject

GET /admin/bookings

GET /admin/payments

GET /admin/analytics

---

SOCKET EVENTS

booking.created

booking.accepted

booking.started

booking.completed

location.updated

notification.created

message.received

typing.started

typing.stopped

END OF API SPECIFICATION
