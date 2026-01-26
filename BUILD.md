# Build & Installation Guide

## Development Setup

### Prerequisites
- Node.js >= 18.x
- npm or yarn
- n8n installed (for testing)

### Installation Steps

1. **Install dependencies:**
```bash
npm install
```

2. **Build the project:**

**Option A: Using n8n-node CLI (Recommended - Official Method)**
```bash
npm run build
```
This uses the official `n8n-node build` command which:
- Compiles TypeScript files
- Bundles project assets automatically
- Handles icon copying

**Option B: Using TypeScript Compiler (Alternative)**
```bash
npm run build:tsc
```
This uses direct TypeScript compilation for custom build workflows.

3. **Development mode:**

**Option A: Using n8n-node dev (Recommended)**
```bash
npm run dev
```
This runs n8n locally at localhost:5678 with your node, automatically rebuilding on changes.

**Option B: TypeScript Watch Mode**
```bash
npm run dev:tsc
```
This only watches TypeScript files without running n8n.

## Testing Locally

### Option 1: Use n8n-node dev (Recommended - Easiest)

```bash
npm run dev
```

This automatically:
- Starts n8n at localhost:5678
- Loads your node
- Watches for changes and rebuilds automatically
- No manual linking required!

### Option 2: Link to Local n8n Instance

1. **Build the node:**
```bash
npm run build
```

2. **Create a symbolic link:**
```bash
npm link
```

3. **In your n8n installation directory:**
```bash
cd ~/.n8n/nodes
npm link n8n-nodes-semaphore
```

4. **Restart n8n:**
```bash
n8n start
```

### Option 2: Install Directly in n8n Custom Nodes Directory

1. **Build the project:**
```bash
npm run build
```

2. **Copy to n8n custom nodes directory:**
```bash
# Linux/Mac
cp -r dist/* ~/.n8n/custom/

# Windows
xcopy /E /I dist %USERPROFILE%\.n8n\custom\
```

3. **Restart n8n**

### Option 3: Use n8n's Community Nodes Feature

1. **Publish to npm:**
```bash
npm publish
```

2. **Install via n8n UI:**
   - Go to Settings > Community Nodes
   - Click "Install"
   - Enter package name: `n8n-nodes-semaphore`
   - Click Install

## Project Structure

```
n8n-semaphore/
├── nodes/
│   └── Semaphore/
│       ├── Semaphore.node.ts    # Main node implementation
│       └── semaphore.svg         # Node icon
├── dist/                         # Compiled output (generated)
├── package.json
├── tsconfig.json
├── README.md
├── USAGE.md
└── BUILD.md
```

## Build Output

After running `npm run build`, the `dist/` directory will contain:

```
dist/
├── nodes/
│   └── Semaphore/
│       ├── Semaphore.node.js
│       ├── Semaphore.node.d.ts
│       └── semaphore.svg
└── (other compiled files)
```

## Troubleshooting

### Issue: "Cannot find module 'n8n-workflow'"
**Solution:** Install peer dependencies:
```bash
npm install n8n-workflow
```

### Issue: Icon not displaying
**Solution:**
- Ensure `copyfiles` is installed
- Run `npm run copy-icons` manually
- Check that `semaphore.svg` exists in `dist/nodes/Semaphore/`

### Issue: Node not appearing in n8n
**Solution:**
- Verify the build completed without errors
- Check `package.json` has correct `n8n.nodes` configuration
- Restart n8n completely
- Clear browser cache

## Code Quality

### Linting

**Check for issues:**
```bash
npm run lint
```

**Auto-fix issues:**
```bash
npm run lint:fix
```

### Formatting
```bash
npm run format
```

## Build Approaches

This project supports two build approaches:

### 1. Official n8n-node CLI (Recommended)
- **Commands:** `npm run build`, `npm run dev`, `npm run lint`
- **Pros:** Official method, automatic asset bundling, integrated dev server
- **Requires:** `@n8n/node-cli` package

### 2. Direct TypeScript Compilation (Alternative)
- **Commands:** `npm run build:tsc`, `npm run dev:tsc`
- **Pros:** More control, works without n8n-node CLI
- **Requires:** Manual icon copying, separate n8n instance for testing

**Note:** The official documentation at https://docs.n8n.io/integrations/creating-nodes/build/n8n-node/ recommends using the n8n-node CLI tools.

## Publishing to npm

1. **Update version in package.json**
2. **Build the project:**
```bash
npm run build
```

3. **Test locally first**

4. **Login to npm:**
```bash
npm login
```

5. **Publish:**
```bash
npm publish
```

## Continuous Integration

Consider setting up GitHub Actions for automated builds and publishing:

```yaml
# .github/workflows/build.yml
name: Build and Test

on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - run: npm run lint
```

## Support

For issues or questions:
- Check the USAGE.md for usage examples
- Review the n8n documentation: https://docs.n8n.io
- Open an issue on GitHub
