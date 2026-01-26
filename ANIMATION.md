# Semaphore Node - Graphical Animation Features

## Overview

The Semaphore node includes rich graphical animations and visual indicators that display the counter value whenever it changes. These features make it easy to track semaphore state directly in the n8n UI.

## Visual Features

### 1. **Dynamic Subtitle Display**

The node subtitle updates automatically to show the current counter value:

```
Operation 🔢 Counter: 3 / 5
```

This appears directly on the node in the workflow canvas and updates after each execution.

### 2. **Counter Display in Output**

Each operation returns a `counterDisplay` field with emoji indicators:

- **Active counter:** 🔵 [3]
- **Zero counter:** ✅ [0]

### 3. **Progress Bar**

A visual progress bar shows the counter state using Unicode block characters:

```
Initial:   █████ (count: 5)
After -1:  ████░ (count: 4)
After -2:  ███░░ (count: 3)
After -3:  ██░░░ (count: 2)
After -4:  █░░░░ (count: 1)
At zero:   ░░░░░ (count: 0)
```

- `█` = Active count
- `░` = Decremented count

### 4. **UI Messages with Emojis**

Real-time messages appear in the n8n execution log:

**Create Operation:**
```
✅ Semaphore 'my-semaphore' created | Counter: [5]
```

**Decrement Operation:**
```
⬇️  Semaphore 'my-semaphore' decremented | Counter: [5] → [4]
```

**Wait Operation:**
```
⏳ Waiting for semaphore 'my-semaphore' (current count: 3)
✅ Semaphore 'my-semaphore' reached zero. Continuing execution.
```

**Already at Zero:**
```
⚠️  Semaphore 'my-semaphore' already at zero | Counter: [0]
```

## Output Data Structure

### Create Operation
```json
{
  "semaphoreId": "my-semaphore",
  "operation": "create",
  "currentCount": 5,
  "initialCount": 5,
  "status": "created",
  "message": "Semaphore created with initial count: 5",
  "counterDisplay": "[5]",
  "counterBar": "█████",
  "progress": "5/5"
}
```

### Decrement Operation
```json
{
  "semaphoreId": "my-semaphore",
  "operation": "decrement",
  "currentCount": 3,
  "initialCount": 5,
  "previousCount": 4,
  "status": "active",
  "message": "Semaphore decremented to 3",
  "counterDisplay": "🔵 [3]",
  "counterBar": "███░░",
  "progress": "3/5"
}
```

### Wait Operation
```json
{
  "semaphoreId": "my-semaphore",
  "operation": "wait",
  "currentCount": 0,
  "initialCount": 5,
  "status": "completed",
  "message": "Semaphore counter reached zero",
  "waitedTime": 15234,
  "counterDisplay": "✅ [0]",
  "counterBar": "░░░░░",
  "progress": "0/5"
}
```

## Using the Visual Data

### In n8n Expressions

Access the visual data in subsequent nodes:

```javascript
// Get the counter display
{{ $json.counterDisplay }}  // Output: "🔵 [3]"

// Get the progress
{{ $json.progress }}  // Output: "3/5"

// Get the visual bar
{{ $json.counterBar }}  // Output: "███░░"

// Get the current count
{{ $json.currentCount }}  // Output: 3
```

### In Code Nodes

```javascript
// Access in Function node
const counterDisplay = items[0].json.counterDisplay;
const progress = items[0].json.progress;
const counterBar = items[0].json.counterBar;

console.log(`Counter: ${counterDisplay}`);
console.log(`Progress: ${progress}`);
console.log(`Visual: ${counterBar}`);
```

## Example Workflow Output

When running a workflow with parallel processing:

```
Execution Timeline:
├─ ✅ Semaphore 'batch-process' created | Counter: [3]
├─ ⬇️  Semaphore 'batch-process' decremented | Counter: [3] → [2]
├─ ⬇️  Semaphore 'batch-process' decremented | Counter: [2] → [1]
├─ ⬇️  Semaphore 'batch-process' decremented | Counter: [1] → [0]
├─ ⏳ Waiting for semaphore 'batch-process' (current count: 0)
└─ ✅ Semaphore 'batch-process' reached zero. Continuing execution.
```

## Visual Indicators Reference

| Emoji | Meaning |
|-------|---------|
| 🎯 | Semaphore created |
| 🔢 | Counter display in subtitle |
| 🔵 | Active counter (> 0) |
| ✅ | Counter at zero / Completed |
| ⬇️ | Counter decremented |
| ⏳ | Waiting for counter |
| ⚠️ | Warning / Already at zero |

## Progress Bar Scale

The progress bar is limited to 20 characters maximum:
- For counts ≤ 20: Shows exact representation
- For counts > 20: Scaled proportionally

Example with initialCount = 50:
```
50/50: ████████████████████
25/50: ██████████░░░░░░░░░░
0/50:  ░░░░░░░░░░░░░░░░░░░░
```

## Benefits

1. **Visual Feedback**: See counter changes at a glance
2. **Progress Tracking**: Monitor semaphore state in real-time
3. **Debugging**: Quickly identify counter issues
4. **Workflow Clarity**: Understand execution flow visually
5. **Data Export**: Use visual data in notifications or logs

## Tips

- **Monitor in UI**: Watch the execution log for real-time counter updates
- **Use in Notifications**: Include `counterDisplay` or `counterBar` in Slack/email alerts
- **Dashboard Integration**: Display progress bars in status dashboards
- **Debugging**: Check `previousCount` in decrement operations to verify state changes
