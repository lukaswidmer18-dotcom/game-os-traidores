import { Broker } from './broker';
import type { Message } from './protocol';

/** Serviços públicos e gratuitos. Usar dois ao mesmo tempo cobre a queda de um. */
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
/** Sem servidor de endereços: a conexão direta só vale dentro da mesma casa, e o endereço dela na internet não passa pelo correio. */
const ICE: RTCConfiguration = { iceServers: [] };

type Side = 'tv' | 'cel';
interface Envelope { s: string; n: number; m: Message }

/**
 * A linha entre a TV e um celular. Começa pelo correio e, assim que dá, passa
 * para uma conexão direta pela rede da casa, bem mais rápida. Se a direta cair,
 * o correio continua valendo.
 */
export class Link {
  private readonly me = Math.random().toString(36).slice(2, 10);
  private peer = '';
  private count = 0;
  private readonly seen = new Map<string, number>();
  private readonly brokers: Broker[];
  private rtc: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private waiting: RTCIceCandidateInit[] = [];

  constructor(
    private readonly code: string,
    private readonly side: Side,
    private readonly onMessage: (message: Message) => void,
    private readonly onChange: () => void,
    urls: string[] = brokersFor(),
  ) {
    this.brokers = urls.map((url) => new Broker(url, this.topic(side), (text) => this.receive(text), onChange));
  }

  private topic(to: Side): string {
    return `entre-fieis-e-traidores/1/${this.code}/${to}`;
  }

  /** Há por onde falar. */
  get ready(): boolean {
    return this.direct || this.brokers.some((b) => b.open);
  }

  get direct(): boolean {
    return this.channel?.readyState === 'open';
  }

  send(message: Message): void {
    const text = JSON.stringify({ s: this.me, n: ++this.count, m: message } satisfies Envelope);
    if (this.direct && message.t !== 'sdp' && message.t !== 'ice') {
      try {
        this.channel!.send(text);
        return;
      } catch {
        // Cai para o correio
      }
    }
    for (const broker of this.brokers) broker.send(this.topic(this.side === 'tv' ? 'cel' : 'tv'), text);
  }

  private receive(text: string): void {
    let envelope: Envelope;
    try {
      envelope = JSON.parse(text);
    } catch {
      return;
    }
    const { s, n, m } = envelope;
    if (typeof s !== 'string' || typeof n !== 'number' || !m || typeof m.t !== 'string') return;
    // A mesma mensagem chega pelos dois correios; vale a primeira
    if (n <= (this.seen.get(s) ?? 0)) return;
    this.seen.set(s, n);
    if (this.side === 'tv' && s !== this.peer) {
      // Só quem se apresenta assume o controle: o celular que recarregou, ou outro
      if (m.t !== 'oi') return;
      this.peer = s;
      this.hangUp();
    }
    if (m.t === 'sdp') void this.answer(m.sdp);
    else if (m.t === 'ice') void this.candidate(m.ice);
    else this.onMessage(m);
  }

  // --- Conexão direta ---

  private build(): RTCPeerConnection | null {
    if (typeof RTCPeerConnection === 'undefined') return null;
    this.hangUp();
    const rtc = new RTCPeerConnection(ICE);
    this.rtc = rtc;
    rtc.onicecandidate = ({ candidate }) => candidate && this.send({ t: 'ice', ice: candidate.toJSON() });
    rtc.onconnectionstatechange = () => {
      if (rtc === this.rtc && ['failed', 'closed'].includes(rtc.connectionState)) this.hangUp();
    };
    return rtc;
  }

  private adopt(channel: RTCDataChannel): void {
    this.channel = channel;
    channel.onopen = channel.onclose = () => this.onChange();
    channel.onmessage = ({ data }) => this.receive(String(data));
  }

  /** O celular chama; a TV atende. */
  async call(): Promise<void> {
    const rtc = this.build();
    if (!rtc) return;
    try {
      this.adopt(rtc.createDataChannel('controle'));
      const offer = await rtc.createOffer();
      await rtc.setLocalDescription(offer);
      this.send({ t: 'sdp', sdp: { type: offer.type, sdp: offer.sdp } });
    } catch {
      this.hangUp();
    }
  }

  private async answer(sdp: RTCSessionDescriptionInit): Promise<void> {
    try {
      if (this.side === 'tv') {
        const rtc = this.build();
        if (!rtc) return;
        rtc.ondatachannel = ({ channel }) => this.adopt(channel);
        await rtc.setRemoteDescription(sdp);
        const reply = await rtc.createAnswer();
        await rtc.setLocalDescription(reply);
        this.send({ t: 'sdp', sdp: { type: reply.type, sdp: reply.sdp } });
      } else await this.rtc?.setRemoteDescription(sdp);
      for (const ice of this.waiting.splice(0)) await this.rtc?.addIceCandidate(ice);
    } catch {
      this.hangUp();
    }
  }

  private async candidate(ice: RTCIceCandidateInit): Promise<void> {
    if (!this.rtc?.remoteDescription) {
      this.waiting.push(ice);
      return;
    }
    await this.rtc.addIceCandidate(ice).catch(() => {});
  }

  private hangUp(): void {
    const { rtc, channel } = this;
    this.rtc = this.channel = null;
    channel?.close();
    rtc?.close();
    if (channel) this.onChange();
  }

  close(): void {
    this.hangUp();
    this.brokers.forEach((b) => b.close());
  }
}

/** Para testes, `?correio=ws://...` troca o serviço, só quando a página vem do próprio computador. */
export function brokersFor(at: { hostname: string; search: string } = window.location): string[] {
  const own = new URLSearchParams(at.search).get('correio');
  return own && ['localhost', '127.0.0.1'].includes(at.hostname) ? [own] : BROKERS;
}
