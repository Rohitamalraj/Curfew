// Mint one Bloxchain BasicAccount per ticker through the official BasicFactory on Robinhood testnet.
import official from "@bloxchain/contracts/official-deployed-addresses.json" with { type: "json" };
import { BasicFactory, resolveOfficialNetwork, getOfficialBasicMint, basicFactorySendGasLimit } from "@bloxchain/sdk";
import { zeroHash } from "viem";
import { rhPublic, rhWallet, key, robinhoodTestnet, explorerTx } from "./env.js";

const TICKERS = ["TSLA", "AMD"] as const;
const TIMELOCK = 86_400n; // BasicAccount minimum (1 day). Owner meta-approve releases held actions early.

const owner = key("OWNER_PK").address;
const broadcaster = key("BROADCASTER_PK").address;
const recovery = key("OWNER_SIGNER_PK").address;

const network = resolveOfficialNetwork(official as any, robinhoodTestnet.id);
const { factory: factoryAddress } = getOfficialBasicMint(network);
const factory = new BasicFactory(rhPublic as any, rhWallet("OWNER_PK") as any, factoryAddress, robinhoodTestnet, basicFactorySendGasLimit(network));
console.log("factory", factoryAddress, "gas", basicFactorySendGasLimit(network));

for (const [i, t] of TICKERS.entries()) {
  const index = BigInt(i);
  const predicted = await factory.predictClone({ deployer: owner, initialOwner: owner, index, salt: zeroHash } as any);
  const code = await rhPublic.getCode({ address: predicted });
  if (code && code !== "0x") {
    console.log(`ACCOUNT_${t}=${predicted}  (already exists)`);
    continue;
  }
  const res: any = await factory.cloneBloxDeterministic(
    { initialOwner: owner, broadcaster, recovery, timeLockPeriodSec: TIMELOCK, index, salt: zeroHash } as any,
    { from: owner } as any,
  );
  const hash = res?.hash ?? res;
  const receipt = await rhPublic.waitForTransactionReceipt({ hash });
  console.log(`ACCOUNT_${t}=${predicted}  status=${receipt.status} gas=${receipt.gasUsed} ${explorerTx(hash)}`);
}
