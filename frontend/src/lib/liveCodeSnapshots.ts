export type EditorSnapshot = {
  language: string;
  files: Record<string, string>;
  activeFile?: string;
};

const CONTEXT = "Editor update (the candidate's latest code):\n";

/** Send the latest changed code once per second during editing. */
export class LiveCodeSnapshots {
  private current: string | undefined;
  private sent: string | undefined;
  private send: ((context: string) => void) | undefined;
  private deadline: ReturnType<typeof setTimeout> | undefined;

  get latest() { return this.current; }

  update(snapshot: EditorSnapshot | undefined) {
    const next = snapshot === undefined ? undefined : JSON.stringify(snapshot);
    if (next === this.current) return;
    this.current = next;
    if (this.current === this.sent || this.current === undefined) {
      this.clearTimers();
      return;
    }
    if (!this.send) return; // Retain the newest edit while connecting/offline.
    this.deadline ??= setTimeout(() => this.flush(), 1000);
  }

  connect(send: (context: string) => void) {
    this.disconnect();
    this.send = send;
    this.sent = undefined; // Each new voice connection needs its own snapshot.
    this.flush();
  }

  flush() {
    this.clearTimers();
    if (!this.send || this.current === undefined || this.current === this.sent) return;
    try {
      this.send(CONTEXT + this.current);
      this.sent = this.current;
    } catch {
      // Do not mark a failed send as delivered or let it break the editor.
      this.deadline = setTimeout(() => this.flush(), 1000);
    }
  }

  disconnect() {
    this.clearTimers();
    this.send = undefined;
  }

  private clearTimers() {
    clearTimeout(this.deadline);
    this.deadline = undefined;
  }
}
