---
name: droid-webscr
description: Use droid-webscr to view or control an Android emulator or device in a browser, verify an Android app workflow, or diagnose a failed Start, video stream, or input path. Use for browser-driven Android tasks, not general Android builds or ADB-only work.
---

# droid-webscr

## Choose the runtime

- For an existing session, check its target and ownership before interacting. Reuse a known compatible Web UI at its printed URL when possible. A listener on port 7391 alone does not identify it.
- For a source checkout under test, follow its integrated development instructions. A published CLI cannot verify unpublished changes.
- For normal use, check `droid-webscr --version`, Node.js 24+, `adb devices -l`, and a desktop or tablet-sized Chromium browser with WebCodecs. Start `droid-webscr` or, if package execution is acceptable, `npx @arenahito/droid-webscr`. If the default port is occupied by a different service, use `--port 0` and open the actual `Web UI:` URL.
- Keep the server alive. Track which process, browser tab, session, and log stream you started separately. The CLI prints an **Auth token**. Extract only the URLs needed for the task. Redact tokens, authorization headers, and unrelated device identifiers from evidence and command output. Keep the default loopback binding.
- For a remote agent, alternate ports, or startup problems, see [Troubleshooting](references/troubleshooting.md).

## Confirm the target before Start

1. Match the requested device to an online ADB serial and an authorized device card. For an emulator-only task, use the matching emulator (normally `emulator-<port>`). Never substitute a physical phone. If more than one target fits and the task does not distinguish them, ask which to use.
2. Reuse an in-scope live session on the intended target and skip Start. If a pre-existing tab has another device selected, leave it untouched and open a fresh tab on the verified server. Switching devices clears buffered logs and redirects an active log stream, even without video. Never stop another session to free a device.
3. The UI may select the first authorized device automatically. Select the intended serial with `device.select`. Immediately before `session.start`, match the full serial against the individual text element inside `android.viewport` using the DOM. This text can be visually hidden. Recheck after discovery, reload, or reconnect. Stop on a missing or mismatched serial.
4. Use the [browser controls](references/browser-controls.md) to start once. Confirm the selected card becomes active, a decoded frame appears, and the viewport still identifies the intended target. A Stop button or `Video ready` alone cannot prove that the display is live.

## Verify the requested behavior

- Use the designated browser and the Android video canvas. Android controls are pixels. Use the DOM for the surrounding Web UI and current canvas geometry.
- Choose the evidence path **before** interacting. For ordinary browser verification, inspect the visible canvas without touching the clipboard. For a native-resolution PNG or a test of Capture, follow [Capture and gestures](references/capture-and-gestures.md), including its permission and freshness checks.
- Observe a settled starting state, perform one intended action, then verify its specific result. A changed frame alone is insufficient. For a general control check on an idle test emulator, swipe up from Home, identify the app drawer, then press Home and verify the launcher. Adapt this to the launcher and task. Avoid unrelated actions on a user's device.
- For a Start or reconnect regression, stop a session you started, verify it disconnects, recheck the target, and repeat Start and an input check. For failures, isolate the failing stage with [Troubleshooting](references/troubleshooting.md). ADB can support diagnosis but cannot establish that browser input works.

## Finish

Stop only log streams and sessions you started for a temporary test. Verify that Start returns and the session is inactive before shutting down your own temporary CLI. Preserve pre-existing resources and anything the user wants left running. For a launch request, keep the requested app available and report its URL and state.

Report the runtime or version, target, observed action and result, and final session state. Separate tested behavior from unresolved steps. Include only relevant, non-sensitive evidence.
