# Troubleshooting

Identify the first failed stage. After correcting its cause, retry that stage and verify the next observable result. Avoid repeated Start clicks or blind retries of device actions.

| Symptom                                  | Check and recovery                                                                                                                                                                                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CLI missing or wrong version             | Check command resolution, Node.js 24+, and `droid-webscr --version`. For a published build use the installed CLI or an approved `npx @arenahito/droid-webscr` invocation. Verify the intended version before testing.                                                                |
| Port occupied                            | Identify the listener and confirm the page is the intended runtime. Reuse it when compatible. For an independent instance use `droid-webscr --port 0` and the printed URL. A separate port does not make a busy Android target available.                                            |
| Page loads but device discovery fails    | Verify the integrated Web UI origin and agent endpoint. Inspect a sanitized error for an unreachable API, authentication failure, or HTML returned in place of JSON. A frontend-only server can load without the agent.                                                              |
| Missing, offline, or unauthorized device | Compare `adb devices -l` with `device.refresh`. Check the SDK platform-tools path, emulator boot, USB authorization, or requested network endpoint. Let the user accept physical-device authorization. Reconfirm the serial before Start.                                            |
| Start disabled or stuck                  | Check authorization, target selection, an existing session, and the displayed error. If startup is still pending, wait for a result. Distinguish session creation from video decoding.                                                                                               |
| Start succeeds but no picture            | Check WebCodecs availability and the displayed decoder message. Inspect targeted server startup, display capture, encoder, and transport errors. A configured decoder may still have zero frames. For decode pressure, lower FPS or bitrate if appropriate and restore it afterward. |
| Video visible but input fails            | Check the active serial, focus, canvas geometry, and gesture support. Compare an in-scope hardware action with a canvas interaction to distinguish the control channel from pointer mapping. Verify the resulting Android screen.                                                    |
| PNG unavailable or stale                 | Follow [Capture and gestures](capture-and-gestures.md). Preserve clipboard permission boundaries.                                                                                                                                                                                    |

For device diagnostics, scope commands to the selected serial, for example `adb -s <serial> get-state`. Avoid global ADB restarts, clearing logs, or killing unrelated processes. Report a concrete blocker and the last verified stage.

## Existing or remote agents

Use `--agent-url` only to connect a local Web UI to a known agent. Supply the matching token securely using `--auth-token` when required. Command arguments and startup output may expose secrets. Never paste a real token into instructions, transcripts, or evidence.

Normally the agent binds to loopback. With `--agent-url`, `--host` sets the local UI host. Otherwise it controls the agent API bind address. Binding to a non-loopback address exposes the API to the network and requires explicit intent. The Web UI remains local-only.
