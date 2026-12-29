# Lấy mysqldump và mysql đúng phiên bản máy chủ để sao lưu/phục hồi.
FROM mysql:8.4 AS mysql

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production TZ=Asia/Ho_Chi_Minh
COPY --from=mysql /usr/bin/mysqldump /usr/bin/mysql /opt/mysql/bin/
COPY --from=mysql /usr/lib64/libssl.so.3 /usr/lib64/libcrypto.so.3 /usr/lib64/libncurses.so.6 /usr/lib64/libtinfo.so.6 /opt/mysql/lib/
RUN for l in mysqldump mysql; do \
      printf '#!/bin/sh\nLD_LIBRARY_PATH=/opt/mysql/lib exec /opt/mysql/bin/%s "$@"\n' $l > /usr/local/bin/$l; \
      chmod +x /usr/local/bin/$l; \
    done && mysqldump --version && mysql --version
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY test ./test
RUN mkdir -p /app/backups && chown node:node /app/backups
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
