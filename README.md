# Thunder Docker Environments

This project provides Docker configurations and scripts to set up development environments for just random stuff.

## Directory Structure

```
creating_docker_envs/
├── Dockerfile
├── index.js
├── terminal.html
├── notes
├── README.md
```

**The `notes` files have other information about this project.**

## Getting Started

1. **Clone the repository:**
    ```sh
    git clone https://github.com/lolfactor39/access_docker_container_over_web
    cd access_docker_container_over_web
    ```

2. **Build the Docker image and Install Packages:**
    ```sh
    npm i
    docker build -t [env-name] .
    ```

3. **Start the environment:**
    ```sh
    docker start [env-name] .
    ```

    View the docker status
    ```sh
    docker stats
    ```
## Customization

Modify the `Dockerfile`  to fit your project's requirements.