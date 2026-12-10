# Tamga API

Guest and account sign-in, cloud saves, the Sepolia faucet and friend-seat invites (PRD §10).
Fastify, MongoDB Atlas, `jose` JWTs, viem and `@privy-io/node`. Deployed on Render from
[`render.yaml`](../../render.yaml).

| Method | Path | |
|---|---|---|
| GET | `/health` | Liveness, Atlas ping, faucet state ("faucet low"), `accounts: on/off` |
| POST | `/auth/nonce` | `{ address }` → `{ message, expiresAt }` (five minutes, single use). `/auth/guest/nonce` is the same route |
| POST | `/auth/guest/verify` | `{ address, signature }` → `{ token, expiresAt, user }` (24 h JWT) |
| POST | `/auth/privy` | `{ accessToken, address, signature }`: Privy's access token, and the nonce signed by the account's wallet → an account token |
| POST | `/auth/upgrade` | Guest token, plus the same body: the guest becomes the account (or merges into the one the DID already has; each save slot keeps the newer copy) → `{ …, merged }` |
| GET, PATCH | `/me` | Profile; `{ displayName }` |
| GET, PUT | `/saves/:slot` | `auto`, `1`–`3`. PUT `{ progress, gameState?, settings?, version, updatedAt }`; an older `updatedAt` gets 409 with `current` |
| POST | `/faucet/drip` | `{ address? }` → Sepolia ETH, once a day per user and per address, under a daily cap. Wax is minted from Phase 11 |
| POST | `/tables` | `{ game: 'tidegate', contract, tableId }` → `{ code, link, … }` (24 h) |
| GET | `/tables/:code` | The invite, with no user ids |
| POST | `/tables/:code/join` | Takes the friend seat |

Errors are `{ error, message }` with a stable `error` code. Without `PRIVY_APP_ID` and
`PRIVY_APP_SECRET`, `/auth/privy` and `/auth/upgrade` answer 503 `accounts_off` and guests still
play. Only the Privy DID is stored, never an email (§10.2).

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
3. Privy: create an app, turn on email, Google and external wallets, set embedded wallets to be
   created for users without one, and add the game's origin to the allowed domains. Note the app
   id and the app secret.
4. Render → New → Blueprint → this repo. Set `MONGODB_URI`, `SEPOLIA_RPC_URL`,
   `FAUCET_PRIVATE_KEY`, `PRIVY_APP_ID` and `PRIVY_APP_SECRET`; `JWT_SECRET` is generated.
5. Cloudflare Pages (the game): set `VITE_API_URL` to `/api` (`functions/api` forwards it to Render) and `VITE_PRIVY_APP_ID` to the app id,
   then redeploy (see `apps/game/.env.example`).
6. Check `https://<service>.onrender.com/health`. The free plan sleeps after 15 idle minutes, so
   the first request after a pause takes up to a minute.
