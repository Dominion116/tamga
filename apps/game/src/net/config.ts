/*
 * Where the game talks to (PRD §10, §11), from Vite's build-time environment (Vercel's project
 * settings). Each is optional: without the API the game plays offline with saves on the device,
 * and without a Privy app id only guests can play.
 */

const trim = (value: string | undefined): string => (value ?? '').trim().replace(/\/+$/, '');

export const API_URL = trim(import.meta.env.VITE_API_URL);
export const PRIVY_APP_ID = trim(import.meta.env.VITE_PRIVY_APP_ID);
/** The public Sepolia RPC the Zama Sepolia preset uses. */
export const SEPOLIA_RPC_URL = trim(import.meta.env.VITE_SEPOLIA_RPC_URL) || 'https://ethereum-sepolia-rpc.publicnode.com';

export const apiEnabled = API_URL !== '';
export const accountsEnabled = PRIVY_APP_ID !== '';
