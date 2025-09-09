# Use a minimal Alpine Linux image with Python 3
FROM python:3.12-alpine

# Install a simple, lightweight text editor (nano)
RUN apk add --no-cache nano

# Set the working directory
WORKDIR /app

# Command to keep the container running
CMD ["tail", "-f", "/dev/null"]