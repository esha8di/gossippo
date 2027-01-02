# File and folder structure

```
gossippo/
├── .claude/                     notes about this project (.md files)
├── generated/prisma/            Prisma client, made by Prisma (don't edit)
├── node_modules/                installed packages (don't edit)
│
├── prisma/
│   ├── migrations/              history of database changes (don't edit old ones)
│   └── schema/
│       ├── schema.prisma        main Prisma settings
│       ├── enum.prisma          fixed choices: roles and statuses
│       ├── user.prisma          user table
│       ├── profile.prisma       profile table
│       ├── post.prisma          post table
│       ├── comment.prisma       comment table
│       └── subscription.prisma  subscription table
│
├── src/
│   ├── server.ts                connects the database and starts the server
│   ├── app.ts                   sets up Express and all the routes
│   │
│   ├── config/
│   │   └── index.ts             reads the values from .env
│   │
│   ├── lib/
│   │   ├── prisma.ts            database connection
│   │   └── stripe.ts            Stripe connection
│   │
│   ├── middleware/
│   │   ├── auth.ts              checks login and role
│   │   ├── notFound.ts          404 for unknown URLs
│   │   └── globalErrorHandler.ts  sends all error replies
│   │
│   ├── utils/
│   │   ├── appError.ts          error with a status code
│   │   ├── catchAsync.ts        catches errors in controllers
│   │   ├── handlePrismaError.ts short messages for Prisma errors
│   │   ├── jwt.ts               makes and checks tokens
│   │   └── sendRespons.ts       sends success replies
│   │
│   └── modules/                 one folder for each feature
│       ├── auth/                login and refresh token
│       ├── comments/            comments on posts
│       ├── posts/               blog posts
│       ├── stripe/              Stripe webhook
│       ├── subscription/        checkout
│       └── user/                register and profile
│
├── .env                         secret values (never push to GitHub)
├── .env.example                 shows which values .env needs
├── .gitignore                   files that git should skip
├── package.json                 packages and commands
├── package-lock.json            exact package versions (don't edit)
├── prisma.config.ts             tells Prisma where the schema is
└── tsconfig.json                TypeScript settings
```

---

## Files inside a module

Example: `src/modules/posts/`

```
posts/
├── post.router.ts       the URLs
├── post.controller.ts   request in, response out
├── post.service.ts      database work
└── post.interface.ts    TypeScript types
```

Not every module has all four:

| Module | Router | Controller | Service | Interface |
|---|---|---|---|---|
| auth | ✅ | ✅ | ✅ | ✅ |
| comments | ✅ | ✅ | ✅ | ✅ |
| posts | ✅ | ✅ | ✅ | ✅ |
| subscription | ✅ | ✅ | ✅ | no |
| user | ✅ | ✅ | ✅ | no |
| stripe | no (its route is in `app.ts`) | ✅ | ✅ | no |

---

## Where do I put new code?

| I want to add... | Put it in |
|---|---|
| A new feature | A new folder in `src/modules/` |
| A new table | A new file in `prisma/schema/` |
| A new role or status | `prisma/schema/enum.prisma` |
| A check that runs before controllers | `src/middleware/` |
| A small helper used in many files | `src/utils/` |
| A connection to an outside service | `src/lib/` |
| A new secret or setting | `.env`, then `src/config/index.ts` |

---

## File names

- Inside modules: `name.type.ts`, for example `post.service.ts`
- Other files: small first letter, for example `catchAsync.ts`
- Prisma files: the table name, for example `post.prisma`
