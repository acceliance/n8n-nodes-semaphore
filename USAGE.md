# Semaphore Node Usage Guide

## Overview

The Semaphore node provides synchronization primitives for n8n workflows using counter-based semaphores. It's particularly useful when you need to coordinate parallel workflow executions or wait for multiple operations to complete.

## Operations

### 1. Create
Creates a new semaphore with an initial counter value.

**Parameters:**
- **Semaphore ID**: Unique identifier for the semaphore
- **Initial Count**: Starting counter value (must be ≥ 0)

**Example:**
```json
{
  "operation": "create",
  "semaphoreId": "batch-processor",
  "initialCount": 5
}
```

**Output:**
```json
{
  "semaphoreId": "batch-processor",
  "operation": "create",
  "currentCount": 5,
  "initialCount": 5,
  "status": "created",
  "message": "Semaphore created with initial count: 5"
}
```

### 2. Wait
Blocks execution until the semaphore counter reaches zero.

**Parameters:**
- **Semaphore ID**: ID of the semaphore to wait for
- **Wait Timeout (seconds)**: Maximum wait time (0 = no timeout)
- **Wait Interval (ms)**: Time between counter checks (default: 1000ms)

**Example:**
```json
{
  "operation": "wait",
  "semaphoreId": "batch-processor",
  "waitTimeout": 300,
  "waitInterval": 1000
}
```

**Output:**
```json
{
  "semaphoreId": "batch-processor",
  "operation": "wait",
  "currentCount": 0,
  "initialCount": 5,
  "status": "completed",
  "message": "Semaphore counter reached zero",
  "waitedTime": 15234
}
```

### 3. Decrement
Decreases the semaphore counter by 1 (minimum value is 0).

**Parameters:**
- **Semaphore ID**: ID of the semaphore to decrement

**Example:**
```json
{
  "operation": "decrement",
  "semaphoreId": "batch-processor"
}
```

**Output:**
```json
{
  "semaphoreId": "batch-processor",
  "operation": "decrement",
  "currentCount": 4,
  "initialCount": 5,
  "status": "active",
  "message": "Semaphore decremented to 4"
}
```

### 4. Get Status
Retrieves the current state of a semaphore.

**Parameters:**
- **Semaphore ID**: ID of the semaphore to check

**Output:**
```json
{
  "semaphoreId": "batch-processor",
  "operation": "getStatus",
  "currentCount": 3,
  "initialCount": 5,
  "status": "active",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### 5. Reset
Deletes a semaphore from memory.

**Parameters:**
- **Semaphore ID**: ID of the semaphore to reset

**Output:**
```json
{
  "semaphoreId": "batch-processor",
  "operation": "reset",
  "status": "deleted",
  "message": "Semaphore has been reset/deleted"
}
```

## Example Workflows

### Example 1: Parallel Processing with Synchronization

**Scenario:** Process 3 items in parallel and wait for all to complete before continuing.

```
[Manual Trigger]
    |
    v
[Semaphore: Create]
  - semaphoreId: "parallel-sync"
  - initialCount: 3
    |
    v
[Split in Batches]
  - Batch Size: 1
    |
    v-------+-------+-------+
    |       |       |       |
    v       v       v       v
[Process] [Process] [Process]
Item 1    Item 2    Item 3
    |       |       |       |
    v       v       v       v
[Semaphore: Decrement]
  - semaphoreId: "parallel-sync"
    |       |       |       |
    +-------+-------+-------+
                |
                v
        [Semaphore: Wait]
          - semaphoreId: "parallel-sync"
          - waitTimeout: 300
                |
                v
        [Continue Workflow]
```

### Example 2: Rate Limiting with Semaphores

**Scenario:** Limit concurrent API calls to 5 at a time.

```
[Webhook Trigger]
    |
    v
[Semaphore: Create]
  - semaphoreId: "api-rate-limit"
  - initialCount: 5
    |
    v
[Loop Over Items]
    |
    v
[Semaphore: Decrement]
  - semaphoreId: "api-rate-limit"
    |
    v
[HTTP Request to API]
    |
    v
[Function: Increment Counter]
  (Custom logic to increment after API call)
```

### Example 3: Conditional Wait with Status Check

```
[Schedule Trigger]
    |
    v
[Semaphore: Get Status]
  - semaphoreId: "task-completion"
    |
    v
[IF Node]
  Condition: currentCount > 0
    |
    +--[True]---> [Semaphore: Wait]
    |                    |
    +--[False]-----------+
                         |
                         v
                    [Continue]
```

## UI Counter Display

The semaphore automatically sends updates to the n8n UI whenever:
- A semaphore is created
- The counter is decremented
- A wait operation is active
- A semaphore is reset

These messages appear in the execution log and help you monitor the semaphore state in real-time.

**Example messages:**
- `Semaphore 'my-semaphore' created with count: 5`
- `Semaphore 'my-semaphore' decremented. Current count: 4`
- `Waiting for semaphore 'my-semaphore' (current count: 2)`
- `Semaphore 'my-semaphore' reached zero. Continuing execution.`

## Best Practices

1. **Unique IDs**: Always use unique semaphore IDs to avoid conflicts between workflows
2. **Timeout Configuration**: Set appropriate wait timeouts to prevent infinite waits
3. **Error Handling**: Use try-catch or "Continue on Fail" to handle semaphore errors gracefully
4. **Cleanup**: Reset semaphores after workflow completion to free memory
5. **Initial Count**: Set initial count equal to the number of parallel operations

## Troubleshooting

### Issue: "Semaphore does not exist"
**Solution:** Ensure you create the semaphore before trying to wait or decrement.

### Issue: "Wait timeout exceeded"
**Solution:**
- Increase the wait timeout value
- Verify all decrement operations are executing
- Check if any parallel branches are failing

### Issue: Counter not reaching zero
**Solution:**
- Verify the initial count matches the number of decrement operations
- Check if all parallel branches complete successfully
- Use "Get Status" to debug the current counter value

## Technical Notes

- Semaphores are stored in-memory and will be lost on n8n restart
- The wait operation polls the counter at the specified interval
- Counter cannot go below zero
- Thread-safe for concurrent workflow executions
