# BullCars

BullCars is a Mobility ERP + Marketplace MVP. The project has a Node.js Express backend, MongoDB database, and React Native CLI mobile app in plain JavaScript.

This repo does not use NestJS, Expo, or TypeScript for app code.

## Final Tech Decision

Do not change the project stack unless the owner explicitly asks for a migration.

- Backend must remain `Node.js + Express.js + MongoDB + Mongoose`.
- Mobile frontend must remain `React Native CLI + JavaScript`.
- Do not convert backend to NestJS.
- Do not convert mobile app to Expo.
- Do not convert app code to TypeScript.

## Project Structure

```text
bull cars/
  backend/              Express + MongoDB API
    src/
      config/           Environment and MongoDB connection
      controllers/      Request handlers
      docs/             Swagger setup
      middlewares/      Auth, roles, validation, errors
      models/           Mongoose schemas
      routes/           API route files
      seed/             Default admin/rules seed
      services/         Business logic helpers
      utils/            API response and helpers
      app.js            Express app
      server.js         API startup
  mobile/               React Native CLI JavaScript app
    android/            Android native project
    ios/                iOS native project
    src/
      api/              API client
      theme/            Colors/theme
      App.js            Main app UI and flows
  package.json          Root workspace scripts
```

## Tech Stack

- Backend: Node.js, Express.js, MongoDB, Mongoose
- Auth: JWT access token + refresh token, bcrypt password hashing
- API docs: Swagger UI
- Mobile: React Native CLI, JavaScript
- Storage: AsyncStorage for mobile tokens

## Setup

Install dependencies:

```bash
npm install
```

Create backend env:

```bash
cp backend/.env.example backend/.env
```

Default env values:

```text
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/bullcars
JWT_ACCESS_SECRET=change_this_access_secret
JWT_REFRESH_SECRET=change_this_refresh_secret
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d
ADMIN_EMAIL=admin@bullcars.in
ADMIN_PASSWORD=Admin@12345
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
SMTP_FROM=admin@bullcars.in
EXPOSE_EMAIL_OTP=true
```

Start MongoDB locally before running the backend.

Seed default admin and rules:

```bash
npm run backend:seed
```

Run backend:

```bash
npm run backend:dev
```

Backend URLs:

- API base: `http://localhost:3000/api/v1`
- Health: `http://localhost:3000/health`
- Swagger: `http://localhost:3000/docs`

Run mobile Metro:

```bash
npm run mobile:start
```

Run Android:

```bash
npm run android --workspace mobile
```

Run iOS:

```bash
cd mobile/ios
bundle install
bundle exec pod install
cd ../..
npm run ios --workspace mobile
```

Mobile API base:

- Android emulator: `http://10.0.2.2:3000/api/v1`
- iOS simulator: `http://localhost:3000/api/v1`

## Default Admin

```text
Email: admin@bullcars.in
Password: Admin@12345
```

## API Response Format

Success:

```json
{
  "success": true,
  "message": "Success message",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Error message",
  "errors": []
}
```

## Product Flow

BullCars has two main registration types:

- Personal Use
- Business Use

Personal users can:

- Search approved vehicles by district/city/service type
- Book self-drive, cab, ride-share, or transport vehicles
- Apply to become a partner
- Give reviews
- Use referrals

Business users can:

- Register a business
- Wait for admin approval
- Add vehicles based on business rules and vehicle limits
- Receive booking requests

Admin can:

- View users, partners, businesses, vehicles
- Approve or reject partner applications
- Approve or reject businesses
- Approve or reject vehicles
- Block or unblock users
- Create and manage dynamic rules

## Backend Flow

1. User registers through `/auth/register`.
2. Password is hashed with bcrypt.
3. Unique referral code is generated for every user.
4. If a referral code is used, referral record is created.
5. User logs in through `/auth/login`.
6. Backend returns JWT access token and refresh token.
7. Protected APIs require `Authorization: Bearer <token>`.
8. Role middleware protects admin-only routes.

## Partner Flow

1. Personal user applies through `/partners/apply`.
2. Partner type can be:
   - `vehicle_partner`
   - `driver_partner`
   - `vehicle_driver_partner`
3. Backend checks dynamic rules and referral count.
4. Application status starts as `pending`.
5. Admin approves/rejects through `/partners/:id/approval`.
6. Approved partner can add vehicles.
7. Personal partner default vehicle limit is 1 unless admin rules unlock more.

## Business Flow

1. Business user creates business through `/businesses`.
   - Supported business types: `self_drive`, `cab`, `ride_share`, `transport`, `car_sell`
2. Business can submit KYC during registration:
   - `kycConsent`
   - `kycIdType`: `aadhaar`, `pan`, `voter_id`, `passport`, `driving_license`
   - `kycIdNumber`
   - `kycFrontImage`
   - `kycBackImage`
3. Business status starts as `pending`.
4. Backend calculates vehicle limit from dynamic rules.
5. Admin approves/rejects through `/businesses/:id/approval/:status`.
6. Admin verifies/rejects KYC through `/businesses/:id/kyc/:status`.
7. Business owners with submitted KYC can login while KYC is pending.
8. Business owners approved without KYC get 30 days to submit KYC, then are blocked until KYC is submitted.
9. Approved business can add vehicles up to its allowed limit.

## Admin Feature Builder

Admin can create platform features dynamically from the admin panel.

Configurable fields:

