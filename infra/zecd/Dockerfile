# zecd from the official release tarball (checksum-pinned), for linux/amd64 and linux/arm64.
FROM debian:bookworm-slim
ARG ZECD_VERSION=0.11.0-rc1
ARG TARGETARCH
ARG SHA256_amd64=ec47faf897bc0a0319e21d823424e368c3a3a4f1fa345ba6cde7a33cc1c348d9
ARG SHA256_arm64=8fefeb87f0843532b403f14fc9bebf259c5a97389bb1e019e8760ab3b66e9e33
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
RUN set -eux; \
    f="zecd-${ZECD_VERSION}-linux-${TARGETARCH}.tar.gz"; \
    curl -fsSL -o "/tmp/$f" "https://github.com/zecrocks/zecd/releases/download/v${ZECD_VERSION}/$f"; \
    eval "sum=\${SHA256_${TARGETARCH}}"; \
    echo "$sum  /tmp/$f" | sha256sum -c -; \
    tar xzf "/tmp/$f" -C /tmp; \
    install -m 0755 "/tmp/zecd-${ZECD_VERSION}-linux-${TARGETARCH}/zecd" /usr/local/bin/zecd; \
    rm -rf /tmp/zecd-*; \
    zecd --version
COPY entrypoint.sh /usr/local/bin/zecd-entrypoint
RUN chmod +x /usr/local/bin/zecd-entrypoint
VOLUME /data
EXPOSE 18232 9233
ENTRYPOINT ["zecd-entrypoint"]
