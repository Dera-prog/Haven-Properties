FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=development

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci

COPY apps/api apps/api
COPY db db

WORKDIR /app/apps/api
EXPOSE 4000
CMD ["npm", "run", "dev"]
