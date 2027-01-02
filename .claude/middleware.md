# Middleware

**What is a middleware?** A function that runs between the request and the response. It can check the request, stop it, or let it continue with `next()`.

| File | In one line |
|---|---|
| `auth.ts` | Checks who the user is and if they are allowed |
| `notFound.ts` | Replies 404 when the URL doesn't exist |
| `globalErrorHandler.ts` | Sends every error in the same shape |

---

## 1. auth

**What it does:** protects a route. Only logged-in users with the right role can pass.

**Why:** we write the login check once, not in every controller.

**How to use:** put it before the controller and list the allowed roles.
```ts
router.post("/", auth(Role.USER, Role.ADMIN), postController.createPost);
```

**Steps inside:**
1. Get the token from the cookie, or from the `Authorization` header
2. Check that the token is real and not expired
3. Check that the user's role is in the list
4. Find the user in the database
5. Check that the user is not `BLOCKED`
6. Save the user's info in `req.user` and call `next()`

After this, the controller can use `req.user!.id`. Only use `req.user!` on routes that have `auth(...)`. On other routes it is empty.

**Used in:** the user, posts, comments and subscription routers.

---

## 2. notFound

**What it does:** replies with a 404 when no route matches.

**Why:** without it, Express sends an HTML page. Our frontend needs JSON.

**Example reply:**
```json
{
  "status": false,
  "statusCode": 404,
  "message": "Route not found: GET /nope"
}
```

**Used in:** `app.ts`, after all the routes.

---

## 3. globalErrorHandler

**What it does:** all errors come here. It prints the full error in the terminal and sends a short message to the user.

**Why:** we handle errors in one place, and every error looks the same.

**How it picks the status code:**
1. Prisma error: uses `handlePrismaError`
2. `appError`: uses its own status code
3. Anything else: 500

For Prisma errors, the reply also has an `error` field with the original message. This is only to help while developing. Set `NODE_ENV=production` on the live server to hide it.

It must have all 4 parameters `(err, req, res, next)`. With fewer, Express doesn't treat it as an error handler.

**Used in:** `app.ts`, as the very last one.

---

## Order in `app.ts`

The order matters, because Express runs them from top to bottom.

```
1. cors
2. /webhook              (needs the raw body, so above express.json)
3. express.json, express.urlencoded, cookieParser
4. all routes            (auth runs inside these)
5. notFound
6. globalErrorHandler    (always last)
```

Add new routers in step 4. If you put one below `notFound`, it will always reply 404.
