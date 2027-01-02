/**
 * Correio mínimo entre a TV e o celular: MQTT 3.1.1 sobre WebSocket, sem
 * garantia de entrega. Os dois só precisam dele para se encontrar; depois
 * conversam direto, e ele fica de reserva.
 */
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function sized(text: string): number[] {
  const bytes = encoder.encode(text);
  return [bytes.length >> 8, bytes.length & 255, ...bytes];
}

export function packet(head: number, body: number[] | Uint8Array): Uint8Array {
  const size: number[] = [];
  let left = body.length;
  do {
    size.push((left & 127) | (left > 127 ? 128 : 0));
    left >>= 7;
  } while (left > 0);
  const out = new Uint8Array(1 + size.length + body.length);
  out[0] = head;
  out.set(size, 1);
  out.set(body, 1 + size.length);
  return out;
}

export interface Packet { kind: number; body: Uint8Array }

/** Separa os pacotes que chegaram: podem vir vários juntos, ou um aos pedaços. O que sobra espera o resto. */
export function unpack(data: Uint8Array): { packets: Packet[]; rest: Uint8Array } {
  const packets: Packet[] = [];
  for (let at = 0; at < data.length;) {
    const kind = data[at] >> 4;
    let size = 0;
    let shift = 0;
    let i = at + 1;
    for (;;) {
      const byte = data[i++];
      if (byte === undefined) return { packets, rest: data.slice(at) };
      size |= (byte & 127) << shift;
      shift += 7;
      if (!(byte & 128)) break;
    }
    if (i + size > data.length) return { packets, rest: data.slice(at) };
    packets.push({ kind, body: data.subarray(i, i + size) });
    at = i + size;
  }
  return { packets, rest: new Uint8Array() };
}

export class Broker {
  open = false;
  private socket: WebSocket | null = null;
  private beat = 0;
  private retry = 0;
  private closed = false;

  constructor(private readonly url: string, private readonly listen: string, private readonly onMessage: (text: string) => void, private readonly onChange: () => void) {
    this.connect();
  }

  private connect(): void {
    if (this.closed) return;
    let socket: WebSocket;
    try {
      socket = new WebSocket(this.url, 'mqtt');
    } catch {
      return;
    }
    this.socket = socket;
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => socket.send(packet(0x10, [...sized('MQTT'), 4, 2, 0, 40, ...sized(`trd${Math.random().toString(36).slice(2, 12)}`)]));
    let rest: Uint8Array = new Uint8Array();
    socket.onmessage = ({ data }) => {
      const all = new Uint8Array([...rest, ...new Uint8Array(data as ArrayBuffer)]);
      const got = unpack(all);
      rest = got.rest;
      for (const { kind, body } of got.packets) {
        if (kind === 2 && body[1] === 0) socket.send(packet(0x82, [0, 1, ...sized(this.listen), 0]));
        if (kind === 9) {
          this.open = true;
          this.onChange();
        }
        if (kind === 3) this.onMessage(decoder.decode(body.subarray(2 + ((body[0] << 8) | body[1]))));
      }
    };
    socket.onclose = () => {
      window.clearInterval(this.beat);
      const was = this.open;
      this.open = false;
      if (was) this.onChange();
      if (!this.closed) this.retry = window.setTimeout(() => this.connect(), 3000);
    };
    this.beat = window.setInterval(() => socket.readyState === 1 && socket.send(packet(0xc0, [])), 25_000);
  }

  send(topic: string, text: string): void {
    if (!this.open || this.socket?.readyState !== 1) return;
    const head = sized(topic);
    const body = encoder.encode(text);
    const all = new Uint8Array(head.length + body.length);
    all.set(head);
    all.set(body, head.length);
    this.socket.send(packet(0x30, all));
  }

  close(): void {
    this.closed = true;
    window.clearTimeout(this.retry);
    window.clearInterval(this.beat);
    this.socket?.close();
  }
}
