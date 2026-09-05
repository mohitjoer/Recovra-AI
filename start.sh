#!/usr/bin/env bash
# ==============================================================================
# Apex Collect AI - Environment & Container Control Script
# ==============================================================================
set -e

# Color definitions
BOLD='\033[1m'
WHITE='\033[1;37m'
GRAY='\033[0;90m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

print_banner() {
  echo -e "${WHITE}"
  echo "  ╔════════════════════════════════════════════════════════════════╗"
  echo "  ║                  APEX COLLECT AI PLATFORM                      ║"
  echo "  ║     Autonomous Voice Agents & Financial Recovery SaaS CRM      ║"
  echo "  ╚════════════════════════════════════════════════════════════════╝"
  echo -e "${NC}"
}

print_help() {
  print_banner
  echo -e "${BOLD}USAGE:${NC} ./start.sh [COMMAND]"
  echo ""
  echo -e "${BOLD}COMMANDS:${NC}"
  echo -e "  ${CYAN}dev${NC}            Run the Next.js CRM in local development mode"
  echo -e "  ${CYAN}agent${NC}          Run the Python LiveKit voice worker in local dev mode"
  echo -e "  ${CYAN}docker:up${NC}      Build and launch all services in background via Docker Compose"
  echo -e "  ${CYAN}docker:down${NC}    Stop and remove all running Docker containers"
  echo -e "  ${CYAN}docker:build${NC}   Build production Docker images without starting"
  echo -e "  ${CYAN}docker:logs${NC}    Follow container logs in real time"
  echo -e "  ${CYAN}db:reset${NC}       Reset SQLite database to clean seeded initial state"
  echo -e "  ${CYAN}build${NC}          Run Next.js production build validation check"
  echo -e "  ${CYAN}help${NC}           Show this help manual"
  echo ""
  echo -e "${GRAY}Examples:${NC}"
  echo "  ./start.sh dev         # Start local dev server at http://localhost:3000"
  echo "  ./start.sh docker:up   # Run full containerized SaaS stack"
  echo ""
}

COMMAND=${1:-help}

case "$COMMAND" in
  dev)
    print_banner
    echo -e "${GREEN}==>${NC} Starting Next.js CRM Dev Server..."
    npm --prefix crm run dev
    ;;

  agent)
    print_banner
    echo -e "${GREEN}==>${NC} Starting LiveKit Python Voice Agent Worker..."
    if [ -d "agent/.venv" ]; then
      source agent/.venv/bin/activate
    fi
    python3 agent/agent.py dev
    ;;

  docker:up|up)
    print_banner
    bash scripts/docker-up.sh
    ;;

  docker:down|down)
    print_banner
    bash scripts/docker-down.sh
    ;;

  docker:build)
    print_banner
    echo -e "${CYAN}==>${NC} Building production Docker images..."
    docker compose build
    echo -e "${GREEN}==>${NC} Images built successfully!"
    ;;

  docker:logs|logs)
    docker compose logs -f
    ;;

  db:reset)
    print_banner
    echo -e "${YELLOW}==>${NC} Resetting SQLite database..."
    rm -f crm/data/collection_crm.db crm/data/collection_crm.db-wal crm/data/collection_crm.db-shm
    echo -e "${GREEN}==>${NC} Database reset! It will re-seed on next app start."
    ;;

  build)
    print_banner
    echo -e "${CYAN}==>${NC} Validating Next.js production build..."
    npm --prefix crm run build
    ;;

  help|--help|-h)
    print_help
    ;;

  *)
    echo -e "${RED}Unknown command:${NC} $COMMAND"
    print_help
    exit 1
    ;;
esac
