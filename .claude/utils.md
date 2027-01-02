# Utils

**What is a util?** A small helper function that many files need. We write it once in `src/utils/` and import it, so we don't repeat the same code.

| File | In one line |
|---|---|
| `catchAsync.ts` | Catches errors, so we don't write `try/catch` in every controller |
| `sendRespons.ts` | Sends every success response in the same shape |
| `appError.ts` | An error with a status code, like 404 or 401 |
| `jwt.ts` | Makes and checks login tokens |
| `handlePrismaError.ts` | Turns long Prisma errors into short, clear messages |

---

## 1. catchAsync

**What it does:** wraps a controller. If anything inside fails, it sends the error to `globalErrorHandler` with `next(error)`.

**Why:** without it, every controller needs its own `try/catch`.

**How to use:**
```ts
const getSinglePost = catchAsync(async (req: Request, res: Response) => {
    // no try/catch needed here
});
```

**Used in:** every controller, and `middleware/auth.ts`.

---

## 2. sendResponse (file: `sendRespons.ts`)

**What it does:** sends a success response with `status`, `statusCode`, `message`, `data` and `metadata`.

**Why:** the frontend always gets the same shape, so it's easy to read.

**How to use:**
```ts
sendResponse(res, {
    status: true,
    statusCode: 200,
    message: "Post retrieved successfully",
    data: post,
});
```

`metadata` is optional. Use it for page numbers: `page`, `limit`, `total`, `totalPages`. If you don't send it, it is `null`.

**Used in:** controllers.

---

## 3. appError

**What it does:** a normal error, plus a status code.

**Why:** `throw new Error("...")` has no status code, so the user always gets a 500. With `appError` we choose the right one.

**How to use:**
```ts
throw new appError(404, "Post not found");
```

**Codes we use most:**
- `400`: the user sent wrong data
- `401`: not logged in, or wrong password
- `403`: logged in, but not allowed
- `404`: not found
- `409`: already exists

**Used in:** services.

---

## 4. jwtUtils (file: `jwt.ts`)

**What it does:** has two functions.
- `tokenCreate`: makes a token when the user logs in
- `verifyToken`: checks that a token is real and not expired

**Why:** the token tells us who the user is on each request, so they don't send their password every time.

**How to use:**
```ts
const token = jwtUtils.tokenCreate(userData, secret, expiresIn);
const user = jwtUtils.verifyToken(token, secret);
```

Never put a password in a token. Anyone who has the token can read what's inside.

**Used in:** `auth.service.ts` (login and refresh token) and `middleware/auth.ts` (checks each request).

---

## 5. handlePrismaError

**What it does:** takes a Prisma error and gives back our own status code and message. If it isn't a Prisma error, it gives back `null`.

**Why:** Prisma errors are long and hard to read, and they show our code and file paths.

**Examples:**

| Prisma error | Our message |
|---|---|
| Missing field | `email is required` |
| Wrong type | `Invalid value for title` |
| `P2002` (duplicate) | `This email is already in use` |
| `P2025` (not found) | `Record not found` |
| `P1001` (database is down) | `Database is not available. Please try again later` |

To add a new message, add a `case` in the `switch` with the Prisma error code.

**Used in:** only `middleware/globalErrorHandler.ts`. You don't call it yourself.

---

## How they work together

**When all goes well:**
```
request → auth (jwtUtils) → controller (catchAsync) → service → sendResponse → user
```

**When something fails:**
```
service throws appError or a Prisma error
  → catchAsync catches it
  → globalErrorHandler (uses handlePrismaError for Prisma errors)
  → user gets { status: false, statusCode, message }
```
