# Create an Express + Prisma project, step by step

Follow the steps in order. Each step says **which file** to create and **what to write** in it.

At the end you will have a working API where a user can register.

## What you will create

The number shows the step where you create it.

```
my-app/
├── package.json                     (1, 2)
├── tsconfig.json                    (3)
├── prisma.config.ts                 (4)
├── .env                             (5)
├── .gitignore                       (5)
├── prisma/
│   └── schema/
│       ├── schema.prisma            (6)
│       ├── enum.prisma              (6)
│       └── user.prisma              (6)
├── generated/prisma/                (7)  Prisma makes this
└── src/
    ├── config/
    │   └── index.ts                 (8)
    ├── lib/
    │   └── prisma.ts                (9)
    ├── utils/
    │   ├── appError.ts              (10)
    │   ├── catchAsync.ts            (10)
    │   └── sendRespons.ts           (10)
    ├── middleware/
    │   ├── notFound.ts              (11)
    │   └── globalErrorHandler.ts    (11)
    ├── modules/
    │   └── user/
    │       ├── user.interface.ts    (12)
    │       ├── user.service.ts      (12)
    │       ├── user.controller.ts   (12)
    │       └── user.router.ts       (12)
    ├── app.ts                       (13)
    └── server.ts                    (14)
```

**Why this order?** Each file only uses files made before it, so you don't get import errors on the way.

**Before you start:** install Node.js and PostgreSQL, and create an empty database, for example `my_db`.

---

## Step 1: Create the project and install packages

```bash
mkdir my-app
cd my-app
npm init -y
```

Packages the app needs to run:
```bash
npm install express cors cookie-parser dotenv http-status bcryptjs jsonwebtoken pg @prisma/client@7 @prisma/adapter-pg@7
```

Tools for coding:
```bash
npm install -D typescript tsx prisma@7 @types/node @types/express @types/cors @types/cookie-parser @types/jsonwebtoken @types/pg
```

`@7` is important. This guide is for Prisma 7, and a newer version may work differently.

---

## Step 2: Edit `package.json`

Change these two parts and leave the rest:

```json
"type": "module",
"scripts": {
  "dev": "tsx watch src/server.ts"
}
```

---

## Step 3: Create `tsconfig.json`

**Why:** the TypeScript settings.

<!-- file: tsconfig.json -->
```json
{
  "compilerOptions": {
    "outDir": "./dist",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2023",
    "types": ["node"],
    "strict": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "skipLibCheck": true
  },
  "exclude": ["node_modules", "dist"]
}
```

---

## Step 4: Set up Prisma

```bash
npx prisma init --datasource-provider postgresql --output ../generated/prisma
```

This makes `prisma/schema.prisma`, `prisma.config.ts` and `.env`.

Now **delete** `prisma/schema.prisma`. We will make a `prisma/schema/` folder instead, so each table has its own file.

Change `prisma.config.ts` to this:

<!-- file: prisma.config.ts -->
```ts
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
```

---

## Step 5: Edit `.env` and `.gitignore`

