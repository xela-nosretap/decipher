FROM node:24-alpine
WORKDIR /app
COPY index.html style.css game.js server.mjs ./
COPY --chown=node:node data/ /data/players/
USER node
EXPOSE 8080
CMD ["node","server.mjs"]
