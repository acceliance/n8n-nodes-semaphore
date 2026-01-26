# Semaphore Node - Graphical Animation Features

## Overview

The Semaphore node now includes rich visual feedback with graphical animations that display the counter value whenever it changes.

## Visual Features

### 1. Dynamic Node Subtitle
The node subtitle dynamically updates to show the current counter value:
- Example: "create Count: 3"

### 2. Animated UI Messages with Emojis

**Create Operation:**
🎯 Semaphore 'my-semaphore' created | Counter: [5]

**Decrement Operation:**
⬇️  Semaphore 'my-semaphore' decremented | Counter: [5] → [4]

**Wait Operation (animated):**
⏳ Waiting for semaphore 'my-semaphore' | Counter: [3] ███░░
✅ Semaphore 'my-semaphore' reached zero | Counter: [0]

**Get Status Operation:**
📊 Status: 'my-semaphore' | Counter: [3] ███░░

### 3. Visual Progress Bars

Counter visualization:
- █ (filled blocks) = remaining count
- ░ (empty blocks) = decremented count

Example:
[5] █████
[4] ████░
[3] ███░░
[0] ░░░░░

## Enhanced Output Data

Each operation returns additional graphical fields:

- counterDisplay: "🔵 [3]" or "✅ [0]"
- counterBar: "███░░"
- progress: "3/5"
- previousCount: (decrement only)

## Emoji Legend

🎯 Created | ⬇️ Decremented | ⏳ Waiting | ✅ Completed | 📊 Status | 🔵 Active | ⚠️ Warning
