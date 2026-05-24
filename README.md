```markdown
# هيكل مجلد المشروع المقترح

## Monorepo (Frontend)

```
frontend/
├── packages/
│   ├── web-app/             # تطبيق الويب (React.js, TypeScript, Tailwind CSS)
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── layouts/
│   │   │   ├── pages/
│   │   │   ├── store/       # Redux Toolkit / Zustand
│   │   │   ├── styles/
│   │   │   ├── utils/
│   │   │   ├── App.tsx
│   │   │   ├── index.tsx
│   │   │   └── vite-env.d.ts
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── tailwind.config.js
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   ├── desktop-app/         # تطبيق سطح المكتب (Electron, React.js, TypeScript)
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── main/
│   │   │   ├── preload/
│   │   │   └── renderer/    # نفس هيكل web-app/src
│   │   ├── package.json
│   │   ├── electron-builder.yml
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   ├── mobile-app/          # تطبيق الجوال (React Native, TypeScript)
│   │   ├── assets/
│   │   ├── components/
│   │   ├── navigation/
│   │   ├── screens/
│   │   ├── store/
│   │   ├── App.tsx
│   │   ├── app.json
│   │   ├── babel.config.js
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── shared/
│       ├── components/
│       ├── hooks/
│       ├── utils/
│       ├── types/
│       └── package.json
├── .eslintrc.js
├── .prettierrc.js
├── package.json
├── tsconfig.json
└── README.md
```

## Backend

```
backend/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   │   └── auth.middleware.ts
│   │   └── rbac.middleware.ts
│   ├── models/
│   │   ├── tenant.model.ts
│   │   ├── user.model.ts
│   │   ├── role.model.ts
│   │   ├── permission.model.ts
│   │   ├── menuItem.model.ts
│   │   ├── order.model.ts
│   │   └── orderItem.model.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── tenant.routes.ts
│   │   ├── user.routes.ts
│   │   ├── menu.routes.ts
│   │   └── order.routes.ts
│   ├── services/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## Database

```
database/
├── migrations/
│   ├── 001_initial_schema.sql
│   └── ...
├── seeders/
│   ├── 001_initial_data.sql
│   └── ...
└── README.md
```
```
