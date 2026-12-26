# The site and the game server in one container. Made for Dokku, but runs anywhere Docker does.
# There is no EXPOSE on purpose: without it, Dokku serves the app on port 80 and passes PORT (5000).
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY . .
USER node
CMD ["node", "joc/server/index.js"]
