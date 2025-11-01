# Development Dockerfile for Colyseus Server
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose Colyseus port
EXPOSE 2567

# Start development server with hot reload
CMD ["npm", "start"]

