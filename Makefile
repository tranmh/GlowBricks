# GlowBricks. `make` lists the targets. Settings come from the GLOWBRICKS_* variables (see README.md), for example
#   make start GLOWBRICKS_PORT=4000

SHELL := /bin/bash
.ONESHELL:
.DEFAULT_GOAL := help

GLOWBRICKS_PORT ?= 3841
GLOWBRICKS_DATA_DIR ?= $(CURDIR)/data
export GLOWBRICKS_PORT GLOWBRICKS_DATA_DIR

HOST := $(if $(filter-out 0.0.0.0 ::,$(GLOWBRICKS_HOST)),$(GLOWBRICKS_HOST),127.0.0.1)
URL := $(if $(GLOWBRICKS_TLS_CERT),https,http)://$(HOST):$(GLOWBRICKS_PORT)
LOG := server-$(GLOWBRICKS_PORT).log
# Seconds. Reading a large data folder takes a while, and a busy server reacts late to being stopped.
START_WAIT ?= 120
STOP_WAIT ?= 60

SOURCES := $(shell find src -type f) package.json package-lock.json vite.config.ts $(wildcard tsconfig*.json)

# Shell functions for the targets below. `owner` prints the process that holds the port, and `ours` tells whether
# it is the built server of this folder: the port may belong to another program.
define LIB
owner() { lsof -nP -t -iTCP:$(GLOWBRICKS_PORT) -sTCP:LISTEN 2>/dev/null | head -n 1; }
ours() {
  local args; args=$$(ps -o args= -p "$$1")
  [[ "$$args" == *"$(CURDIR)/dist/server/index.js"* ]] && return
  [[ "$$args" =~ (^|\ )(\./)?dist/server/index\.js ]] && lsof -a -p "$$1" -d cwd -Fn 2>/dev/null | grep -qxF "n$(CURDIR)"
}
is_stdio() { [[ " $$(ps -o args= -p "$$1") " == *" --stdio "* ]]; }
foreign() { echo "Port $(GLOWBRICKS_PORT) belongs to another program: $$(ps -o pid=,args= -p "$$1")" >&2; exit 1; }
gone() { for ((i = 0; i < $$2 * 5; i++)); do kill -0 "$$1" 2>/dev/null || return 0; sleep 0.2; done; return 1; }
endef

##@ Server

.PHONY: start
start: dist/.built ## Start the server in the background
	@$(LIB)
	pid=$$(owner)
	if [[ $$pid ]]; then
	  ours $$pid || foreign $$pid
	  echo "Already running: $(URL)/ (process $$pid)"; exit 0
	fi
	nohup node dist/server/index.js >"$(LOG)" 2>&1 </dev/null &
	pid=$$!
	echo "Starting, this takes longer with many builds ..."
	for ((i = 0; i < $(START_WAIT) * 5; i++)); do
	  if [[ $$(owner) == "$$pid" ]]; then echo "Running: $(URL)/ (process $$pid, log in $(LOG))"; exit 0; fi
	  if ! kill -0 $$pid 2>/dev/null; then echo "The server has ended:" >&2; tail -n 20 "$(LOG)" >&2; exit 1; fi
	  sleep 0.2
	done
	echo "Not ready after $(START_WAIT) s, but process $$pid goes on. See make status and make logs." >&2; exit 1

.PHONY: stop
stop: ## Stop the server
	@$(LIB)
	pid=$$(owner)
	if [[ ! $$pid ]]; then echo "Not running on port $(GLOWBRICKS_PORT)"; exit 0; fi
	ours $$pid || foreign $$pid
	if is_stdio $$pid; then
	  echo "Process $$pid was started by an MCP client such as Claude, which would lose its connection." >&2
	  echo "End that session, or stop it anyway with: make kill" >&2; exit 1
	fi
	kill $$pid
	if gone $$pid $(STOP_WAIT); then echo "Stopped (process $$pid)"; exit 0; fi
	echo "Process $$pid is still busy and will end when it is done. To end it at once: make kill" >&2; exit 1

