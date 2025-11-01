# Docker Development Setup

This guide will help you quickly start both the client and server using Docker Compose.

## 🚀 Quick Start

### Start the entire stack:

```bash
docker-compose up
```

### Start in detached mode (background):

```bash
docker-compose up -d
```

### View logs:

```bash
# All services
docker-compose logs -f

# Only server
docker-compose logs -f server

# Only client
docker-compose logs -f client
```

### Stop the services:

```bash
docker-compose down
```

### Rebuild after dependency changes:

```bash
docker-compose up --build
```

## 📦 Services

### Server (Colyseus)

- **Port**: 2567
- **URL**: http://localhost:2567
- **Hot Reload**: ✅ Enabled (watches `src/` directory)

### Client (Vite)

- **Port**: 5173
- **URL**: http://localhost:5173
- **Hot Reload**: ✅ Enabled (watches `src/`, `public/`, and config files)

## 🔧 Development Workflow

1. **Start Docker containers**:

   ```bash
   docker-compose up
   ```

2. **Edit your code**:

   - Changes in `server/src/` will automatically restart the server
   - Changes in `client/src/` will trigger hot module replacement

3. **Access your application**:
   - Open http://localhost:5173 in your browser

## 🐛 Troubleshooting

### Rebuild containers after package.json changes:

```bash
docker-compose down
docker-compose up --build
```

### Clear everything and start fresh:

```bash
docker-compose down -v
docker-compose up --build
```

### Check container status:

```bash
docker-compose ps
```

### Access container shell:

```bash
# Server
docker-compose exec server sh

# Client
docker-compose exec client sh
```

## 📝 Notes

- Node modules are managed inside Docker containers (not synced with host)
- Source code changes are automatically detected and trigger hot reload
- The client proxies `/colyseus` requests to the server automatically
- Both containers use Alpine Linux for smaller image size
