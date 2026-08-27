FROM node:22.23.0-bookworm AS build
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/validation/package.json packages/validation/package.json
RUN pnpm install --frozen-lockfile
COPY apps ./apps
COPY packages ./packages
COPY deploy ./deploy
ENV NEXT_PUBLIC_API_URL=/api
RUN pnpm --filter @qa/types build && pnpm --filter @qa/validation build && pnpm --filter @qa/database build && pnpm --filter @qa/api build && pnpm --filter @qa/web build

FROM node:22.23.0-bookworm AS runtime
WORKDIR /workspace
RUN apt-get update && apt-get install -y --no-install-recommends nginx supervisor && rm -rf /var/lib/apt/lists/*
RUN corepack enable
COPY --from=build /workspace/package.json /workspace/pnpm-lock.yaml /workspace/pnpm-workspace.yaml ./
COPY --from=build /workspace/apps ./apps
COPY --from=build /workspace/packages ./packages
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /workspace/deploy/supervisord.conf /etc/supervisor/supervisord.conf
ENV NODE_ENV=production
EXPOSE 8080
CMD ["supervisord", "-c", "/etc/supervisor/supervisord.conf"]
