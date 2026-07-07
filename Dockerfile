FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js transition-tracker.html ./

RUN addgroup -g 1001 app && adduser -D -u 1001 -G app app \
    && mkdir -p /app/data && chown -R app:app /app
USER app

ENV PORT=3000
ENV DATA_DIR=/app/data

EXPOSE 3000

CMD ["node", "server.js"]
