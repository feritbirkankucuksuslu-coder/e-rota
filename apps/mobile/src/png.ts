import type { DecodePng } from '@e-rota/route';
import { convertIndexedToRgb, decode } from 'fast-png';

/** Saf JS PNG çözücü: yükseklik karolarını (terrarium) piksellere çevirir. */
export const decodePng: DecodePng = (bytes) => {
  const img = decode(new Uint8Array(bytes));
  if (img.palette && img.palette.length > 0) {
    return { width: img.width, data: convertIndexedToRgb(img), channels: img.palette[0]!.length };
  }
  const data = img.data instanceof Uint16Array ? img.data : new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.length);
  return { width: img.width, data, channels: img.channels };
};
