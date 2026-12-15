FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
RUN chmod +x docker-entrypoint.sh \
    && mkdir -p uploads \
    && chown -R node:node uploads

USER node
EXPOSE 9400
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "server.js"]