`.env` holds your secret values:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/my_db"
PORT=5000
APP_URL=http://localhost:3000
BCRYPT_SALT_ROUNDS=10
```

`.gitignore` keeps these out of GitHub:
```
node_modules
.env
dist
/generated/prisma
```

---

## Step 6: Create the tables

Create the folder `prisma/schema/` with three files.

**`prisma/schema/schema.prisma`**: the main settings
<!-- file: prisma/schema/schema.prisma -->
```prisma
generator client {
  provider = "prisma-client"
  output   = "../../generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

**`prisma/schema/enum.prisma`**: fixed choices
<!-- file: prisma/schema/enum.prisma -->
```prisma
enum Role {
  USER
  ADMIN
}
```

**`prisma/schema/user.prisma`**: the user table
<!-- file: prisma/schema/user.prisma -->
```prisma
model user {
  id        String   @id @default(uuid())
  name      String   @db.VarChar(255)
  email     String   @unique
  password  String
  role      Role     @default(USER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("users")
}
```

---

## Step 7: Send the tables to the database

```bash
npx prisma migrate dev --name init
npx prisma generate
```

- `migrate dev` creates the tables in PostgreSQL
- `generate` creates the `generated/prisma/` folder, which our code imports

Run both again every time you change a table.

---

## Step 8: Create `src/config/index.ts`

**Why:** reads `.env` in one place.

<!-- file: src/config/index.ts -->
```ts
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export default {
    port: process.env.PORT,
    database_url: process.env.DATABASE_URL!,
    app_url: process.env.APP_URL,
    bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,
};
```

---

## Step 9: Create `src/lib/prisma.ts`

**Why:** makes one database connection for the whole app.

<!-- file: src/lib/prisma.ts -->
```ts
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import config from "../config";

const adapter = new PrismaPg({ connectionString: config.database_url });

export const prisma = new PrismaClient({ adapter });
```

---

## Step 10: Create the utils

**`src/utils/appError.ts`**: an error with a status code
<!-- file: src/utils/appError.ts -->
```ts
class appError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
    }
}

export default appError;
```

**`src/utils/catchAsync.ts`**: no `try/catch` needed in controllers
<!-- file: src/utils/catchAsync.ts -->
```ts
import { Request, Response, NextFunction } from "express";

export const catchAsync = (fn: Function) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            await fn(req, res, next);
        } catch (error) {
            next(error);
        }
    };
};
```

**`src/utils/sendRespons.ts`**: every success reply has the same shape
<!-- file: src/utils/sendRespons.ts -->
```ts
import { Response } from "express";

type TsendResponse<T> = {
    status: boolean;
    statusCode: number;
    message: string;
    data: T;
};

export const sendResponse = <T>(res: Response, data: TsendResponse<T>) => {
    res.status(data.statusCode).json(data);
};
```

---

## Step 11: Create the middleware

**`src/middleware/notFound.ts`**: for URLs that don't exist
<!-- file: src/middleware/notFound.ts -->
```ts
import { Request, Response } from "express";

export const notFound = (req: Request, res: Response) => {
    res.status(404).json({
        status: false,
        statusCode: 404,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
};
```

**`src/middleware/globalErrorHandler.ts`**: all errors come here
<!-- file: src/middleware/globalErrorHandler.ts -->
```ts
import { NextFunction, Request, Response } from "express";

// Must have all 4 parameters
export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err?.statusCode || 500;
    res.status(statusCode).json({
        status: false,
        statusCode,
        // only show our own messages, hide the details of unexpected errors
        message: err?.statusCode ? err.message : "Internal Server Error",
    });
};
```

---

## Step 12: Create your first module

Create the folder `src/modules/user/` with four files, in this order.

**1. `user.interface.ts`**: the type of the data
<!-- file: src/modules/user/user.interface.ts -->
```ts
export interface IRegisterUser {
    name: string;
    email: string;
    password: string;
}
```

**2. `user.service.ts`**: the database work
<!-- file: src/modules/user/user.service.ts -->
```ts
import bcrypt from "bcryptjs";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import appError from "../../utils/appError";
import { IRegisterUser } from "./user.interface";

const registerUserInDb = async (payload: IRegisterUser) => {
    const { name, email, password } = payload;

    if (!name || !email || !password) {
        throw new appError(400, "Name, email and password are required");
    }

    const isUserExist = await prisma.user.findUnique({ where: { email } });
    if (isUserExist) {
        throw new appError(409, "User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, Number(config.bcrypt_salt_rounds));

    return prisma.user.create({
        data: { name, email, password: hashedPassword },
        omit: { password: true }, // never send the password back
    });
};

export const userService = { registerUserInDb };
```

**3. `user.controller.ts`**: takes the request, sends the response
<!-- file: src/modules/user/user.controller.ts -->
```ts
import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendRespons";
import { userService } from "./user.service";

const registerUser = catchAsync(async (req: Request, res: Response) => {
    const user = await userService.registerUserInDb(req.body);

    sendResponse(res, {
        status: true,
        statusCode: 201,
        message: "User registered successfully",
        data: user,
    });
});

export const userController = { registerUser };
```

**4. `user.router.ts`**: the URLs
<!-- file: src/modules/user/user.router.ts -->
```ts
import { Router } from "express";
import { userController } from "./user.controller";

const router = Router();

router.post("/register", userController.registerUser);

export const userRouter = router;
```

---

## Step 13: Create `src/app.ts`

**Why:** sets up Express and joins all the routes. The order matters.

<!-- file: src/app.ts -->
```ts
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import config from "./config";
import { globalErrorHandler } from "./middleware/globalErrorHandler";
import { notFound } from "./middleware/notFound";
import { userRouter } from "./modules/user/user.router";

const app: Application = express();

// 1. Setup
app.use(cors({ origin: config.app_url, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 2. Routes
app.get("/", (req: Request, res: Response) => {
    res.send("Server is running");
});
app.use("/app/users", userRouter);

// 3. Always last
app.use(notFound);
app.use(globalErrorHandler);

export default app;
```

---

## Step 14: Create `src/server.ts`

**Why:** connects the database, then starts the server.

<!-- file: src/server.ts -->
```ts
import app from "./app";
import config from "./config";
import { prisma } from "./lib/prisma";

async function main() {
    try {
        await prisma.$connect();
        console.log("Database connected successfully");

        app.listen(config.port, () => {
            console.log(`Server is running on port ${config.port}`);
        });
    } catch (err) {
        console.error(err);
        await prisma.$disconnect();
        process.exit(1);
    }
}

main();
```

---

## Step 15: Run and test

```bash
npm run dev
```

1. Open `http://localhost:5000`. You should see `Server is running`.
2. In Postman, send `POST http://localhost:5000/app/users/register` with **Body → raw → JSON**:
   ```json
   {
     "name": "Test",
     "email": "test@example.com",
     "password": "123456"
   }
   ```
3. You should get status `201` and the new user, without the password.
4. Run `npx prisma studio` to see the user in the database.

---

## Step 16: Add more features

For each new feature, for example posts, repeat the same steps:

1. Create the table: `prisma/schema/post.prisma`
2. Run `npx prisma migrate dev --name add_post`, then `npx prisma generate`
3. Create the folder `src/modules/posts/`
4. Create the files: `post.interface.ts` → `post.service.ts` → `post.controller.ts` → `post.router.ts`
5. Add the router in `app.ts`, in the "Routes" part:
   ```ts
   app.use("/app/posts", postsRouter);
   ```

**What to add next, in this order:**

| Add | Files to create | Read |
|---|---|---|
| Login | `utils/jwt.ts`, `modules/auth/` | `utils.md` |
| Protected routes | `middleware/auth.ts` | `middleware.md` |
| Clear Prisma errors | `utils/handlePrismaError.ts` | `utils.md` |
| Payments | `lib/stripe.ts`, `modules/subscription/`, `modules/stripe/` | `stripe.md` |

---

## Remember: one job for each file

```
request → router → controller → service → database
                       ↓
                 sendResponse → user
```

| File | Its job |
|---|---|
| Router | Which URL calls which controller |
| Controller | Takes the request, sends the response |
| Service | Database work and rules |
| Interface | TypeScript types |
