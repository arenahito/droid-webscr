# Capture and gestures

## Choose the evidence

For a browser interaction check, inspect the rendered canvas in the browser. Crop to the intended target where possible. Include the surrounding controls only to show Web UI behavior such as an overlay or connection error. Label browser screenshots separately from decoded PNGs.

For an Android-only frame at its backing resolution, use Capture. This replaces clipboard contents. Respect the user's clipboard preferences and avoid reading unrelated clipboard data. The PNG excludes the frame, hardware controls, CSS transforms, and logs.

1. Confirm the target, a settled frame, and an enabled `android.capture`. Click once.
2. Observe `android.captureStatus` for the new request. `Capturing PNG` and `Copying PNG` may pass quickly. Require a successful `PNG copied` for this capture. A previous success message alone is insufficient.
3. Read only the resulting `image/png` item. Verify its dimensions and expected screen. Repeat Capture for every new clipboard read. Discard transitional frames after launch, rotation, animation, or keyboard changes.
4. If copying stalls or permission is requested, pause that path and ask the user to grant access in the active browser. After confirmation, let the pending operation finish first. If necessary, retry once. If the PNG is absent or freshness cannot be established, report the capture as unverified. On explicit error, report it. Never bypass a permission prompt, repeatedly click Capture, or silently switch capture methods. Use another path after failure only with the user's authorization.

## Map the target

Measure `android.videoCanvas` immediately before input in browser viewport CSS pixels. Reacquire the image and rectangle after any layout or orientation change, including sidebar, log drawer, keyboard, video settings, and restart. Avoid animation frames and edge targets.

- For an image cropped exactly to the rendered canvas, map its pixel coordinates to the full CSS rectangle, including any visible bars. Use separate X and Y ratios. For a crop that includes other UI, first account for its origin and scale.
- For a decoded PNG displayed upright with centered `object-fit: contain`, account for bars once. Given PNG dimensions `W,H`, target `px,py`, and canvas rectangle `left,top,width,height`, use:

  ```text
  scale = min(width / W, height / H)
  x = left + (width  - W * scale) / 2 + px * scale
  y = top  + (height - H * scale) / 2 + py * scale
  ```

- Check the point is inside the source and the visible video. Never click the bars. CSS rotation can make a raw PNG differ from the displayed orientation. Verify the visible orientation and mapping first. When uncertain, wait for alignment or report the mismatch before making a consequential tap.

## Gestures

Click once for a tap. For a swipe, drag between two verified in-frame points and release. Wait for the specific destination state. If using native PNGs, capture a fresh settled frame after the action.

For a synthetic pinch, hold Ctrl or Cmd during a mouse drag on the canvas. The second contact mirrors the first across the center. Move away from the center to pinch out and toward it to pinch in. Keep both contacts in bounds. Use the cyan guide to check placement and verify the Android zoom result after release. If the browser cannot send a modified drag, report that limitation.
