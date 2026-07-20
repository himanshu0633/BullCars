# BullCars Figma UI Brief

Use this brief to design the complete BullCars mobile app UI according to the current backend.

## Product

BullCars is a multi-service vehicle platform for:
- Self drive car rental
- Cab services
- Ride share
- Transport requests
- Car sale listings
- Business owner onboarding and KYC
- Admin approval, feature/rule management, disputes, wallets, trust score, CRM

Design a mobile-first React Native app. Keep screens practical, clean, form-friendly, and easy to scan. Avoid marketing-style landing pages. The app should open with a full-screen splash video.

## API Base

Backend base path:

`/api/v1`

All authenticated APIs use bearer token after login/register email verification.

## Roles

### Public / Guest
- Splash video
- Language selection
- Welcome/auth entry
- Search vehicles
- Search ride-share posts
- Browse sale listings

### Personal User / Customer
- Register/login
- Email OTP verification
- Browse/book vehicles
- Ride-share booking
- Transport request create and compare offers
- Payments, refunds, wallet
- Journey start/end flow
- Reviews, disputes, trust score
- Profile

### Business Owner
- Register/login as business owner
- Business profile create
- Optional KYC during onboarding
- Business approval state
- KYC pending/verified/rejected/unverified state
- 30-day temporary access when admin approves without KYC
- Add vehicles for self_drive, cab, ride_share, transport
- Add car sale listings for car_sell
- Manage bookings, journeys, customer requests
- Unlock paid/referral features

### Admin
- Dashboard
- Users approval/block
- Business approve/reject
- Business KYC approve/reject
- Vehicle approve/reject
- Partner approve/reject
- Feature builder
- Rule builder
- Bookings, journeys, disputes, damages, payments, refunds, wallets
- Trust score override
- CRM and reports

## Global Navigation

Use bottom tabs for logged-in non-admin users:
- Market
- Bookings
- Cab Offers
- Ride Share
- Sales
- Ops
- Features
- Reviews
- Money
- Trust
- CRM
- Disputes
- Partner
- Business
- Profile

For admin:
- Admin
- Money
- Trust
- Profile

## Core Screens

### 1. Splash Video
Purpose: App launch screen.

UI:
- Full-screen video only
- No logo/title/tagline overlay
- Audio on
- Play once
- Move to language screen only after video ends

### 2. Language Selection
UI:
- Language choices
- Continue button

### 3. Welcome/Auth Entry
UI:
- Login/Register switch
- Phone/email + password login
- Register form

Register fields:
- Name
- Mobile
- Email
- Password
- Account type: personal / business_owner
- Referral code optional

