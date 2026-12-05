// Strip RPC endpoints (which embed API keys) from anything we log or serve. viem errors quote the full URL.
const RPC_URL = /https?:\/\/[^\s"'\\]*(?:alchemy|infura|quiknode|quicknode|drpc|ankr|chainstack|blastapi|g\.alchemy)[^\s"'\\]*/gi;
const KEY_PATH = /\/v[0-9]\/[A-Za-z0-9_-]{16,}/g;

export const redact = (s: string): string => s.replace(RPC_URL, "<rpc>").replace(KEY_PATH, "/<redacted>");
