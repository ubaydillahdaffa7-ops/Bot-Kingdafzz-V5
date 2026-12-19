FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=10000
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
  python3 make g++ pkg-config ca-certificates ffmpeg \
  libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
  && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY . .
RUN mkdir -p database/assets database/audio logs tmp
EXPOSE 10000
CMD ["npm", "start"]
