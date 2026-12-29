declare module 'heic-decode' {
  export type HeicImage = { width: number; height: number; data: Uint8ClampedArray | Uint8Array }
  export default function decode(input: { buffer: Uint8Array | ArrayBuffer }): Promise<HeicImage>
}
