// Thin JSON-RPC client for zecd (https://github.com/zecrocks/zecd) — server-side only (holds RPC credentials).
// Facts checked against zecd v0.11.0-rc1 sources and a live testnet node:
//   - per-wallet calls go to the `/wallet/<name>` path (Bitcoin Core convention)
//   - createwallet(name, true, false, null, false, false, false, null, {ufvk, birthday}) adds a fleet watch-only wallet
//   - z_listtransactions entries carry address, amountZat, confirmations, memoStr and, for receives, diversifier_index
//   - z_validateaddress(addr).ismine tells whether an address belongs to the wallet

export interface ZecdConfig {
  url: string; // e.g. http://127.0.0.1:18232
  user: string;
  password: string;
  /** #63: per-call timeout. ZECD_TIMEOUT_MS overrides the default 15 s. */
  timeoutMs?: number;
}

export const ZECD_TIMEOUT_MS = 15_000;
/** Registering a wallet can scan for a while; it gets a longer window. */
export const ZECD_CREATE_WALLET_TIMEOUT_MS = 120_000;

export function configFromEnv(env: NodeJS.ProcessEnv = process.env): ZecdConfig {
  return {
    url: env.ZECD_RPC_URL ?? "http://127.0.0.1:18232",
    user: env.ZECD_RPC_USER ?? "zpass",
    password: env.ZECD_RPC_PASSWORD ?? "",
    timeoutMs: Number(env.ZECD_TIMEOUT_MS) > 0 ? Number(env.ZECD_TIMEOUT_MS) : ZECD_TIMEOUT_MS,
  };
}

export class ZecdError extends Error {
  constructor(
    public method: string,
    public code: number | undefined,
    message: string,
  ) {
    super(`zecd ${method}: ${message}`);
  }
}

export interface ZTx {
  txid: string;
  category: "receive" | "send";
  amountZat: number;
  address?: string;
  outindex: number;
  pool?: string;
  status?: string;
  confirmations: number;
  time?: number;
  memoStr?: string;
  memo?: string;
  diversifier_index?: number;
  blockheight?: number;
  blocktime?: number; // unix seconds
  change?: boolean;
}

export interface ValidateAddress {
  isvalid: boolean;
  ismine?: boolean;
  address?: string;
  address_type?: string;
  diversifier_index?: number;
}

type Fetch = typeof fetch;

export class Zecd {
  constructor(
    private cfg: ZecdConfig = configFromEnv(),
    private fetchImpl: Fetch = fetch,
  ) {}

  async call<T>(method: string, params: unknown[] = [], wallet?: string, timeoutMs?: number): Promise<T> {
    const path = wallet ? `/wallet/${encodeURIComponent(wallet)}` : "/";
    // #63: a hung zecd must not hold a request (or the worker) forever. The timeout covers headers and body.
    const signal = AbortSignal.timeout(timeoutMs ?? this.cfg.timeoutMs ?? ZECD_TIMEOUT_MS);
    let res: Response;
    let text: string;
    try {
      res = await this.fetchImpl(this.cfg.url.replace(/\/$/, "") + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Basic " + Buffer.from(`${this.cfg.user}:${this.cfg.password}`).toString("base64"),
        },
        body: JSON.stringify({ jsonrpc: "1.0", id: method, method, params }),
        cache: "no-store",
        signal,
      });
      text = await res.text();
    } catch (e) {
      if (signal.aborted) throw new ZecdError(method, undefined, "timeout");
      throw new ZecdError(method, undefined, `unreachable: ${e instanceof Error ? e.message : String(e)}`);
    }
    let body: { result?: T; error?: { code?: number; message?: string } | null };
    try {
      body = JSON.parse(text);
    } catch {
      throw new ZecdError(method, res.status, `non-JSON response (${res.status}): ${text.slice(0, 200)}`);
    }
    if (body.error) throw new ZecdError(method, body.error.code, body.error.message ?? "unknown error");
    return body.result as T;
  }

  /** Register an organizer's watch-only wallet in the fleet (no restart needed). */
  createWallet(name: string, ufvk: string, birthday: number) {
    return this.call<unknown>(
      "createwallet",
      [name, true, false, null, false, false, false, null, { ufvk, birthday }],
      undefined,
      ZECD_CREATE_WALLET_TIMEOUT_MS,
    );
  }

  listWallets() {
    return this.call<string[]>("listwallets");
  }

  /** Fresh diversified unified address for one order. */
  newAddress(wallet: string) {
    return this.call<string>("getnewaddress", [], wallet);
  }

  listTx(wallet: string, count = 500) {
    return this.call<ZTx[]>("z_listtransactions", [count], wallet);
  }

  validateAddress(wallet: string, address: string) {
    return this.call<ValidateAddress>("z_validateaddress", [address], wallet);
  }

  async isMine(wallet: string, address: string): Promise<boolean> {
    const r = await this.validateAddress(wallet, address);
    return Boolean(r.isvalid && r.ismine);
  }

  blockCount() {
    return this.call<number>("getblockcount");
  }
}