.PHONY: restart
restart: dist/.built ## Stop and start, for example after files in data/ have changed
	@$(MAKE) --no-print-directory stop && $(MAKE) --no-print-directory start

.PHONY: kill
kill: ## End the server at once, also a busy one or one of an MCP client
	@$(LIB)
	pid=$$(owner)
	if [[ ! $$pid ]]; then echo "Not running on port $(GLOWBRICKS_PORT)"; exit 0; fi
	ours $$pid || foreign $$pid
	kill $$pid; gone $$pid 2 || kill -9 $$pid
	gone $$pid 5 && echo "Ended (process $$pid)"

.PHONY: status
status: ## Show whether the server runs and answers
	@$(LIB)
	pid=$$(owner)
	if [[ ! $$pid ]]; then echo "Not running on port $(GLOWBRICKS_PORT)"; exit 0; fi
	ours $$pid || foreign $$pid
	echo "Running: $(URL)/"
	ps -o pid,etime,time,rss,args -p $$pid
	if curl -ksf -m 3 "$(URL)/api/health"; then echo; else echo "It does not answer at the moment, probably because it is busy"; fi

.PHONY: logs
logs: ## Follow the log of a server started with make
	@[[ -f "$(LOG)" ]] || { echo "There is no $(LOG): the server was not started with make" >&2; exit 1; }
	tail -n 50 -f "$(LOG)"

.PHONY: open
open: ## Open the page in the browser
	@if command -v xdg-open >/dev/null; then xdg-open "$(URL)/"; else open "$(URL)/"; fi

##@ Development

.PHONY: install
install: ## Install the dependencies
	npm ci

.PHONY: build
build: ## Build page and server into dist/
	@rm -f dist/.built
	$(MAKE) --no-print-directory dist/.built

.PHONY: dev
dev: | node_modules ## Run the server from source, restarts on changes
	npm run dev

.PHONY: dev-web
dev-web: | node_modules ## Run the page with hot reload, connected to the server
	npm run dev:web

.PHONY: test
test: | node_modules ## Run the tests
	npm test

.PHONY: typecheck
typecheck: | node_modules ## Check the types
	npm run typecheck

.PHONY: check
check: typecheck test ## Check the types and run the tests

.PHONY: e2e
e2e: dist/.built ## Test the built page in a real browser
	npm run e2e

.PHONY: gallery
gallery: | node_modules ## Draw the pictures in docs/screenshots/presets again
	node scripts/gallery.mjs

.PHONY: user-gallery
user-gallery: | node_modules ## Draw the own things of the running server for README.md and docs/user-gallery.md
	node scripts/user-gallery.mjs --url "$(URL)/"

##@ Housekeeping

.PHONY: backup
backup: ## Pack the saved bricks, builds and stories into backups/
	@mkdir -p backups
	file="backups/data-$$(date +%Y%m%d-%H%M%S).tar.gz"
	tar -czf "$$file.tmp" -C "$(GLOWBRICKS_DATA_DIR)" . && mv "$$file.tmp" "$$file" || { rm -f "$$file.tmp"; exit 1; }
	du -h "$$file"

.PHONY: cert
cert: ## Make a certificate for HTTPS on this computer
	npm run cert

.PHONY: clean
clean: ## Remove dist/ (saved things in data/ stay)
	rm -rf dist

.PHONY: help
help: ## Show this list
	@awk 'BEGIN {FS = ":.*## "} /^##@/ {printf "\n%s\n", substr($$0, 5)} /^[a-z0-9-]+:.*## / {printf "  make %-12s %s\n", $$1, $$2}' Makefile

# Built again only if a source file is newer.
dist/.built: $(SOURCES) | node_modules
	npm run build && touch $@

node_modules:
	npm ci
