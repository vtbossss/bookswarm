# App commands. Run them from the top folder, for example `make app-test`.
# These run on your laptop, not in Docker, so the app can reach your phone.
# Keep this working with GNU Make 3.81, which Macs have.

SHELL := /bin/bash
MAKEFLAGS += --no-print-directory
export EXPO_NO_TELEMETRY := 1

CLIENT := ../../packages/api-client

define FULL_ADDRESS
const fs = require('fs');
const page = 'dist/index.html';
const url = process.argv[1].replace(/\/$$/, '');
fs.writeFileSync(page, fs.readFileSync(page, 'utf8')
  .replace('content="/link-preview.png"', `content="$${url}/link-preview.png"`));
endef
export FULL_ADDRESS

.PHONY: app-setup app-dev app-web app-android app-check app-lint app-fix app-test app-build-web app-build-android

##@ App
app-setup: ## Install what the app needs
	@cd $(CLIENT) && npm ci --loglevel error --no-audit --no-fund
	@npm ci --loglevel error --no-audit --no-fund
	@echo "The app is installed."

app-dev: app-web ## Start the web app. Ctrl+C to stop it

app-web: ## Start the web app in your browser
	@$(MAKE) app-installed
	@npx expo start --web

app-android: ## Open the app on an Android phone or emulator
	@$(MAKE) app-installed
	@npx expo start --android

app-check: app-lint app-test ## App style, types and tests

app-lint: ## App style and types only
	@$(MAKE) app-installed
	@npm run --silent format:check
	@npm run --silent lint
	@npm run --silent types

app-fix: ## Fix app style automatically
	@$(MAKE) app-installed
	@npm run --silent lint -- --fix; npm run --silent format

app-test: ## App tests. Free, and works offline
	@$(MAKE) app-installed
	@npm test --silent

app-build-web: ## Build the web app into apps/client/dist
	@$(MAKE) app-installed
	@npx expo export --platform web --clear
	@[ -z "$(WEB_URL)" ] || node -e "$$FULL_ADDRESS" "$(WEB_URL)"
	@[ -n "$(WEB_URL)" ] || echo "Link previews need the public address: make app-build-web WEB_URL=https://..."

app-build-android: ## Build an Android app file into apps/client/dist. Needs Android Studio
	@$(MAKE) app-installed
	@[ -n "$$ANDROID_HOME" ] || { echo "Install Android Studio, then set ANDROID_HOME. Or take the file from the Android check on GitHub."; exit 1; }
	@npx expo prebuild --platform android --clean --no-install
	@cd android && ./gradlew assembleRelease --console=plain -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
	@mkdir -p dist && cp android/app/build/outputs/apk/release/app-release.apk dist/blurt.apk
	@echo "The app file is apps/client/dist/blurt.apk"

.PHONY: app-installed
app-installed:
	@test -d node_modules && test -d $(CLIENT)/node_modules || \
		{ echo "The app is not installed yet. Run: make app-setup"; exit 1; }
