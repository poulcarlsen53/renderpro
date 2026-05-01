# Use lightweight Node.js Alpine image
FROM node:18-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install --production

# Copy application source code
COPY index.js .

# Expose the standard Cloud Run port
EXPOSE 8080

# Start the application
CMD [ "node", "index.js" ]
