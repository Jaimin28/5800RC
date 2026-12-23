FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

COPY assets/ assets/
COPY config/ config/
COPY layout/ layout/
COPY locales/ locales/
COPY sections/ sections/
COPY snippets/ snippets/
COPY templates/ templates/
COPY tests/fixtures.cjs tests/mock.cjs tests/preview.cjs tests/render.cjs tests/

USER node
ENV RC_CONTAINER=1
EXPOSE 5800
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 5800) + '/cart.js').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "tests/preview.cjs"]
