# Tamga API

Guest sign-in, cloud saves, the Sepolia faucet and friend-seat invites (PRD §10). Fastify,
MongoDB Atlas, `jose` JWTs and viem. Deployed on Render from [`render.yaml`](../../render.yaml).

| Method | Path | |
|---|---|---|
| GET | `/health` | Liveness, Atlas ping, faucet state ("faucet low") |
| POST | `/auth/guest/nonce` | `{ address }` → `{ message, expiresAt }` (five minutes, single use) |
| POST | `/auth/guest/verify` | `{ address, signature }` → `{ token, expiresAt, user }` (24 h JWT) |
| GET, PATCH | `/me` | Profile; `{ displayName }` |
| GET, PUT | `/saves/:slot` | `auto`, `1`–`3`. PUT `{ progress, gameState?, settings?, version, updatedAt }`; an older `updatedAt` gets 409 with `current` |
| POST | `/faucet/drip` | `{ address? }` → Sepolia ETH, once a day per user and per address, under a daily cap. Wax is minted from Phase 11 |
| POST | `/tables` | `{ game: 'tidegate', contract, tableId }` → `{ code, link, … }` (24 h) |
| GET | `/tables/:code` | The invite, with no user ids |
| POST | `/tables/:code/join` | Takes the friend seat |

Errors are `{ error, message }` with a stable `error` code. Account sign-in (`/auth/privy`,
`/auth/upgrade`) arrives in Phase 10.

## Running

```sh
npm install
cp .env.example .env   # fill in MONGODB_URI and JWT_SECRET at least
npm run dev            # tsx watch, on :8080
npm test               # route tests on the in-memory store; no database needed
```

The route tests use `MemoryStore`, which keeps the same rules as the Atlas store (single-use
nonces, one user per address, last writer wins, unique codes, expiry), instead of
`mongodb-memory-server`.

## Deploying on Render

1. Atlas: create a free M0 cluster, a database user, and allow `0.0.0.0/0` under Network Access.
2. Make a fresh key for the faucet only, and fund it with Sepolia ETH.
3. Render → New → Blueprint → this repo. Set `MONGODB_URI`, `SEPOLIA_RPC_URL` and
   `FAUCET_PRIVATE_KEY`; `JWT_SECRET` is generated.
4. Check `https://<service>.onrender.com/health`. The free plan sleeps after 15 idle minutes, so
   the first request after a pause takes up to a minute.