API:
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`

### 4. Email OTP Verification
When user registers, send OTP to email and verify before login/session completion.

UI:
- Email shown
- OTP input
- Verify button
- Resend OTP

API:
- `POST /auth/verify-email`
- `POST /auth/resend-email-otp`

### 5. Market / Vehicle Search
UI:
- District/city filter
- Vehicle cards
- Vehicle image
- Brand, model, variant
- Fuel type
- Transmission
- Service type
- Features
- Approval/availability status
- Book button

API:
- `GET /search/vehicles`
- `GET /vehicles/search`
- `POST /bookings`

### 6. Booking List
UI:
- My bookings
- Booking status chips
- Vehicle/customer/owner summary
- Start journey button when approved
- End journey button during active journey
- Payment/refund/review actions

API:
- `GET /bookings/mine`
- `PATCH /bookings/:id/status`

### 7. Journey Start Flow
This is important for self-drive rental.

Steps:
1. Booking approved by owner
2. Agreement OTP/sign if enabled by admin/feature
3. Start request
4. Car photos from 4 sides
5. Extra dent images if already damaged
6. KM entry
7. Fuel/range entry
8. Owner confirmation
9. Journey active

UI fields:
- Front image
- Back image
- Left image
- Right image
- Dent images
- Start KM
- Start fuel or range
- OTP input if required

API:
- `POST /journeys/start/request`
- `POST /journeys/start/confirm`
- `PATCH /journeys/:id/start-images`
- `PATCH /journeys/:id/start-videos`
- `PATCH /journeys/:id/start-km`
- `PATCH /journeys/:id/start-fuel`
- `POST /journeys/:id/verify-start-otp`
- `POST /agreements/generate`
- `POST /agreements/:id/send-otp`
- `POST /agreements/:id/verify-otp-and-sign`

### 8. Journey End Flow
Steps:
1. Customer ends early or system ends after booking time
2. Owner gets fuel/car condition checklist
3. End photos/videos
4. End KM/fuel
5. Damage/dispute if mismatch
6. Review screen

UI fields:
- End front/back/left/right images
- End videos optional
- End KM
- End fuel/range
- Fuel OK yes/no
- Car condition OK yes/no
- Damage notes/images

API:
- `POST /journeys/end/request`
- `POST /journeys/end/confirm`
- `PATCH /journeys/:id/end-images`
- `PATCH /journeys/:id/end-videos`
- `PATCH /journeys/:id/end-km`
- `PATCH /journeys/:id/end-fuel`
- `POST /journeys/:id/end`
- `POST /journeys/:id/complete`
- `GET /journeys/:id/report`

### 9. Business Create / Onboarding
For business_owner.

Fields:
- Business name
- Owner name
- Mobile
- District
- City
- Business type: self_drive, cab, ride_share, transport, car_sell
- KYC yes/no

API:
- `POST /businesses`
- `GET /businesses/mine`

### 10. Business KYC
If user chooses KYC yes, show government ID form.

Fields:
- ID type dropdown:
  - Aadhaar
  - PAN
  - Voter ID
  - Passport
  - Driving License
- ID number
- Front image
- Back image
- Consent checkbox

States:
- Unverified: no KYC submitted
- Pending: submitted, waiting for admin
- Verified: admin approved
- Rejected: admin rejected, allow resubmit
- Blocked due to pending KYC after 30 days if admin approved without KYC

API:
- `POST /businesses/kyc`
- `PATCH /businesses/:id/kyc/:status` admin

### 11. Register Vehicle
Same for self_drive, cab, ride_share, transport. Car sell has separate listing flow.

Required fields:
- Business
- Vehicle type
- Service type
- Brand
- Model
- Variant
- Fuel type: petrol, diesel, cng, electric, hybrid
- Transmission: manual / automatic
- Registration number
- Car image
- RC image
- Insurance yes/no
- If insurance yes: insurance image and valid till date
- Yellow number plate yes/no
- If yellow plate yes: permit yes/no
- If permit yes: permit image, states, valid till date
- Vehicle registered owner name
- Owner relation: self / family / friend / company / other
- If owner relation is not self: owner email and mobile

Feature checkboxes:
- AC
- Alloy wheels
- Bass tube
- Screen
- Sunroof

Other:
- Pre-existing dents with images
- Admin approval status
- Separate history per vehicle

API:
- `POST /vehicles`
- `GET /vehicles/search`
- `PATCH /vehicles/:id/dents`
- `PATCH /vehicles/:id/approval/:status` admin

### 12. Car Sell Listing
For business type `car_sell`.

UI:
- Car image gallery
- Brand/model/variant
- Fuel/transmission
- KM driven
- Year
- Price
- City/district
- Seller contact
- RC/insurance summary
- Mark sold button

API:
- `POST /sale-listings`
- `GET /sale-listings`
- `GET /sale-listings/mine`
- `PATCH /sale-listings/:id/sold`

### 13. Ride Share
UI:
- Create ride post
- From/to
- Date/time
- Seats
- Price
- Pickup status
- Booking requests
- Start/end ride

API:
- `POST /ride-shares/posts`
- `GET /ride-shares/posts`
- `GET /ride-shares/mine`
- `POST /ride-shares/bookings`
- `PATCH /ride-shares/bookings/:bookingId/status`
- `POST /ride-shares/posts/:rideId/start`
- `PATCH /ride-shares/bookings/:bookingId/pickup`
- `POST /ride-shares/posts/:rideId/end`
- `POST /ride-shares/bookings/:bookingId/complete`

### 14. Transport Requests
UI:
- Create request
- Source/destination
- Load details
- Offers list
- Compare competitor offers
- Accept offer
- Close request

API:
- `POST /transport-requests`
- `GET /transport-requests`
- `GET /transport-requests/mine`
- `POST /transport-requests/:id/offers`
- `GET /transport-requests/:id/offers/competitors`
- `PATCH /transport-requests/:id/offers/:offerId/accept`
- `PATCH /transport-requests/:id/close`

### 15. Features / Unlocks
Admin can create features and decide referral/payment requirements.

User UI:
- Feature cards
- Required referrals or price
- Validity: days/months/lifetime
- Unlock button
- Aadhaar verify feature if unlocked
- Customer previous reviews view feature

API:
- `GET /features`
- `POST /features/unlock`
- `POST /features/verify-aadhaar`

Admin API:
- `POST /features`
- `PATCH /features/:id`
- `PATCH /features/:id/deactivate`

### 16. Referrals
UI:
- Referral code
- Referral count/points
- Used points
- Available points
- Feature purchase history

API:
- `GET /referrals/me`

### 17. Reviews
UI:
- Rating 1-5
- Text review
- Image upload
- Checklist:
  - Same car delivered as image?
  - Same ID/person came?
  - Fuel OK?
  - Car condition OK?
- Replies
- Locked state if feature required

API:
- `POST /reviews`
- `GET /reviews/user/:userId`
- `POST /reviews/:id/reply`

### 18. Money / Wallet / Payments / Refunds
UI:
- Wallet balance
- Hold amount
- Transaction history
- Payment history
- Refund request/status
- Receipts

API:
- `GET /wallets/mine`
- `GET /wallets/mine/history`
- `GET /wallets/mine/statement`
- `POST /wallets/mine/hold`
- `POST /wallets/mine/release`
- `POST /payments/orders`
- `POST /payments/:id/verify`
- `POST /payments/cash`
- `GET /payments/history`
- `GET /payments/booking/:bookingId`
- `GET /payments/:id/receipt`
- `POST /refunds`
- `GET /refunds/history`
- `GET /refunds/:id/receipt`

### 19. Trust Score
UI:
- Entity type: customer, owner, driver, vehicle
- Score card
- Grade
- History
- Dispute pending warning

API:
- `POST /trust-scores/calculate`
- `GET /trust-scores/:entityType/:entityId`
- `POST /trust-scores/:entityType/:entityId/recalculate`
- `GET /trust-scores/:entityType/:entityId/history`

### 20. CRM
UI:
- Customer list
- Notes
- Tags
- Favourite
- Blacklist
- Follow-up date

API:
- `GET /crm/customers`
- `POST /crm/customers/:customerId/notes`
- `PATCH /crm/customers/:customerId/notes`
- `POST /crm/customers/:customerId/tags`
- `DELETE /crm/customers/:customerId/tags/:tag`
- `POST /crm/customers/:customerId/favourite/:action`
- `POST /crm/customers/:customerId/blacklist/:action`
- `POST /crm/customers/:customerId/follow-up`

### 21. Disputes / Damages
UI:
- Raise dispute
- Attach proof
- Reply thread
- Admin review
- Resolution
- Damage cost/proof
- Customer accept/reject

API:
- `POST /disputes`
- `PATCH /disputes/:id/proof`
- `GET /disputes/:id`
- `POST /disputes/:id/reply`
- `POST /disputes/:id/close`
- `POST /damages`
- `PATCH /damages/:id/cost`
- `PATCH /damages/:id/proof`
- `POST /damages/:id/customer/:action`
- `GET /damages/:id/report`

### 22. Partner Application
UI:
- Partner type:
  - vehicle_partner
  - driver_partner
  - vehicle_driver_partner
- Apply button
- Status

API:
- `POST /partners/apply`

## Admin Screens

### Admin Dashboard
Show summary cards:
- Users
- Businesses
- KYC pending
- Vehicles pending
- Bookings
- Journeys
- Disputes
- Payments/refunds
- Sale listings
- Transport requests

API:
- `GET /admin/users`
- `GET /admin/partners`
- `GET /admin/businesses`
- `GET /admin/vehicles`
- `GET /admin/features`
- `GET /admin/rules`
- `GET /admin/bookings`
- `GET /admin/journeys`
- `GET /admin/disputes`
- `GET /admin/transport-requests`
- `GET /admin/sale-listings`

### Admin Approvals
UI:
- User status approve/reject/block
- Business approve/reject
- KYC approve/reject with document preview
- Vehicle approve/reject with RC/insurance/permit preview
- Partner approve/reject

API:
- `PATCH /admin/users/:id/:status`
- `PATCH /businesses/:id/approval/:status`
- `PATCH /businesses/:id/kyc/:status`
- `PATCH /vehicles/:id/approval/:status`
- `PATCH /partners/:id/approval`

### Admin Feature Builder
UI:
- Feature name
- Description
- Capability type
- Applies to business type/service type
- Referral requirement
- Payment amount
- Validity duration
- Active/inactive

API:
- `POST /features`
- `PATCH /features/:id`
- `PATCH /features/:id/deactivate`

### Admin Rule Builder
UI:
- Rules for vehicle limits and feature access
- Referral based limits
- Verified/unverified multipliers
- Changes apply only after new rule; old user unlocked features remain as they were

API:
- `GET /rules`
- `POST /rules`
- `PATCH /rules/:id`
- `PATCH /rules/:id/deactivate`

### Admin Money
UI:
- User wallet lookup
- Credit/debit
- Hold/release
- Refund approve/reject/process
- Manual payment
- Receipts

API:
- `GET /wallets/:userId`
- `GET /wallets/:userId/history`
- `POST /wallets/:userId/credit`
- `POST /wallets/:userId/debit`
- `POST /wallets/:userId/hold`
- `POST /wallets/:userId/release`
- `POST /wallets/:userId/refund`
- `POST /payments/manual-admin`
- `POST /refunds/:id/approve`
- `POST /refunds/:id/reject`
- `POST /refunds/:id/process`

### Admin Trust
UI:
- Calculate/recalculate trust score
- Override score
- Score history

API:
- `POST /trust-scores/:entityType/:entityId/override`

## Important UX States

Every screen should have:
- Loading state
- Empty state
- Error state
- Success toast/message
- Pending approval chip
- Rejected chip with reason if available
- Verified chip
- Blocked chip

Business KYC states:
- Unverified: user can use only if admin approved and within 30 days
- Pending: waiting for admin
- Verified: full access
- Rejected: resubmit KYC
- Blocked: due to pending KYC after 30 days, show KYC submit option

Vehicle states:
- Draft/form incomplete
- Pending admin approval
- Approved
- Rejected
- Active booking
- In journey
- Completed

## Design Style

- Professional vehicle marketplace style
- Use real car image placeholders
- Dense but clean forms
- Clear status chips
- Bottom navigation for primary sections
- Admin screens should feel like operational dashboard, not marketing
- Forms should be grouped into sections
- Use dropdowns for option sets
- Use checkboxes/toggles for yes/no and features
- Use image upload boxes for RC, insurance, permits, KYC, car photos
- Use timeline UI for booking and journey process

## Figma Prompt

Create a complete mobile app UI design for "BullCars", a vehicle rental, cab, ride-share, transport, and car-sale platform. Design screens according to this backend-based brief. The app has guest, customer, business_owner, and admin roles. Include onboarding with splash video, language selection, login/register, email OTP verification, business onboarding with optional KYC, vehicle registration, car sale listings, booking, journey start/end inspection, payments/wallet, referrals, feature unlocks, reviews, trust score, CRM, disputes, and admin approval dashboards. Use a clean operational mobile UI with bottom tabs, status chips, image upload components, dropdowns, checkboxes, and timeline flows. Make all important API-driven states visible: loading, empty, error, pending, approved, rejected, verified, unverified, blocked.
