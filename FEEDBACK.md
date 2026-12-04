# Builder Feedback

## Uniswap v4
- Local testing: `PosmTestSetup` deploys PositionManager via `vm.getCode`, so consumers must force-compile `PositionManager`/`PositionDescriptor` with via-IR and pin OpenZeppelin to v4-core's copy (latest OZ needs solc ^0.8.31). Not documented.
- Position ranges are immutable: "widen" means BURN_POSITION + MINT_POSITION, with a new tokenId each time.

## Bloxchain
- _(to fill in while integrating)_
