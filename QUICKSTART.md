# Quick Start Guide

## Installation

```bash
# 1. Install dependencies
npm install

# 2. Build the project
npm run build
```

## Basic Usage Example

### Step 1: Create a Semaphore

Add a **Semaphore** node to your workflow:
- **Operation**: Create
- **Semaphore ID**: `my-first-semaphore`
- **Initial Count**: `3`

This creates a semaphore with counter = 3.

### Step 2: Split Work into Parallel Branches

Use **Split in Batches** or any branching logic to create 3 parallel paths.

### Step 3: Decrement After Each Task

At the end of each parallel branch, add a **Semaphore** node:
- **Operation**: Decrement
- **Semaphore ID**: `my-first-semaphore`

### Step 4: Wait for All to Complete

After all branches merge, add a **Semaphore** node:
- **Operation**: Wait
- **Semaphore ID**: `my-first-semaphore`
- **Wait Timeout**: `300` (seconds)
- **Wait Interval**: `1000` (ms)

### Step 5: Continue Workflow

Once the counter reaches zero, the Wait operation completes and your workflow continues.

## Visual Workflow Example

```
┌─────────────────┐
│  Manual Trigger │
└────────┬────────┘
         │
         ▼
┌────────────────────┐
│ Semaphore: Create  │
│ ID: my-semaphore   │
│ Count: 3           │
└─────────┬──────────┘
          │
          ▼
┌───────────────────┐
│ Split in Batches  │
│ Batch Size: 1     │
└─────────┬─────────┘
          │
    ┌─────┴─────┬─────────┐
    ▼           ▼         ▼
┌────────┐  ┌────────┐  ┌────────┐
│Task 1  │  │Task 2  │  │Task 3  │
└───┬────┘  └───┬────┘  └───┬────┘
    │           │           │
    ▼           ▼           ▼
┌────────────────────────────────┐
│   Semaphore: Decrement (×3)    │
│   ID: my-semaphore             │
└──────────────┬─────────────────┘
               │
         ┌─────┴─────┐
         │           │
         ▼           ▼
    ┌────────────────────┐
    │ Semaphore: Wait    │
    │ ID: my-semaphore   │
    └─────────┬──────────┘
              │
              ▼
    ┌──────────────────┐
    │ Continue...      │
    └──────────────────┘
```

## Key Features

✅ **Create**: Initialize semaphore with counter
✅ **Wait**: Block until counter reaches zero
✅ **Decrement**: Reduce counter by 1
✅ **Get Status**: Check current counter value
✅ **Reset**: Delete semaphore
✅ **Live UI Updates**: See counter changes in n8n UI

## What You'll See in n8n UI

When running your workflow, you'll see messages like:

```
✓ Semaphore 'my-semaphore' created with count: 3
↓ Semaphore 'my-semaphore' decremented. Current count: 2
↓ Semaphore 'my-semaphore' decremented. Current count: 1
↓ Semaphore 'my-semaphore' decremented. Current count: 0
⏳ Waiting for semaphore 'my-semaphore' (current count: 0)
✓ Semaphore 'my-semaphore' reached zero. Continuing execution.
```

## Common Use Cases

1. **Parallel Processing**: Wait for multiple parallel tasks to complete
2. **Batch Coordination**: Synchronize batch processing workflows
3. **Rate Limiting**: Control concurrent operations
4. **Dependency Management**: Ensure prerequisites complete before continuing

## Next Steps

- Read [USAGE.md](./USAGE.md) for detailed documentation
- Check [BUILD.md](./BUILD.md) for development setup
- Review example workflows in USAGE.md

## Troubleshooting

**Node not appearing in n8n?**
1. Ensure you ran `npm run build`
2. Restart n8n completely
3. Clear browser cache

**Semaphore not working?**
1. Verify you created the semaphore first
2. Check that Semaphore IDs match exactly
3. Ensure initial count matches number of decrements

## Support

For issues, check the full documentation or open a GitHub issue.
