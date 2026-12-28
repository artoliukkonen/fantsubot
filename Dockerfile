FROM node:26-alpine
WORKDIR /app

RUN apk add --no-cache python3 make g++ py3-pip yarn

COPY package*.json yarn.lock* ./

RUN yarn config set registry https://registry.npmjs.org/ && yarn install --frozen-lockfile  # cache-buster: 2026-12-28-lowdb7

COPY . .

RUN yarn build

EXPOSE 3000
CMD ["yarn", "start:prod"]

VOLUME ["/app/db.json"]