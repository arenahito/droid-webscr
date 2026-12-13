# Browser controls

Use live UI evidence to locate controls. Each ID below is the value of `data-control-id`. Prefer an exact match within the intended region. If an older version lacks an ID, use its accessible role and name. Reacquire controls after a state change.

## Discovery and sessions

- Match `[data-control-id="device.select"][data-device-serial="<serial>"]` using the exact serial, safely escaped for the locator. Confirm the serial text inside `[data-control-id="android.viewport"]`. A device card appearing in the list only proves discovery.
- `device.refresh` repeats discovery. For a requested network target, use `device.connectEndpoint`, `device.endpointInput`, and `device.endpointConnect`. Confirm the resulting serial. Avoid `device.disconnect` for session cleanup.
- `session.start` and `session.stop` control streaming. An authorized card can show `session active` before video arrives. Look for a visible frame in `android.videoCanvas` and the expected screen. An enabled `android.capture` also indicates that a frame has decoded.
- Keep bitrate and FPS unchanged unless relevant. After resizing or reconfiguration, wait for video to settle and measure again.

## Hardware and text

| Goal                    | Control                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| Back, Home, recent apps | `android.back`, `android.home`, `android.overview` (Task list)    |
| Rotate                  | `android.rotateLeft`, `android.rotateRight`                       |
| Volume                  | `android.volumeUp`, `android.volumeDown`                          |
| Power                   | `android.power`, then `android.power.send` if prompted            |
| Android key code        | `android.keyEvent`, `android.keyCodeInput`, `android.keyCodeSend` |

Use hardware commands only when the task calls for them. Verify the Android result before another action. Cancel an unintended dialog with `dialog.cancel`.

To type, tap the intended Android field on the canvas. Verify focus, then use browser keyboard input through `Android text input`. Inspect the rendered field or resulting Android state before submitting. If text is missing, check focus and the input method. Avoid resending text blindly.

## Device log

Use `log.expand`, `log.start`, `log.stop`, and `log.collapse` on the confirmed device. Stop only your own stream and restore the prior drawer state. Avoid `log.clear` unless requested. Filter to the relevant time and symptom, and redact sensitive content. Drawer movement changes canvas geometry.
