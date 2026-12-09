// Minimal streaming ZIP writer (STORE method: no compression => almost zero CPU; JPEGs don't compress anyway).
// Uses data descriptors so entries can be streamed with constant memory.
const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
const crcUpdate = (crc: number, buf: Uint8Array) => { let c = crc; for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return c >>> 0; };

export interface ZipEntry { name: string; open: () => Promise<ReadableStream<Uint8Array>> }

function dosTime(d: Date) {
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}

export function zipStream(entries: ZipEntry[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const { time, date } = dosTime(new Date());
  const central: Uint8Array[] = [];
  let offset = 0;

  async function* gen(): AsyncGenerator<Uint8Array> {
    for (const e of entries) {
      const name = enc.encode(e.name);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0808, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, 0, true); lh.setUint32(18, 0, true); lh.setUint32(22, 0, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      const localOffset = offset;
      const head = new Uint8Array(30 + name.length); head.set(new Uint8Array(lh.buffer)); head.set(name, 30);
      offset += head.length; yield head;

      let crc = 0xffffffff, size = 0;
      const reader = (await e.open()).getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        crc = crcUpdate(crc, value); size += value.length; offset += value.length; yield value;
      }
      crc = (crc ^ 0xffffffff) >>> 0;
      const dd = new DataView(new ArrayBuffer(16));
      dd.setUint32(0, 0x08074b50, true); dd.setUint32(4, crc, true); dd.setUint32(8, size, true); dd.setUint32(12, size, true);
      offset += 16; yield new Uint8Array(dd.buffer);

      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0808, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, localOffset, true);
      const c = new Uint8Array(46 + name.length); c.set(new Uint8Array(ch.buffer)); c.set(name, 46); central.push(c);
    }
    const cdStart = offset; let cdSize = 0;
    for (const c of central) { cdSize += c.length; yield c; }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, cdStart, true);
    yield new Uint8Array(end.buffer);
  }

  const it = gen();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try { const r = await it.next(); if (r.done) controller.close(); else controller.enqueue(r.value); }
      catch (e) { controller.error(e); }
    },
    cancel() { void it.return(undefined); },
  });
}
