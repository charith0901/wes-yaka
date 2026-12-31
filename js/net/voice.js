export class Voice {
  constructor(peer, on) {
    this.peer = peer;
    this.on = on;
    this.peers = [];
    this.stream = null;
    this.outgoing = new Map();
    this.incoming = new Map();
    peer.on('call', (call) => this.receive(call));
  }

  get available() {
    return Boolean(navigator.mediaDevices?.getUserMedia);
  }

  get active() {
    return Boolean(this.stream);
  }

  async setOn(on) {
    if (!on) {
      this.stopMic();
      return true;
    }
    if (this.stream) return true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch {
      return false;
    }
    this.callAll();
    return true;
  }

  setMuted(muted) {
    this.stream?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  setPeers(peers) {
    this.peers = peers.filter((p) => p.peerId);
    const known = new Set(this.peers.map((p) => p.peerId));
    for (const [peerId, call] of this.outgoing) if (!known.has(peerId)) call.close();
    for (const [peerId, entry] of this.incoming) if (!known.has(peerId)) entry.call.close();
    this.callAll();
  }

  callAll() {
    if (!this.stream) return;
    for (const { peerId } of this.peers) {
      if (this.outgoing.has(peerId)) continue;
      const call = this.peer.call(peerId, this.stream);
      if (!call) continue;
      this.outgoing.set(peerId, call);
      const forget = () => this.outgoing.get(peerId) === call && this.outgoing.delete(peerId);
      call.on('close', forget);
      call.on('error', forget);
    }
  }

  receive(call) {
    const source = this.peers.find((p) => p.peerId === call.peer);
    if (!source) {
      call.close();
      return;
    }
    const entry = { call, id: source.id };
    this.incoming.set(call.peer, entry);
    call.on('stream', (stream) => this.on.voice(source.id, stream));
    const forget = () => {
      if (this.incoming.get(call.peer) !== entry) return;
      this.incoming.delete(call.peer);
      this.on.voice(source.id, null);
    };
    call.on('close', forget);
    call.on('error', forget);
    call.answer();
  }

  stopMic() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    for (const call of this.outgoing.values()) call.close();
    this.outgoing.clear();
  }

  close() {
    this.stopMic();
    for (const { call } of this.incoming.values()) call.close();
    this.incoming.clear();
  }
}
