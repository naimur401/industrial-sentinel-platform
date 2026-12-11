FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci
COPY prisma ./prisma/
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npx prisma generate && npm run build

FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
COPY package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY prisma ./prisma/

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
