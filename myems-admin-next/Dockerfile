FROM node:latest AS build-stage
WORKDIR /opt
COPY . .

# use this for node v22 or above, note that the default command maybe slow at sometime
RUN npm i

# use this if above command is slow or unavialiable
# RUN npm i --registry https://registry.npm.taobao.org

RUN npm run build


FROM nginx:latest AS production-stage

# RUN apt update && apt install -y nano telnet

# remove the default config
RUN rm /etc/nginx/conf.d/default.conf && rm /etc/nginx/nginx.conf

# create new root folder and the upload directory served at /upload/
RUN mkdir -p /var/www/myems-admin-next /var/www/myems-admin/upload

# Host nginx keeps nginx.conf (127.0.0.1). The container generates nginx.conf
# at start so /api reaches myems-api on the host or another container.
COPY nginx.docker.conf /etc/nginx/nginx.docker.conf
COPY docker-entrypoint.d/40-myems-api-upstream.sh /docker-entrypoint.d/40-myems-api-upstream.sh
RUN chmod +x /docker-entrypoint.d/40-myems-api-upstream.sh

COPY --from=build-stage /opt/dist/ /var/www/myems-admin-next
ENV MYEMS_API_UPSTREAM=http://host.docker.internal:8000/
EXPOSE 8002
CMD ["nginx", "-c", "/etc/nginx/nginx.conf", "-g", "daemon off;"]