- Feature key and display name
- Feature type: `vehicle_limit`, `sale_listing`, `agreement`, `review_access`, `competitor_offer`, `aadhaar_verified`, `booking_leads`, `custom`
- Applies to: `self_drive`, `cab`, `ride_share`, `transport`, `car_sell`, `all`
- Unlock by: `referral`, `payment`, `both`
- Referral points
- Verified referral requirement
- Unverified referral requirement
- Payment amount
- Validity days, or `0` for lifetime
- Granted vehicle limit, booking limit, lead credits, sale listing limit
- Review access and competitor offer access grants

Unlocked features are stored per user with their capability type and service scope, so custom admin features can apply to limits and access checks without hardcoding every feature name.

## Vehicle Flow

1. Partner/business adds vehicle through `/vehicles`.
2. Backend checks:
   - Owner type
   - Partner/business approval
   - Vehicle limit
3. Vehicle starts as `pending`.
4. Admin approves/rejects through `/vehicles/:id/approval/:status`.
5. Public search only returns approved/active vehicles.

Required vehicle registration fields:

- `ownerType`: `business` or `personal_partner`
- `businessId` for business vehicles
- `vehicleType`
- `serviceTypes`
- `brand`
- `model`
- `variant`
- `fuelType`: `petrol`, `diesel`, `cng`, `electric`, `hybrid`
- `transmission`: `manual`, `automatic`
- `registrationNumber`
- `images`
- `rcImage`
- `hasInsurance`
- `insuranceValidTill` when insurance is yes
- `hasYellowNumberPlate`
- `hasPermit` when yellow number plate is yes
- `permitStates` and `permitValidTill` when permit is yes
- `registeredOwnerName`
- `ownerRelation`: `self`, `other`
- `ownerContactEmail` and `ownerContactMobile` when owner relation is other
- `features`: `ac`, `alloyWheels`, `bassTube`, `screen`, `sunroof`

Vehicle search supports:

- `state`
- `district`
- `city`
- `vehicleType`
- `serviceType`

Example:

```bash
GET /api/v1/vehicles/search?district=Jaipur&serviceType=self_drive
```

## Booking Flow

1. Customer creates booking request through `/bookings`.
2. Booking status starts as `pending`.
3. Owner can accept or reject.
4. Customer can confirm or cancel.
5. Owner can mark booking completed.
6. Review can be submitted after booking flow.

Booking statuses:

- `pending`
- `accepted`
- `rejected`
- `confirmed`
- `completed`
- `cancelled`

## Review Flow

Reviews are two-way:

- Customer can review owner/vehicle/driver
- Owner can review customer

Public reviews are available through:

```bash
GET /api/v1/reviews/user/:userId
```

## Dynamic Rules Flow

Admin can create rules through `/rules`.

Rules control:

- Referral requirement
- Payment amount
- Vehicle limit
- Booking limit
- Lead credits
- Review access

Example seeded rules:

- Personal Partner Default: 5 referrals, 1 vehicle
- Business Owner Starter: 10 referrals/payment, 5 vehicles
- Driver Partner: 3 referrals, driver booking access

## District Search APIs

```bash
GET /api/v1/search/vehicles?district=Jaipur
GET /api/v1/search/drivers?district=Jaipur
GET /api/v1/search/partners?district=Jaipur
GET /api/v1/search/businesses?district=Jaipur
```

## Main Backend Routes

Auth:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`

Users:

- `GET /api/v1/users/me`

Partners:

- `POST /api/v1/partners/apply`
- `GET /api/v1/partners`
- `PATCH /api/v1/partners/:id/approval`

Businesses:

- `POST /api/v1/businesses`
- `GET /api/v1/businesses/mine`
- `GET /api/v1/businesses`
- `PATCH /api/v1/businesses/:id/approval/:status`

Vehicles:

- `GET /api/v1/vehicles/search`
- `POST /api/v1/vehicles`
- `GET /api/v1/vehicles`
- `PATCH /api/v1/vehicles/:id/approval/:status`

Bookings:

- `POST /api/v1/bookings`
- `GET /api/v1/bookings/mine`
- `PATCH /api/v1/bookings/:id/status`

Rules:

- `GET /api/v1/rules`
- `POST /api/v1/rules`

Referrals:

- `GET /api/v1/referrals/me`

Reviews:

- `POST /api/v1/reviews`
- `GET /api/v1/reviews/user/:userId`

Admin:

- `GET /api/v1/admin/users`
- `GET /api/v1/admin/partners`
- `GET /api/v1/admin/businesses`
- `GET /api/v1/admin/vehicles`
- `PATCH /api/v1/admin/users/:id/:status`

## Mobile App Flow

Mobile app screens are inside `mobile/src/App.js`.

Current MVP screens:

- Login/Register
- Marketplace vehicle search
- Booking request
- Partner application
- Business registration
- Profile/logout

Branding:

- App name: BullCars
- Logo asset: `mobile/assets/logo.jpeg`

## Important Notes

- `node_modules/` is intentionally ignored and should not be committed.
- Install dependencies with `npm install` after cloning.
- The root project uses npm workspaces for `backend` and `mobile`.
- Backend is JavaScript only.
- Mobile app is React Native CLI JavaScript only.
- Expo is not used.
- NestJS is not used.
- Advanced wallet, payments, settlements, damage, analytics, and journey tracking are phase 2.
# BullCars
