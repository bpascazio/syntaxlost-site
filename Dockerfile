# Use the official Node.js image as base
FROM node:22-alpine

# Set the working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application
COPY . .

# Expose the port the app runs on
EXPOSE 4321

# Create the downloads directory (needed for the predev script)
RUN mkdir -p public/downloads/coding-agent

# Run the development server
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]