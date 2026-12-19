# myems-admin-next

Chinese version: [README_CN.md](README_CN.md)

## Introduction

Admin UI for MyEMS system settings, including energy categories, meters, spaces, users and privileges, and alarm rules.

The UI reads and writes data through myems-api. Start myems-api before using this UI. The default API address is `http://127.0.0.1:8000/`.

## Features

After login, the following modules are available:

- **System Settings**: Energy Categories, Tariffs, Emission Factors, Cost Centers, Contacts, Gateways, Protocols, Data Sources, Meters, Sensors, Equipments, Combined Equipments, Spaces, Tenants, Stores, Shopfloors, Energy Flow Diagrams, SVG, Distribution Systems, Menus, Knowledge Base, Working Calendar
- **Users & Privileges**: Users, Privileges, API Key, Audit Logs
- **Advanced Settings**: Commands, Control Mode, IoT SIM Card, Microgrids, Virtual Power Plants, Energy Storage Container, Energy Storage Power Station, Photovoltaic Power Station, Wind Farm, Email Servers, Advanced Report, Energy Plan File
- **FDD**: Rules, SMS Alarm, Email Alarm, Web Alarm, WeChat Alarm

The UI supports 20 languages. You can switch language on the login page or after login.

## Dependencies

- A running myems-api instance
- Local development or production build: Node.js 22.22.2 or later, npm 10.9.7 or later
- Production deployment: nginx 1.18.0 or later

## Running locally

Confirm that myems-api is running on port `8000` of this machine, then run:

```bash
cd myems/myems-admin-next
npm install
npm run dev
```

Open [http://localhost:8002](http://localhost:8002) in a browser. The development server forwards `/api` requests to myems-api.

Uploaded files are downloaded from `/upload/{uuid}`. The development server reads them from the myems-api `UPLOAD_PATH` directory, default `/var/www/myems-admin/upload`. To use another directory, set `VITE_UPLOAD_DIR` and restart `npm run dev`.

To point the API at another address, copy `.env.development` to `.env.development.local`, change `VITE_API_PROXY_TARGET`, then run `npm run dev` again.

To preview a production build locally:

```bash
npm run build
npm run preview
```

## Production deployment

### Option 1: Docker

`127.0.0.1` inside the container is the container itself. At startup the image proxies `/api` to myems-api on the host (`http://host.docker.internal:8000/`). Confirm that myems-api is listening on host port `8000`, then build and run:

```bash
cd myems/myems-admin-next
docker build -t myems/myems-admin-next .
docker run -d -p 8002:8002 --add-host=host.docker.internal:host-gateway -v /myems-upload:/var/www/myems-admin/upload:ro --log-opt max-size=1m --log-opt max-file=2 --restart always --name myems-admin-next myems/myems-admin-next
```

The image builds the UI with `npm run build`. Mount the same upload directory that myems-api writes to, so `/upload/{uuid}` can download knowledge files, energy plan files, and other uploaded files.

If myems-api is not on host port `8000`, set `MYEMS_API_UPSTREAM` and keep the trailing `/`:

```bash
# myems-api on another machine
docker run -d -p 8002:8002 -e MYEMS_API_UPSTREAM=http://192.168.1.8:8000/ -v /myems-upload:/var/www/myems-admin/upload:ro --log-opt max-size=1m --log-opt max-file=2 --restart always --name myems-admin-next myems/myems-admin-next

# myems-api in container myems-api on the same Docker network
docker run -d -p 8002:8002 --network myems -e MYEMS_API_UPSTREAM=http://myems-api:8000/ -v /myems-upload:/var/www/myems-admin/upload:ro --log-opt max-size=1m --log-opt max-file=2 --restart always --name myems-admin-next myems/myems-admin-next
```

### Option 2: nginx on the host

#### 1. Build

```bash
cd myems/myems-admin-next
npm install
npm run build
```

The build output is in `dist/`. Production hosting only needs these static files.

The default API base URL is `/api`. The web server forwards `/api` to myems-api. To call the API cross-origin, edit `VITE_API_BASE_URL` in `.env.production`, for example `http://192.168.1.8:8000/`, rebuild, and enable CORS in myems-api.

#### 2. Install nginx and configure the site

Copy the files in `dist/` to the site directory, for example `/var/www/myems-admin-next`.

Create a site config, for example `/etc/nginx/conf.d/myems-admin-next.conf`. If myems-api is hosted on another server, replace `proxy_pass` with the actual address:

```nginx
server {
    listen 8002;
    server_name myems-admin-next;

    root /var/www/myems-admin-next;
    index index.html;

    client_max_body_size 512M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_connect_timeout 75;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    location /upload/ {
        alias /var/www/myems-admin/upload/;
        default_type application/octet-stream;
    }
}
```

`try_files` sends page refreshes back to `index.html`. The trailing `/` on `proxy_pass` strips the `/api` prefix from the request path. `/upload/` must point at the same directory as myems-api `UPLOAD_PATH`.

Check the config and reload nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

If a firewall is enabled, allow port `8002`.

#### 3. Access

If the server address is `192.168.1.8`, open the admin UI at [http://192.168.1.8:8002](http://192.168.1.8:8002).

## Login

1. Open the admin UI and go to the login page.
2. Enter the username, password, and captcha. The username field also accepts the account email or phone number.
3. Select the UI language, then log in.

Default account:

- Username: `administrator`
- Password: `!MyEMS1`

Change the password immediately after the first login. After a successful login, the UI opens the Spaces page.

## References

[1]. https://myems.cn

[2]. https://hassoft.cn
