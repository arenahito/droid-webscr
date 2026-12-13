import {
  DecodeFrameOptions,
  FRAME_HEADER_LENGTH,
  ProtocolFrame,
  decodeFrame,
} from "@droid-webscr/protocol";

export interface FrameAssemblerOptions extends DecodeFrameOptions {
  readonly maxBufferedBytes?: number;
}

export interface ReadFramesOptions extends FrameAssemblerOptions {
  readonly onDisconnect?: () => Promise<void> | void;
}

const DEFAULT_MAX_BUFFERED_BYTES = 16 * 1024 * 1024;

export class FrameAssembler {
  private buffer = new Uint8Array();
  private pending = 0;
  private readonly maxBufferedBytes: number;
  private readonly decodeOptions: DecodeFrameOptions;

  public constructor(options: FrameAssemblerOptions = {}) {
    this.maxBufferedBytes = options.maxBufferedBytes ?? DEFAULT_MAX_BUFFERED_BYTES;
    this.decodeOptions =
      options.maxPayloadLength === undefined ? {} : { maxPayloadLength: options.maxPayloadLength };
  }

  public get bufferedBytes(): number {
    return this.pending;
  }

  public push(chunk: Uint8Array): ProtocolFrame[] {
    this.checkLimit(this.pending + chunk.byteLength);
    const bytes = this.pending === 0 ? chunk : this.append(chunk);
    const frames: ProtocolFrame[] = [];
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 0;
    while (bytes.byteLength - offset >= FRAME_HEADER_LENGTH) {
      const frameLength = FRAME_HEADER_LENGTH + view.getUint32(offset + 16, false);
      this.checkLimit(frameLength);
      const end = offset + frameLength;
      if (end > bytes.byteLength) {
        break;
      }

      const decoded = decodeFrame(bytes.subarray(offset, end), this.decodeOptions);
      if (!decoded.ok) {
        this.reset();
        throw decoded.error;
      }

      frames.push(decoded.value);
      offset = end;
    }

    if (offset > 0 || this.pending === 0) {
      this.pending = 0;
      if (offset < bytes.byteLength) {
        this.append(bytes.subarray(offset));
      }
    }

    return frames;
  }

  public reset(): void {
    this.buffer = new Uint8Array();
    this.pending = 0;
  }

  private checkLimit(length: number): void {
    if (length > this.maxBufferedBytes) {
      this.reset();
      throw new Error("Transport buffer exceeded the configured limit.");
    }
  }

  private append(chunk: Uint8Array): Uint8Array {
    const length = this.pending + chunk.byteLength;
    if (length > this.buffer.byteLength) {
      const capacity = Math.max(
        length,
        Math.min(this.maxBufferedBytes, this.buffer.byteLength * 2),
      );
      const expanded = new Uint8Array(capacity);
      expanded.set(this.buffer.subarray(0, this.pending));
      this.buffer = expanded;
    }
    this.buffer.set(chunk, this.pending);
    this.pending = length;
    return this.buffer.subarray(0, length);
  }
}

export async function* readFrames(
  chunks: AsyncIterable<Uint8Array>,
  options: ReadFramesOptions = {},
): AsyncGenerator<ProtocolFrame> {
  const assembler = new FrameAssembler(options);
  try {
    for await (const chunk of chunks) {
      for (const frame of assembler.push(chunk)) {
        yield frame;
      }
    }
  } finally {
    assembler.reset();
    await options.onDisconnect?.();
  }
}
