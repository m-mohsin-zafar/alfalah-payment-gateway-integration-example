# APG Payment Gateway Integration

Bank Alfalah Payment Gateway integration with Page Redirection flow.

## Project Structure

```
├── backend/               # Express.js API (CommonJS)
│   ├── controllers/      # Business logic
│   │   ├── paymentController.js
│   │   └── productController.js
│   ├── routes/          # API routes
│   │   ├── payment.js
│   │   └── products.js
│   ├── middleware/      # Custom middleware
│   │   └── validateConfig.js
│   ├── models/          # Data models
│   │   └── products.cjs
│   ├── utils/           # Utilities
│   │   └── encrypt.cjs  # AES encryption
│   ├── config.cjs       # Configuration loader
│   ├── store.cjs        # In-memory order storage
│   └── index.js         # Application entry point
│
└── frontend/             # Next.js app (TypeScript)
    └── app/
        ├── page.tsx                      # Product listing
        ├── checkout/page.tsx             # Checkout form
        └── apg/handshake-return/page.tsx # Payment result
```

## Features

- **Product Catalog**: Browse products with images and descriptions
- **Customer Form**: Collect name, email, and phone at checkout
- **Payment Methods**: Card payment and Buy Now Pay Later (BNPL)
- **Secure Processing**: Server-to-server handshake with Bank Alfalah
- **Payment Status**: Real-time order status checking
- **IPN Listener**: Webhook endpoint for payment notifications
- **Dark Theme**: Consistent UI across all pages

## Backend API

### Product Endpoints
- `GET /api/products` - List all products
- `GET /api/products/:id` - Get product details

### Payment Endpoints
- `POST /api/apg/init` - Initialize payment (handshake + SSO fields)
- `GET /api/apg/order-status?orderId=xxx` - Check payment status
- `POST /api/apg/listener` - IPN callback endpoint

## Setup Instructions

### 1. Backend Setup

**Install Dependencies:**
```bash
cd backend
npm install
```

**Configure Environment:**
Copy `.env.example` to `.env.local` and fill in your credentials:

```env
# Bank Alfalah Merchant Credentials
BAF_MERCHANT_ID=your_merchant_id
BAF_STORE_ID=your_store_id
BAF_MERCHANT_HASH=your_merchant_hash
BAF_MERCHANT_USERNAME=your_username
BAF_MERCHANT_PASSWORD=your_password

# Encryption Keys (from Bank Alfalah)
BAF_KEY1=your_key1
BAF_KEY2=your_key2
BAF_KEY_ENCODING=utf8  # utf8 | base64 | hex

# Return URL (must be publicly accessible)
BAF_RETURN_URL=http://localhost:3000/apg/handshake-return

# Optional: Override default sandbox URLs
# BAF_SANDBOX_HS_URL=https://sandbox.bankalfalah.com/HS/HS/HS
# BAF_SANDBOX_SSO_URL=https://sandbox.bankalfalah.com/SSO/SSO/SSO
# BAF_SANDBOX_ORDERSTATUS=https://sandbox.bankalfalah.com/HS/api/IPN/OrderStatus
```

**Important Notes:**
- `BAF_KEY_ENCODING`: Must match how Bank Alfalah provided the keys. Try `utf8` first, then `base64` or `hex` if handshake fails.
- `BAF_RETURN_URL`: Must be publicly accessible. For local testing, use ngrok:
  ```bash
  ngrok http 3000
  # Use the https URL as BAF_RETURN_URL
  ```

**Start Backend:**
```bash
npm run dev  # Runs on http://localhost:4000
```

### 2. Frontend Setup

**Install Dependencies:**
```bash
cd frontend
npm install
```

**Configure Backend URL (Optional):**
Create `.env.local` if backend is not on localhost:4000:
```env
NEXT_PUBLIC_APG_BACKEND_URL=http://localhost:4000
```

**Start Frontend:**
```bash
npm run dev  # Runs on http://localhost:3000
```

## Payment Flow

1. **User browses products** on home page
2. **Clicks "Buy Now"** → Redirected to checkout with productId
3. **Fills customer info** (name, email, phone) and selects payment method
4. **Frontend calls** `POST /api/apg/init` with productId and customer data
5. **Backend performs handshake** with Bank Alfalah (server-to-server)
   - Builds HS request with merchant credentials
   - Encrypts with AES-CBC → `HS_RequestHash`
   - POSTs to Bank Alfalah HS endpoint
   - Receives `AuthToken` from bank
6. **Backend builds SSO request** with AuthToken
   - Creates SSO map with product amount and transaction details
   - Encrypts with AES-CBC → `RequestHash`
   - Returns SSO URL and fields to frontend
7. **Frontend auto-submits form** to Bank Alfalah SSO URL (same window)
8. **User completes payment** on bank's secure page
9. **Bank redirects back** to `/apg/handshake-return?O={orderId}`
10. **Frontend fetches status** via `GET /api/apg/order-status?orderId={orderId}`
11. **Backend proxies** OrderStatus API call to bank
12. **Frontend displays result**:
    - ✓ Success: `TransactionStatus === "Paid"`
    - ✕ Failed: `TransactionStatus === "Failed"` or `null`
    - ⏳ Pending: Other statuses

## Debugging

### "Request Rejected" Error

**Most common causes:**

1. **Wrong key encoding**
   - Try changing `BAF_KEY_ENCODING` in `.env.local`
   - Test in order: `utf8` → `base64` → `hex`
   - Restart backend after each change

2. **Invalid RETURN_URL**
   - Must be publicly accessible
   - Use ngrok for local testing
   - Ensure URL matches exactly (no trailing slash differences)

3. **Incorrect credentials**
   - Verify all merchant credentials with Bank Alfalah
   - Check for extra spaces or newlines in `.env.local`

### Check Backend Logs

Backend logs include:
- Masked handshake fields (for security)
- Bank response data
- AuthToken received confirmation
- Order status API responses

### Inspect Network

Use browser DevTools Network tab to check:
- Frontend → Backend API calls
- Response data from backend
- Form submission to bank (check POST data)

## Development Tips

- **In-Memory Storage**: Orders are stored in memory. They'll be lost on server restart. For production, use a database.
- **Sample Products**: 4 demo products are included in `backend/models/products.cjs`. Modify or add more as needed.
- **Image Hosting**: Product images use Unsplash. For production, use your own CDN.
- **Webhooks**: IPN listener logs to console. Implement proper webhook handling for production.

## Production Checklist

- [ ] Replace in-memory store with database (PostgreSQL, MongoDB, etc.)
- [ ] Add proper error logging (Winston, Pino, etc.)
- [ ] Implement rate limiting on API endpoints
- [ ] Add request validation (Joi, Zod, etc.)
- [ ] Set up proper webhook verification
- [ ] Use production Bank Alfalah URLs
- [ ] Enable HTTPS for both frontend and backend
- [ ] Add order confirmation emails
- [ ] Implement proper session management
- [ ] Add unit and integration tests

## Tech Stack

**Backend:**
- Node.js + Express (CommonJS)
- axios (HTTP client)
- crypto (AES encryption)
- dotenv (environment config)
- morgan (request logging)

**Frontend:**
- Next.js 14+ (App Router)
- React 18+
- TypeScript
- Tailwind CSS
- next/image (optimized images)

## Support

For Bank Alfalah APG integration issues:
- Contact Bank Alfalah merchant support
- Provide support ID from error responses
- Include masked request hashes (never share raw keys)

## License

MIT
